import { NextResponse } from "next/server";
import { getSession } from "@/app/lib/session";
import { readAnonTrialsState } from "@/app/lib/anonTrials";
import { ANON_TEXT_LIMIT, ANON_IMAGE_LIMIT } from "@/app/lib/trialConstants";

/**
 * GET — guest trial status (no auth) or `{ authenticated: true }` when logged in.
 * Logged-in clients should use `/api/user/quota` for real limits.
 */
export async function GET() {
  const session = await getSession();
  if (session?.email) {
    return NextResponse.json({ authenticated: true });
  }

  const { textUsed, imageUsed } = await readAnonTrialsState();
  return NextResponse.json({
    authenticated: false,
    text: {
      used: textUsed,
      limit: ANON_TEXT_LIMIT,
      remaining: Math.max(0, ANON_TEXT_LIMIT - textUsed),
    },
    image: {
      used: imageUsed,
      limit: ANON_IMAGE_LIMIT,
      remaining: Math.max(0, ANON_IMAGE_LIMIT - imageUsed),
    },
  });
}
