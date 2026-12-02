import { getDb } from "./mongodb";

export const PLAN_LIMITS = { free: 10, standard: 100, premium: Infinity };

/** Daily image verifications — lower than text on free tier */
export const PLAN_IMAGE_LIMITS = { free: 3, standard: 100, premium: Infinity };

export function getPlanLimit(plan) {
  return PLAN_LIMITS[plan] ?? PLAN_LIMITS.free;
}

export function getImagePlanLimit(plan) {
  return PLAN_IMAGE_LIMITS[plan] ?? PLAN_IMAGE_LIMITS.free;
}

// Only create the TTL index once per server process
let indexEnsured = false;
async function ensureTTLIndex(col) {
  if (indexEnsured) return;
  await col.createIndex({ createdAt: 1 }, { expireAfterSeconds: 90000 }); // 25h
  indexEnsured = true;
}

function utcDateString() {
  return new Date().toISOString().slice(0, 10); // "YYYY-MM-DD"
}

function nextMidnightUTC() {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + 1);
  d.setUTCHours(0, 0, 0, 0);
  return d.toISOString();
}

/**
 * Atomically increment the user's daily text quota, then check if they exceeded it.
 * Returns { allowed, used, limit, remaining, resetsAt }.
 */
export async function checkAndIncrementQuota(email, plan) {
  const limit = getPlanLimit(plan);

  // Premium → unlimited, skip DB entirely
  if (!isFinite(limit)) {
    return { allowed: true, used: 0, limit: null, remaining: null, resetsAt: null };
  }

  const db  = await getDb();
  const col = db.collection("usage_quotas");
  await ensureTTLIndex(col);

  const today = utcDateString();

  // Increment first (upsert creates doc on first use)
  const result = await col.findOneAndUpdate(
    { email, date: today },
    { $inc: { textCount: 1 }, $setOnInsert: { createdAt: new Date() } },
    { upsert: true, returnDocument: "after" }
  );

  const used = result.textCount;

  if (used > limit) {
    // Roll back the excess increment so the count stays accurate
    await col.updateOne({ email, date: today }, { $inc: { textCount: -1 } });
    return { allowed: false, used: limit, limit, remaining: 0, resetsAt: nextMidnightUTC() };
  }

  return {
    allowed:   true,
    used,
    limit,
    remaining: Math.max(0, limit - used),
    resetsAt:  nextMidnightUTC(),
  };
}

/**
 * Daily image caps from `PLAN_IMAGE_LIMITS` (e.g. free = 2/day), tracked via `imageCount`.
 */
export async function checkAndIncrementImageQuota(email, plan) {
  const limit = getImagePlanLimit(plan);

  if (!isFinite(limit)) {
    return { allowed: true, used: 0, limit: null, remaining: null, resetsAt: null };
  }

  const db  = await getDb();
  const col = db.collection("usage_quotas");
  await ensureTTLIndex(col);

  const today = utcDateString();

  const result = await col.findOneAndUpdate(
    { email, date: today },
    { $inc: { imageCount: 1 }, $setOnInsert: { createdAt: new Date() } },
    { upsert: true, returnDocument: "after" }
  );

  const used = result.imageCount ?? 0;

  if (used > limit) {
    await col.updateOne({ email, date: today }, { $inc: { imageCount: -1 } });
    return { allowed: false, used: limit, limit, remaining: 0, resetsAt: nextMidnightUTC() };
  }

  return {
    allowed:   true,
    used,
    limit,
    remaining: Math.max(0, limit - used),
    resetsAt:  nextMidnightUTC(),
  };
}

/**
 * Read-only quota status for UI display. Does NOT increment.
 * `image` uses `PLAN_IMAGE_LIMITS` (free: 3/day), separate from text `PLAN_LIMITS`.
 */
export async function getQuotaStatus(email, plan) {
  const limit = getPlanLimit(plan);
  const imageLimit = getImagePlanLimit(plan);

  if (!isFinite(limit)) {
    const db = await getDb();
    const doc = await db.collection("usage_quotas").findOne({ email, date: utcDateString() });
    const imageUsed = doc?.imageCount ?? 0;
    return {
      used: 0,
      limit: null,
      remaining: null,
      plan,
      resetsAt: null,
      image: !isFinite(imageLimit)
        ? { used: imageUsed, limit: null, remaining: null }
        : {
            used: imageUsed,
            limit: imageLimit,
            remaining: Math.max(0, imageLimit - imageUsed),
          },
    };
  }

  const db  = await getDb();
  const col = db.collection("usage_quotas");
  const doc = await col.findOne({ email, date: utcDateString() });
  const used = doc?.textCount ?? 0;
  const imageUsed = doc?.imageCount ?? 0;

  return {
    used,
    limit,
    remaining: Math.max(0, limit - used),
    plan,
    resetsAt: nextMidnightUTC(),
    image: !isFinite(imageLimit)
      ? { used: imageUsed, limit: null, remaining: null }
      : {
          used: imageUsed,
          limit: imageLimit,
          remaining: Math.max(0, imageLimit - imageUsed),
        },
  };
}
