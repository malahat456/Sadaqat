import { NextResponse } from "next/server";
import { getDb } from "../../lib/mongodb";
import { getSession } from "../../lib/session";
import { checkAndIncrementImageQuota } from "../../lib/quota";
import {
  readAnonTrialsState,
  setAnonTrialsCookie,
} from "../../lib/anonTrials";
import { ANON_TEXT_LIMIT, ANON_IMAGE_LIMIT } from "../../lib/trialConstants";
const DEEPFAKE_API = process.env.DEEPFAKE_API_URL || "http://127.0.0.1:8001";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/pjpeg",
  "image/png",
  "image/gif",
  "image/webp",
]);

function mapVerdictToLabel(verdict) {
  const v = (verdict || "").toUpperCase();
  if (v.includes("AI") || v === "FAKE") return "FAKE";
  return "REAL";
}

/**
 * Django sends `confidence_percent = |overall - 0.5| * 200`, which is "certainty of the side"
 * but collapses near 50/50 (e.g. 4% for overall 0.48 while verdict is still REAL).
 * For UX we show: REAL → authenticity % (1 - overall)*100; FAKE → AI-likeness % overall*100.
 */
function computeImageDisplayConfidence(label, overallScore) {
  const s = typeof overallScore === "number" && Number.isFinite(overallScore) ? overallScore : 0.5;
  const clamped = Math.min(1, Math.max(0, s));
  if (label === "REAL") {
    return Math.round((1 - clamped) * 100);
  }
  return Math.round(clamped * 100);
}

function buildImageAnalysis(payload) {
  const lines = [];
  if (payload.verdict_label) {
    lines.push(`Visual authenticity: ${payload.verdict_label}.`);
  }
  lines.push(
    `Ensemble score ${Math.round((payload.overall_score ?? 0) * 100)}% AI-like (blended ML + metadata). ` +
      `Verdict: ${payload.verdict || "UNKNOWN"}.`
  );
  if (payload.processing_time_ms != null) {
    lines.push(`Analysis completed in ${payload.processing_time_ms} ms.`);
  }
  const factors = payload.factor_scores;
  if (factors && typeof factors === "object") {
    for (const [key, block] of Object.entries(factors)) {
      if (block && typeof block.score === "number" && block.label) {
        const s = block.score;
        if (key === "metadata_analysis") {
          const ai = Math.round(s * 100);
          const natural = Math.round((1 - s) * 100);
          lines.push(
            `${block.label}: ${ai}% AI suspicion from tags · ${natural}% consistent with natural camera / benign metadata.`
          );
        } else {
          lines.push(`${block.label}: ${Math.round(s * 100)}% (AI signal).`);
        }
      }
    }
  }
  return lines;
}

export async function POST(req) {
  let formData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data." }, { status: 400 });
  }

  const file = formData.get("image");
  if (!file || typeof file === "string") {
    return NextResponse.json(
      { error: "No image uploaded. Use multipart field name \"image\"." },
      { status: 400 }
    );
  }

  const size = file.size ?? 0;
  if (size < 1) {
    return NextResponse.json({ error: "Empty file." }, { status: 400 });
  }
  if (size > 25 * 1024 * 1024) {
    return NextResponse.json({ error: "File exceeds 25MB limit." }, { status: 400 });
  }

  let mime = (file.type || "").toLowerCase();
  if (!mime && file.name) {
    const ext = file.name.split(".").pop()?.toLowerCase();
    const extToMime = {
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      png: "image/png",
      gif: "image/gif",
      webp: "image/webp",
    };
    mime = extToMime[ext] || "";
  }
  if (!mime) mime = "application/octet-stream";

  if (!ALLOWED_TYPES.has(mime)) {
    return NextResponse.json({ error: `Unsupported image type: ${mime || "unknown"}` }, { status: 415 });
  }

  const session = await getSession();
  const userEmail = session?.email || "anonymous";
  const db = await getDb();

  if (userEmail !== "anonymous") {
    const user = await db.collection("users").findOne(
      { email: userEmail },
      { projection: { subscriptionPlan: 1, subscriptionExpiry: 1 } }
    );
    const plan = user?.subscriptionPlan || "free";
    const expiry = user?.subscriptionExpiry || null;
    const active = expiry ? new Date(expiry) > new Date() : true;
    const effectivePlan = active ? plan : "free";

    const quota = await checkAndIncrementImageQuota(userEmail, effectivePlan);

    if (!quota.allowed) {
      return NextResponse.json(
        {
          error:
            "Daily image verification limit reached. Please wait until tomorrow or upgrade your subscription.",
          limitReached: true,
          used: quota.used,
          limit: quota.limit,
          remaining: 0,
          resetsAt: quota.resetsAt,
        },
        { status: 429 }
      );
    }
  } else {
    const anon = await readAnonTrialsState();
    if (anon.imageUsed >= ANON_IMAGE_LIMIT) {
      return NextResponse.json(
        {
          error:
            "You've used your free guest image verification. Create a free account for more image checks and daily limits.",
          needSignup:      true,
          trialsExhausted: true,
          textRemaining:   Math.max(0, ANON_TEXT_LIMIT - anon.textUsed),
          imageRemaining:  0,
        },
        { status: 429 }
      );
    }
  }

  const forward = new FormData();
  forward.append("image", file, file.name || "upload.jpg");

  let pyRes;
  try {
    pyRes = await fetch(`${DEEPFAKE_API.replace(/\/$/, "")}/api/detect/`, {
      method: "POST",
      body: forward,
    });
  } catch {
    return NextResponse.json(
      {
        error:
          "Could not reach the image detection service. Start Django from the deepfake_detector folder (e.g. python manage.py runserver 8001) and set DEEPFAKE_API_URL if needed.",
      },
      { status: 503 }
    );
  }

  const rawText = await pyRes.text();
  let pyData;
  try {
    pyData = JSON.parse(rawText);
  } catch {
    return NextResponse.json(
      { error: "Image service returned invalid JSON.", detail: rawText.slice(0, 200) },
      { status: 502 }
    );
  }

  if (!pyRes.ok) {
    return NextResponse.json(
      { error: pyData.error || pyData.detail || "Image detection service error." },
      { status: pyRes.status >= 400 && pyRes.status < 600 ? pyRes.status : 502 }
    );
  }

  const label = mapVerdictToLabel(pyData.verdict);
  const confidence = computeImageDisplayConfidence(label, pyData.overall_score);
  const analysis = buildImageAnalysis(pyData);

  const inserted = await db.collection("verifications").insertOne({
    userEmail,
    type: "image",
    inputText: file.name || "",
    label,
    confidence,
    entities: [],
    sources: [],
    fact_verdict: "unverified",
    analysis,
    imageReport: pyData,
    createdAt: new Date(),
    status: "completed",
  });

  const res = NextResponse.json({
    id: inserted.insertedId.toString(),
    kind: "image",
    label,
    confidence,
    analysis,
    entities: [],
    sources: [],
    fact_verdict: "unverified",
    imageDetail: pyData,
  });

  if (userEmail === "anonymous") {
    const anon = await readAnonTrialsState();
    setAnonTrialsCookie(res, { textUsed: anon.textUsed, imageUsed: anon.imageUsed + 1 });
  }

  return res;
}
