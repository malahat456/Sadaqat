import { NextResponse } from "next/server";
import { requireRole } from "@/app/lib/session";
import { getDb } from "@/app/lib/mongodb";

// GET - Get system logs
export async function GET(request) {
  try {
    // Check admin role
    const auth = await requireRole(["admin"]);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const db = await getDb();
    
    // Get recent user activities as logs
    const users = db.collection("users");
    const recentUsers = await users
      .find({ lastLogin: { $exists: true } })
      .sort({ lastLogin: -1 })
      .limit(50)
      .toArray();

    // Format as logs
    const logs = recentUsers.map((user) => ({
      id: user._id,
      type: "user_login",
      message: `${user.username || user.email} logged in`,
      timestamp: user.lastLogin,
      user: user.email,
    }));

    // Sort by timestamp
    logs.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

    return NextResponse.json({
      logs: logs.slice(0, 100), // Return last 100 logs
      total: logs.length,
    });
  } catch (error) {
    console.error("Get logs error:", error);
    return NextResponse.json(
      { error: "An error occurred while fetching logs" },
      { status: 500 }
    );
  }
}
