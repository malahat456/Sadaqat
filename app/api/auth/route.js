import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { createSessionCookie } from "@/app/lib/session";
import { getDb } from "@/app/lib/mongodb";

// Email transporter setup
const smtpUser = process.env.SMTP_USER;
const smtpPass = process.env.SMTP_PASS;

let transporterPromise = null;
async function getTransporter() {
  if (transporterPromise) return transporterPromise;
  transporterPromise = (async () => {
    const mod = await import("nodemailer");
    const nodemailer = mod?.default ?? mod;
    return nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });
  })();
  return transporterPromise;
}

// POST - login with password
export async function POST(request) {
  try {
    const { email, password, action } = await request.json();
    if (action !== "login") {
      return NextResponse.json({ error: "Invalid action" }, { status: 400 });
    }

    const db = await getDb();
    const users = db.collection("users");

    const user = await users.findOne({ email });
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return NextResponse.json({ error: "Incorrect password" }, { status: 400 });
    }

    const now = new Date();
    const threeWeeks = 21 * 24 * 60 * 60 * 1000;
    const shouldSendOTP = !user.lastLogin || (now - new Date(user.lastLogin)) > threeWeeks;

    if (shouldSendOTP) {
      if (!smtpUser || !smtpPass) {
        return NextResponse.json(
          { error: "SMTP is not configured on the server" },
          { status: 500 }
        );
      }
      const otp = Math.floor(100000 + Math.random() * 900000).toString();
      await users.updateOne(
        { email },
        { $set: { otp, otpGeneratedAt: now } }
      );
      // send email...
      const transporter = await getTransporter();
      await transporter.sendMail({
        from: smtpUser,
        to: email,
        subject: "Your VerifyMe Login OTP",
        text: `Your OTP is ${otp}. Valid for 10 minutes.`,
      });
      return NextResponse.json({ message: "OTP sent to your Gmail" });
    }

    // Successful password login → return role too
    await users.updateOne({ email }, { $set: { lastLogin: now } });

    const userData = {
      username: user.username,
      email: user.email,
      role: user.role || "user"
    };

    // Create session
    const response = NextResponse.json({
      message: "Login successful",
      user: userData
    });

    // Set session cookie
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
    console.error("Login error:", error);
    return NextResponse.json({ error: "An error occurred during login" }, { status: 500 });
  }
}

// PUT - OTP verification
export async function PUT(request) {
  try {
    const { email, otp } = await request.json();
    const db = await getDb();
    const users = db.collection("users");

    const user = await users.findOne({ email });
    if (!user || user.otp !== otp || !user.otpGeneratedAt) {
      return NextResponse.json({ error: "Invalid or expired OTP" }, { status: 400 });
    }

    const otpAge = (new Date() - new Date(user.otpGeneratedAt)) / (1000 * 60);
    if (otpAge > 10) {
      return NextResponse.json({ error: "OTP expired" }, { status: 400 });
    }

    await users.updateOne(
      { email },
      { $set: { lastLogin: new Date() }, $unset: { otp: "", otpGeneratedAt: "" } }
    );

    const userData = {
      username: user.username,
      email: user.email,
      role: user.role || "user"
    };

    // Create session
    const response = NextResponse.json({
      message: "Login successful with OTP",
      user: userData
    });

    // Set session cookie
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
    console.error("OTP verification error:", error);
    return NextResponse.json({ error: "An error occurred during verification" }, { status: 500 });
  }
}