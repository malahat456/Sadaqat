import { NextResponse } from "next/server";
import { requireRole } from "@/app/lib/session";
import { getDb } from "@/app/lib/mongodb";

// GET - Get admin dashboard statistics
export async function GET(request) {
  try {
    // Check admin role
    const auth = await requireRole(["admin"]);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const db = await getDb();
    const users = db.collection("users");

    // Get user statistics
    const totalUsers = await users.countDocuments({});
    const adminUsers = await users.countDocuments({ role: "admin" });
    const regularUsers = await users.countDocuments({ role: "user" });
    
    // Get users created in last 7 days
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const newUsers = await users.countDocuments({
      createdAt: { $gte: sevenDaysAgo },
    });

    // Get active users (logged in within last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const activeUsers = await users.countDocuments({
      lastLogin: { $gte: thirtyDaysAgo },
    });

    // Get verification statistics (if verifications collection exists)
    let verificationStats = {
      total: 0,
      pending: 0,
      completed: 0,
    };

    try {
      const verifications = db.collection("verifications");
      verificationStats.total = await verifications.countDocuments({});
      verificationStats.pending = await verifications.countDocuments({
        status: "pending",
      });
      verificationStats.completed = await verifications.countDocuments({
        status: "completed",
      });
    } catch (error) {
      // Collection doesn't exist yet, use default values
    }

    return NextResponse.json({
      users: {
        total: totalUsers,
        admins: adminUsers,
        regular: regularUsers,
        new: newUsers,
        active: activeUsers,
      },
      verifications: verificationStats,
    });
  } catch (error) {
    console.error("Get stats error:", error);
    return NextResponse.json(
      { error: "An error occurred while fetching statistics" },
      { status: 500 }
    );
  }
}
