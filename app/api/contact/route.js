import { NextResponse } from "next/server";
import { getDb } from "@/app/lib/mongodb";

export async function POST(request) {
  let body;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid body" }, { status: 400 }); }

  const { name, email, subject, message } = body;

  if (!name?.trim() || !email?.trim() || !message?.trim()) {
    return NextResponse.json({ error: "Name, email, and message are required" }, { status: 400 });
  }
  const emailRx = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRx.test(email)) {
    return NextResponse.json({ error: "Invalid email address" }, { status: 400 });
  }
  if (message.trim().length < 20) {
    return NextResponse.json({ error: "Message is too short" }, { status: 400 });
  }

  const db = await getDb();
  await db.collection("contacts").insertOne({
    name:    name.trim(),
    email:   email.trim().toLowerCase(),
    subject: subject || "general",
    message: message.trim().slice(0, 2000),
    status:  "unread",
    createdAt: new Date(),
  });

  return NextResponse.json({ success: true }, { status: 201 });
}
