import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { getDb } from "@/app/lib/mongodb";

export async function POST(request) {
  try {
    const { username, email, password } = await request.json();

    if (!username || !email || !password) {
      return NextResponse.json({ error: "All fields are required" }, { status: 400 });
    }

    const db = await getDb();
    const users = db.collection("users");

    const existingUser = await users.findOne({ email });
    if (existingUser) {
      return NextResponse.json({ error: "User already exists" }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const result = await users.insertOne({
      username,
      email,
      password: hashedPassword,
      role: "user", // Default role for new users
      createdAt: new Date(),
    });

    console.log("User created:", result.insertedId);

    return NextResponse.json({ message: "Signup successful" });
  } catch (error) {
    console.error("Signup error:", error.message); // Specific error message
    return NextResponse.json({ error: "An error occurred during signup" }, { status: 500 });
  }
}