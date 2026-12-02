import { NextResponse } from "next/server";
import { requireAuth } from "@/app/lib/session";
import { getDb } from "@/app/lib/mongodb";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const db   = await getDb();
  const user = await db.collection("users").findOne(
    { email: auth.session.email },
    { projection: { subscriptionPlan: 1, subscriptionExpiry: 1 } },
  );

  const plan   = user?.subscriptionPlan || "free";
  const expiry = user?.subscriptionExpiry || null;
  const active = expiry ? new Date(expiry) > new Date() : true;

  const pendingSub = await db.collection("subscriptions").findOne(
    { email: auth.session.email, status: "pending" },
    { projection: { plan: 1, submittedAt: 1 } },
  );

  return NextResponse.json({
    plan:    active ? plan : "free",
    expiry,
    active,
    pending: pendingSub ? { plan: pendingSub.plan, submittedAt: pendingSub.submittedAt } : null,
  });
}
