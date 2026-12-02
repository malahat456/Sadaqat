import { NextResponse } from "next/server";
import { requireRole } from "@/app/lib/session";
import { getDb } from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";

export async function PATCH(request, { params }) {
  const auth = await requireRole(["admin"]);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id } = await params;
  let body;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid body" }, { status: 400 }); }

  const { action, note } = body;
  if (!["approve", "reject"].includes(action)) {
    return NextResponse.json({ error: "Action must be 'approve' or 'reject'" }, { status: 400 });
  }
  if (action === "reject" && !note?.trim()) {
    return NextResponse.json({ error: "A rejection reason is required" }, { status: 400 });
  }

  let oid;
  try { oid = new ObjectId(id); }
  catch { return NextResponse.json({ error: "Invalid subscription ID" }, { status: 400 }); }

  const db   = await getDb();
  const subs = db.collection("subscriptions");
  const sub  = await subs.findOne({ _id: oid });
  if (!sub) return NextResponse.json({ error: "Subscription not found" }, { status: 404 });
  if (sub.status !== "pending") {
    return NextResponse.json({ error: "Only pending subscriptions can be actioned" }, { status: 409 });
  }

  if (action === "approve") {
    const expiry = new Date();
    expiry.setDate(expiry.getDate() + 30);

    await subs.updateOne(
      { _id: oid },
      { $set: { status: "approved", reviewedAt: new Date(), reviewedBy: auth.session.email } },
    );
    await db.collection("users").updateOne(
      { email: sub.email },
      { $set: { subscriptionPlan: sub.plan, subscriptionExpiry: expiry } },
    );
  } else {
    await subs.updateOne(
      { _id: oid },
      { $set: { status: "rejected", reviewedAt: new Date(), reviewedBy: auth.session.email, rejectionNote: note.trim() } },
    );
  }

  return NextResponse.json({ success: true });
}
