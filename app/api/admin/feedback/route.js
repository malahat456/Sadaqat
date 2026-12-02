import { NextResponse } from "next/server";
import { requireRole } from "@/app/lib/session";
import { getDb } from "@/app/lib/mongodb";

export async function GET(request) {
  const auth = await requireRole(["admin"]);
  if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { searchParams } = new URL(request.url);
  const rating  = searchParams.get("rating");
  const type    = searchParams.get("type");
  const sort    = searchParams.get("sort") || "newest";
  const page    = Math.max(1, parseInt(searchParams.get("page") || "1"));
  const limit   = 20;

  const query = {};
  if (rating && rating !== "all") query.rating = parseInt(rating);
  if (type   && type   !== "all") query.verificationType = type;

  const sortObj =
    sort === "rating_high" ? { rating: -1 } :
    sort === "rating_low"  ? { rating:  1 } :
                             { createdAt: -1 };

  const db = await getDb();
  const col = db.collection("feedbacks");

  const [items, total] = await Promise.all([
    col.find(query).sort(sortObj).skip((page - 1) * limit).limit(limit).toArray(),
    col.countDocuments(query),
  ]);

  const avgRating = await col.aggregate([
    { $group: { _id: null, avg: { $avg: "$rating" } } },
  ]).toArray().then((r) => r[0]?.avg?.toFixed(1) ?? "0.0");

  return NextResponse.json({
    feedbacks: items,
    total,
    page,
    pages: Math.ceil(total / limit),
    avgRating,
  });
}
