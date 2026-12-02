import { requireRole } from "@/app/lib/session";
import { getDb } from "@/app/lib/mongodb";
import { ObjectId } from "mongodb";
import { promises as fs } from "fs";
import path from "path";

const MIME = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp" };

export async function GET(request, { params }) {
  const auth = await requireRole(["admin"]);
  if (auth.error) return new Response(JSON.stringify({ error: auth.error }), { status: auth.status });

  const { id } = await params;
  let oid;
  try { oid = new ObjectId(id); }
  catch { return new Response("Invalid ID", { status: 400 }); }

  const db  = await getDb();
  const sub = await db.collection("subscriptions").findOne({ _id: oid }, { projection: { proofFile: 1 } });
  if (!sub?.proofFile) return new Response("Not found", { status: 404 });

  const filePath = path.join(process.cwd(), "uploads", "payments", sub.proofFile);
  try {
    const buffer = await fs.readFile(filePath);
    const ext    = sub.proofFile.split(".").pop().toLowerCase();
    return new Response(buffer, {
      headers: {
        "Content-Type":        MIME[ext] || "image/jpeg",
        "Cache-Control":       "private, max-age=3600",
        "Content-Disposition": `inline; filename="${sub.proofFile}"`,
      },
    });
  } catch {
    return new Response("File not found on server", { status: 404 });
  }
}
