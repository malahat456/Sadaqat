import { NextResponse } from "next/server";
import { getDb } from "../../lib/mongodb";
import { getSession } from "../../lib/session";
import { checkAndIncrementQuota } from "../../lib/quota";
import {
  readAnonTrialsState,
  setAnonTrialsCookie,
} from "../../lib/anonTrials";
import { ANON_TEXT_LIMIT } from "../../lib/trialConstants";

const PYTHON_API = process.env.PYTHON_API_URL || "http://localhost:8000";

export async function POST(req) {
  const body = await req.json();
  const text = (body.text || "").trim();

  if (text.length < 20) {
    return NextResponse.json(
      { error: "Text is too short. Please provide at least 20 characters." },
      { status: 400 }
    );
  }

  // ── Resolve user + enforce quota before calling the ML service ──
  const session   = await getSession();
  const userEmail = session?.email || "anonymous";
  const db        = await getDb();

  if (userEmail !== "anonymous") {
    const user = await db.collection("users").findOne(
      { email: userEmail },
      { projection: { subscriptionPlan: 1, subscriptionExpiry: 1 } }
    );
    const plan   = user?.subscriptionPlan || "free";
    const expiry = user?.subscriptionExpiry || null;
    const active = expiry ? new Date(expiry) > new Date() : true;
    const effectivePlan = active ? plan : "free";

    const quota = await checkAndIncrementQuota(userEmail, effectivePlan);

    if (!quota.allowed) {
      return NextResponse.json(
        {
          error:        "Daily free limit reached. Please wait until tomorrow or upgrade your subscription.",
          limitReached: true,
          used:         quota.used,
          limit:        quota.limit,
          remaining:    0,
          resetsAt:     quota.resetsAt,
        },
        { status: 429 }
      );
    }
  } else {
    const anon = await readAnonTrialsState();
    if (anon.textUsed >= ANON_TEXT_LIMIT) {
      return NextResponse.json(
        {
          error:
            `You've used your ${ANON_TEXT_LIMIT} free guest text verifications. Create a free account to continue with daily limits and history.`,
          needSignup:      true,
          trialsExhausted: true,
          limitReached:    true,
          textRemaining:   0,
          imageRemaining:  Math.max(0, ANON_IMAGE_LIMIT - anon.imageUsed),
        },
        { status: 429 }
      );
    }
  }

  // ── Call Python ML service ──
  let pyData;
  try {
    const pyRes = await fetch(`${PYTHON_API}/predict`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });

    if (!pyRes.ok) {
      const err = await pyRes.json().catch(() => ({}));
      return NextResponse.json(
        { error: err.detail || "ML service returned an error." },
        { status: 502 }
      );
    }

    pyData = await pyRes.json();
  } catch {
    return NextResponse.json(
      { error: "Could not reach the ML service. Make sure python-api is running on port 8000." },
      { status: 503 }
    );
  }

  const { label, confidence, entities, sources, fact_verdict } = pyData;
  const analysis = buildAnalysis(label, confidence, entities, fact_verdict);

  const inserted = await db.collection("verifications").insertOne({
    userEmail,
    inputText: text,
    label,
    confidence,
    entities,
    sources,
    fact_verdict,
    analysis,
    createdAt: new Date(),
    status: "completed",
  });

  const res = NextResponse.json({
    id:           inserted.insertedId.toString(),
    label:        label.toUpperCase(),
    confidence,
    entities,
    sources,
    fact_verdict,
    analysis,
  });

  if (userEmail === "anonymous") {
    const anon = await readAnonTrialsState();
    setAnonTrialsCookie(res, { textUsed: anon.textUsed + 1, imageUsed: anon.imageUsed });
  }

  return res;
}

function buildAnalysis(label, confidence, entities, fact_verdict) {
  const entityNames   = entities.map((e) => e.text).join(", ") || "no named entities";
  const contradicted = fact_verdict === "contradicted";
  const supported    = fact_verdict === "supported";

  if (label === "real") {
    const lines = [
      `The text matches linguistic patterns found in verified real news with ${confidence}% confidence.`,
      `Named entities detected: ${entityNames}. No major structural anomalies found.`,
    ];
    if (supported) {
      lines.push("Google News headlines confirm this claim — it is supported by recent reporting.");
    } else {
      lines.push("The content's style, tone, and vocabulary align with authentic journalism standards.");
    }
    return lines;
  }

  if (label === "fake") {
    const lines = [
      `The text exhibits strong patterns associated with fabricated news (${confidence}% confidence).`,
      `Named entities detected: ${entityNames}. Suspicious framing or unverifiable claims were found.`,
    ];
    if (contradicted) {
      lines.push("Recent Google News headlines directly contradict this claim — it is likely false.");
    } else {
      lines.push("Cross-check this content with verified news sources before sharing.");
    }
    return lines;
  }

  if (label === "misleading") {
    return [
      `The text shows signs of misleading framing or partial truth (${confidence}% confidence).`,
      `Named entities detected: ${entityNames}. Some factual elements may be present but distorted.`,
      "Verify key claims independently — misleading content often mixes truth with false context.",
    ];
  }

  return [
    "The model could not determine the authenticity with sufficient confidence.",
    `Named entities detected: ${entityNames}.`,
    "Provide more context or try a different source to improve accuracy.",
  ];
}
