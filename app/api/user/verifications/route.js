import { NextResponse } from "next/server";
import { requireAuth } from "@/app/lib/session";
import { getDb } from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";

export async function GET(request) {
  try {
    const auth = await requireAuth();
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }
    const { email } = auth.session;
    const db = await getDb();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (id) {
      let oid;
      try { oid = new ObjectId(id); } catch {
        return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
      }
      const doc = await db.collection("verifications").findOne({
        _id: oid,
        userEmail: email,
      });
      if (!doc) return NextResponse.json({ error: "Not found" }, { status: 404 });
      const kind = doc.imageDetail ? "image" : "text";
      return NextResponse.json({ ...doc, _id: doc._id.toString(), kind });
    }

    const list = await db
      .collection("verifications")
      .find({ userEmail: email })
      .sort({ createdAt: -1 })
      .limit(10)
      .project({ inputText: 1, label: 1, confidence: 1, createdAt: 1, imageDetail: 1 })
      .toArray();

    return NextResponse.json(
      list.map((d) => ({
        ...d,
        _id: d._id.toString(),
        kind: d.imageDetail ? "image" : "text",
      }))
    );
  } catch (error) {
    console.error("Get verifications error:", error);
    return NextResponse.json({ error: "An error occurred" }, { status: 500 });
  }
}
