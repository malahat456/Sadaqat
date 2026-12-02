import { NextResponse } from "next/server";
import { requireRole } from "@/app/lib/session";
import { getDb } from "@/app/lib/mongodb";

// GET - Get all users (Admin only)
export async function GET(request) {
  try {
    // Check admin role
    const auth = await requireRole(["admin"]);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const db = await getDb();
    const users = db.collection("users");

    // Get all users (without password)
    const allUsers = await users
      .find({}, { projection: { password: 0 } })
      .sort({ createdAt: -1 })
      .toArray();

    // Get statistics
    const totalUsers = await users.countDocuments({});
    const adminUsers = await users.countDocuments({ role: "admin" });
    const regularUsers = await users.countDocuments({ role: "user" });

    return NextResponse.json({
      users: allUsers,
      stats: {
        total: totalUsers,
        admins: adminUsers,
        regular: regularUsers,
      },
    });
  } catch (error) {
    console.error("Get users error:", error);
    return NextResponse.json(
      { error: "An error occurred while fetching users" },
      { status: 500 }
    );
  }
}

// DELETE - Remove a user (admin cannot delete themselves)
export async function DELETE(request) {
  try {
    const auth = await requireRole(["admin"]);
    if (auth.error) return NextResponse.json({ error: auth.error }, { status: auth.status });

    const { email } = await request.json();
    if (!email) return NextResponse.json({ error: "Email is required" }, { status: 400 });

    if (email === auth.session.email) {
      return NextResponse.json({ error: "You cannot delete your own account" }, { status: 403 });
    }

    const db    = await getDb();
    const users = db.collection("users");
    const user  = await users.findOne({ email }, { projection: { role: 1 } });
    if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

    await users.deleteOne({ email });

    // Clean up related data
    try { await db.collection("subscriptions").deleteMany({ email }); } catch (_) {}
    try { await db.collection("feedbacks").deleteMany({ email });     } catch (_) {}

    return NextResponse.json({ message: "User deleted successfully" });
  } catch (error) {
    console.error("Delete user error:", error);
    return NextResponse.json({ error: "An error occurred while deleting the user" }, { status: 500 });
  }
}

// PUT - Update user role
export async function PUT(request) {
  try {
    // Check admin role
    const auth = await requireRole(["admin"]);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { email, role } = await request.json();

    if (!email || !role) {
      return NextResponse.json(
        { error: "Email and role are required" },
        { status: 400 }
      );
    }

    if (!["admin", "user"].includes(role)) {
      return NextResponse.json(
        { error: "Invalid role. Must be 'admin' or 'user'" },
        { status: 400 }
      );
    }

    const db = await getDb();
    const users = db.collection("users");

    const result = await users.updateOne(
      { email },
      { $set: { role } }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      message: "User role updated successfully",
      email,
      role,
    });
  } catch (error) {
    console.error("Update user role error:", error);
    return NextResponse.json(
      { error: "An error occurred while updating user role" },
      { status: 500 }
    );
  }
}
