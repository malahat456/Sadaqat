import { NextResponse } from "next/server";
import { requireRole } from "@/app/lib/session";
import { getDb } from "@/app/lib/mongodb";

export async function GET(request) {
  const auth = await requireRole(["admin"]);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status");
  const plan   = searchParams.get("plan");
  const sort   = searchParams.get("sort") || "newest";
  const page   = Math.max(1, parseInt(searchParams.get("page") || "1"));
  const limit  = 20;

  const query = {};
  if (status && status !== "all") query.status = status;
  if (plan   && plan   !== "all") query.plan   = plan;

  const sortObj = sort === "oldest" ? { submittedAt: 1 } : { submittedAt: -1 };

  const db  = await getDb();
  const col = db.collection("subscriptions");

  const [items, total, counts] = await Promise.all([
    col.find(query).sort(sortObj).skip((page - 1) * limit).limit(limit).toArray(),
    col.countDocuments(query),
    col.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]).toArray(),
  ]);

  const statusCounts = { pending: 0, approved: 0, rejected: 0 };
  counts.forEach((c) => { if (c._id in statusCounts) statusCounts[c._id] = c.count; });

  return NextResponse.json({
    subscriptions: items,
    total,
    page,
    pages: Math.ceil(total / limit),
    statusCounts,
  });
}
