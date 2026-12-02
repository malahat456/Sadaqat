import { NextResponse } from "next/server";
import { requireAuth } from "@/app/lib/session";
import { getDb } from "@/app/lib/mongodb";

export async function POST(request) {
  const auth = await requireAuth();
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { session } = auth;
  let body;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid body" }, { status: 400 }); }

  const { rating, comment, verificationType, resultLabel, confidence } = body;

  if (!rating || rating < 1 || rating > 5) {
    return NextResponse.json({ error: "Rating must be between 1 and 5" }, { status: 400 });
  }

  const db = await getDb();
  const doc = {
    username: session.username,
    email: session.email,
    rating: parseInt(rating),
    comment: (comment || "").trim().slice(0, 1000),
    verificationType: verificationType || "text",
    resultLabel: resultLabel || "UNCERTAIN",
    confidence: confidence ?? 0,
    createdAt: new Date(),
  };

  await db.collection("feedbacks").insertOne(doc);
  return NextResponse.json({ success: true }, { status: 201 });
}
