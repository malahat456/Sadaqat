import { NextResponse } from "next/server";
import { requireAuth } from "@/app/lib/session";
import { getDb } from "@/app/lib/mongodb";
import { getQuotaStatus } from "@/app/lib/quota";

export async function GET() {
  const auth = await requireAuth();
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const db   = await getDb();
  const user = await db.collection("users").findOne(
    { email: auth.session.email },
    { projection: { subscriptionPlan: 1, subscriptionExpiry: 1 } }
  );

  const plan   = user?.subscriptionPlan || "free";
  const expiry = user?.subscriptionExpiry || null;
  const active = expiry ? new Date(expiry) > new Date() : true;
  const effectivePlan = active ? plan : "free";

  const quota = await getQuotaStatus(auth.session.email, effectivePlan);
  return NextResponse.json(quota);
}
