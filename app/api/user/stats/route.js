import { NextResponse } from "next/server";
import { requireAuth } from "@/app/lib/session";
import { getDb } from "@/app/lib/mongodb";

// GET - Get user dashboard statistics
export async function GET(request) {
  try {
    // Check authentication
    const auth = await requireAuth();
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { email } = auth.session;

    const db = await getDb();
    
    // Get user's verification statistics
    let verificationStats = {
      total: 0,
      pending: 0,
      completed: 0,
      failed: 0,
    };

    try {
      const verifications = db.collection("verifications");
      verificationStats.total = await verifications.countDocuments({ userEmail: email });
      verificationStats.pending = await verifications.countDocuments({
        userEmail: email,
        status: "pending",
      });
      verificationStats.completed = await verifications.countDocuments({
        userEmail: email,
        status: "completed",
      });
      verificationStats.failed = await verifications.countDocuments({
        userEmail: email,
        status: "failed",
      });
    } catch (error) {
      // Collection doesn't exist yet
    }

    // Get recent verifications
    let recentVerifications = [];
    try {
      const verifications = db.collection("verifications");
      recentVerifications = await verifications
        .find({ userEmail: email })
        .sort({ createdAt: -1 })
        .limit(5)
        .toArray();
    } catch (error) {
      // Collection doesn't exist yet
    }

    return NextResponse.json({
      stats: verificationStats,
      recentVerifications,
    });
  } catch (error) {
    console.error("Get user stats error:", error);
    return NextResponse.json(
      { error: "An error occurred while fetching statistics" },
      { status: 500 }
    );
  }
}
