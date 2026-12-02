import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI;
if (!uri) {
  throw new Error("MONGODB_URI is not defined in .env.local");
}

const DB_NAME = process.env.MONGODB_DB || "verifyme";

/**
 * Cache MongoClient across hot reloads in development to avoid reconnecting on every request.
 * In production, the module is loaded once per server instance, so this also prevents churn.
 */
let clientPromise;

if (!globalThis.__mongoClientPromise) {
  const client = new MongoClient(uri);
  globalThis.__mongoClientPromise = client.connect();
}

clientPromise = globalThis.__mongoClientPromise;

export async function getMongoClient() {
  return await clientPromise;
}

export async function getDb() {
  const client = await getMongoClient();
  return client.db(DB_NAME);
}

