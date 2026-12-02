import { createHmac, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { ANON_TEXT_LIMIT, ANON_IMAGE_LIMIT } from "./trialConstants";

/** HttpOnly signed cookie — counts guest tries per browser (not IP-based). */
export const ANON_TRIALS_COOKIE = "verifyme_anon_trials";

function getSecret() {
  const s = process.env.ANON_TRIALS_SECRET;
  if (s && s.length >= 16) return s;
  if (process.env.MONGODB_URI && process.env.MONGODB_URI.length >= 24) {
    return createHmac("sha256", "verifyme-anon-v1")
      .update(process.env.MONGODB_URI)
      .digest("hex");
  }
  return "verifyme-dev-anon-secret-min-32-chars!!";
}

/**
 * @typedef {{ t: number, i: number }} AnonPayload
 * t = text verifications consumed, i = image verifications consumed
 */

function signBody(bodyB64) {
  return createHmac("sha256", getSecret()).update(bodyB64).digest("base64url");
}

export function encodeAnonTrials(state) {
  const t = Math.max(0, Math.min(ANON_TEXT_LIMIT, Math.floor(Number(state.textUsed) || 0)));
  const i = Math.max(0, Math.min(ANON_IMAGE_LIMIT, Math.floor(Number(state.imageUsed) || 0)));
  const payload = JSON.stringify({ t, i });
  const bodyB64 = Buffer.from(payload, "utf8").toString("base64url");
  const sig = signBody(bodyB64);
  return `${bodyB64}.${sig}`;
}

/** @returns {AnonPayload | null} */
export function decodeAnonTrials(cookieValue) {
  if (!cookieValue || typeof cookieValue !== "string") return null;
  const dot = cookieValue.lastIndexOf(".");
  if (dot <= 0) return null;
  const bodyB64 = cookieValue.slice(0, dot);
  const sig = cookieValue.slice(dot + 1);
  const expected = signBody(bodyB64);
  const a = Buffer.from(sig, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return null;
  try {
    if (!timingSafeEqual(a, b)) return null;
  } catch {
    return null;
  }
  try {
    const raw = JSON.parse(Buffer.from(bodyB64, "base64url").toString("utf8"));
    return {
      t: Math.max(0, Math.min(ANON_TEXT_LIMIT, Math.floor(Number(raw.t) || 0))),
      i: Math.max(0, Math.min(ANON_IMAGE_LIMIT, Math.floor(Number(raw.i) || 0))),
    };
  } catch {
    return null;
  }
}

export async function readAnonTrialsState() {
  const store = await cookies();
  const raw = store.get(ANON_TRIALS_COOKIE)?.value;
  const p = decodeAnonTrials(raw);
  if (!p) return { textUsed: 0, imageUsed: 0 };
  return { textUsed: p.t, imageUsed: p.i };
}

/** Attach updated guest counts to a NextResponse (call after successful verify). */
export function setAnonTrialsCookie(res, state) {
  res.cookies.set(ANON_TRIALS_COOKIE, encodeAnonTrials(state), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 400,
  });
}
