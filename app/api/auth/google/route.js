import { NextResponse } from "next/server";
import { getDb } from "@/app/lib/mongodb";
import { createSessionCookie } from "@/app/lib/session";

function safeUsernameFromEmail(email) {
  const base = (email || "user").split("@")[0] || "user";
  return base.replace(/[^a-zA-Z0-9_]/g, "_").slice(0, 24) || "user";
}

export async function POST(request) {
  try {
    const { credential } = await request.json();
    if (!credential) {
      return NextResponse.json({ error: "Missing Google credential" }, { status: 400 });
    }

    const clientId =
      process.env.GOOGLE_CLIENT_ID || process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

    if (!clientId) {
      return NextResponse.json(
        { error: "Google sign-in is not configured (missing GOOGLE_CLIENT_ID)" },
        { status: 500 }
      );
    }

    // Verify ID token via Google's tokeninfo endpoint (no extra deps).
    const verifyRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`,
      { cache: "no-store" }
    );
    const tokenInfo = await verifyRes.json();
    if (!verifyRes.ok) {
      return NextResponse.json(
        { error: tokenInfo?.error_description || "Invalid Google token" },
        { status: 401 }
      );
    }

    if (tokenInfo.aud !== clientId) {
      return NextResponse.json({ error: "Google token audience mismatch" }, { status: 401 });
    }

    const email = tokenInfo.email;
    const emailVerified = tokenInfo.email_verified === "true" || tokenInfo.email_verified === true;
    if (!email || !emailVerified) {
      return NextResponse.json({ error: "Google email not verified" }, { status: 401 });
    }

    const db = await getDb();
    const users = db.collection("users");

    const existing = await users.findOne({ email });
    if (!existing) {
      const username = safeUsernameFromEmail(email);
      await users.insertOne({
        username,
        email,
        role: "user",
        googleSub: tokenInfo.sub,
        createdAt: new Date(),
        lastLogin: new Date(),
      });
    } else {
      await users.updateOne(
        { email },
        {
          $set: {
            lastLogin: new Date(),
            googleSub: existing.googleSub || tokenInfo.sub,
          },
        }
      );
    }

    const user = await users.findOne({ email });
    const userData = {
      username: user?.username || safeUsernameFromEmail(email),
      email,
      role: user?.role || "user",
    };

    const response = NextResponse.json({ message: "Google sign-in successful", user: userData });

    const sessionCookie = createSessionCookie(userData);
    response.cookies.set(sessionCookie.name, sessionCookie.value, {
      httpOnly: sessionCookie.httpOnly,
      secure: sessionCookie.secure,
      sameSite: sessionCookie.sameSite,
      maxAge: sessionCookie.maxAge,
      path: sessionCookie.path,
    });

    return response;
  } catch (error) {
    console.error("Google auth error:", error);
    return NextResponse.json(
      { error: "An error occurred during Google sign-in" },
      { status: 500 }
    );
  }
}

