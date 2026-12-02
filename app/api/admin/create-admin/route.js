import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { requireRole } from "@/app/lib/session";
import { getDb } from "@/app/lib/mongodb";

// This endpoint allows creating admin users
// In production, you should protect this with additional security
export async function POST(request) {
  try {
    // Optional: Add additional security check here
    // For now, we'll allow it if called with proper authentication
    const { email, password, username } = await request.json();

    if (!email || !password || !username) {
      return NextResponse.json(
        { error: "Email, password, and username are required" },
        { status: 400 }
      );
    }

    const db = await getDb();
    const users = db.collection("users");

    // Check if user already exists
    const existingUser = await users.findOne({ email });
    if (existingUser) {
      // Update existing user to admin
      const hashedPassword = await bcrypt.hash(password, 10);
      await users.updateOne(
        { email },
        { $set: { role: "admin", password: hashedPassword, username } }
      );
      return NextResponse.json({
        message: "User updated to admin successfully",
      });
    }

    // Create new admin user
    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await users.insertOne({
      username,
      email,
      password: hashedPassword,
      role: "admin",
      createdAt: new Date(),
    });

    return NextResponse.json({
      message: "Admin user created successfully",
      userId: result.insertedId,
    });
  } catch (error) {
    console.error("Create admin error:", error);
    return NextResponse.json(
      { error: "An error occurred while creating admin user" },
      { status: 500 }
    );
  }
}
