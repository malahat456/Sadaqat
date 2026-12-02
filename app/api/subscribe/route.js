import { NextResponse } from "next/server";
import { requireAuth } from "@/app/lib/session";
import { getDb } from "@/app/lib/mongodb";
import { promises as fs } from "fs";
import path from "path";

const PLAN_AMOUNTS = { standard: 1799, premium: 2599 };
const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/gif", "image/webp"];

export async function POST(request) {
  const auth = await requireAuth();
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { session } = auth;
  let formData;
  try { formData = await request.formData(); }
  catch { return NextResponse.json({ error: "Invalid form data" }, { status: 400 }); }

  const plan  = formData.get("plan");
  const proof = formData.get("proof");

  if (!plan || !["standard", "premium"].includes(plan)) {
    return NextResponse.json({ error: "Invalid plan selected" }, { status: 400 });
  }
  if (!proof || typeof proof === "string") {
    return NextResponse.json({ error: "Payment proof image is required" }, { status: 400 });
  }
  if (!ALLOWED_TYPES.includes(proof.type)) {
    return NextResponse.json({ error: "Only JPG, PNG, GIF, or WebP images accepted" }, { status: 400 });
  }
  if (proof.size > 10 * 1024 * 1024) {
    return NextResponse.json({ error: "File must be under 10 MB" }, { status: 400 });
  }

  const db  = await getDb();
  const col = db.collection("subscriptions");

  const existing = await col.findOne({ email: session.email, status: "pending" });
  if (existing) {
    return NextResponse.json(
      { error: "You already have a pending subscription request. Please wait for admin review." },
      { status: 409 },
    );
  }

  // Save file to uploads/payments/
  const bytes    = await proof.arrayBuffer();
  const buffer   = Buffer.from(bytes);
  const ext      = (proof.name.split(".").pop() || "jpg").toLowerCase();
  const safeEmail = session.email.replace(/[^a-z0-9]/gi, "_");
  const filename  = `${safeEmail}_${Date.now()}.${ext}`;
  const uploadDir = path.join(process.cwd(), "uploads", "payments");

  await fs.mkdir(uploadDir, { recursive: true });
  await fs.writeFile(path.join(uploadDir, filename), buffer);

  await col.insertOne({
    username:      session.username,
    email:         session.email,
    plan,
    amount:        PLAN_AMOUNTS[plan],
    status:        "pending",
    proofFile:     filename,
    submittedAt:   new Date(),
    reviewedAt:    null,
    reviewedBy:    null,
    rejectionNote: null,
  });

  return NextResponse.json({ success: true }, { status: 201 });
}
