import { NextResponse } from "next/server";
import { requireRole } from "@/app/lib/session";
import { getDb } from "@/app/lib/mongodb";

// GET - Get all verifications with analytics
export async function GET(request) {
  try {
    // Check admin role
    const auth = await requireRole(["admin"]);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const db = await getDb();
    
    // Try to get verifications collection
    let verifications = [];
    let verificationStats = {
      total: 0,
      pending: 0,
      completed: 0,
      failed: 0,
      byType: {
        image: 0,
        video: 0,
        text: 0,
      },
    };

    try {
      const verificationsCollection = db.collection("verifications");
      
      // Get all verifications
      verifications = await verificationsCollection
        .find({})
        .sort({ createdAt: -1 })
        .limit(100)
        .toArray();

      // Get statistics
      verificationStats.total = await verificationsCollection.countDocuments({});
      verificationStats.pending = await verificationsCollection.countDocuments({
        status: "pending",
      });
      verificationStats.completed = await verificationsCollection.countDocuments({
        status: "completed",
      });
      verificationStats.failed = await verificationsCollection.countDocuments({
        status: "failed",
      });

      // Count by type
      verificationStats.byType.image = await verificationsCollection.countDocuments({
        type: "image",
      });
      verificationStats.byType.video = await verificationsCollection.countDocuments({
        type: "video",
      });
      verificationStats.byType.text = await verificationsCollection.countDocuments({
        type: "text",
      });
    } catch (error) {
      // Collection doesn't exist yet
      console.log("Verifications collection not found");
    }

    return NextResponse.json({
      verifications,
      stats: verificationStats,
    });
  } catch (error) {
    console.error("Get verifications error:", error);
    return NextResponse.json(
      { error: "An error occurred while fetching verifications" },
      { status: 500 }
    );
  }
}

// PUT - Update verification status
export async function PUT(request) {
  try {
    // Check admin role
    const auth = await requireRole(["admin"]);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const { verificationId, status, notes } = await request.json();

    if (!verificationId || !status) {
      return NextResponse.json(
        { error: "Verification ID and status are required" },
        { status: 400 }
      );
    }

    if (!["pending", "completed", "failed", "approved", "rejected"].includes(status)) {
      return NextResponse.json(
        { error: "Invalid status" },
        { status: 400 }
      );
    }

    const db = await getDb();
    const verifications = db.collection("verifications");

    const updateData = {
      status,
      updatedAt: new Date(),
    };

    if (notes) {
      updateData.adminNotes = notes;
    }

    const result = await verifications.updateOne(
      { _id: verificationId },
      { $set: updateData }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ error: "Verification not found" }, { status: 404 });
    }

    return NextResponse.json({
      message: "Verification status updated successfully",
      verificationId,
      status,
    });
  } catch (error) {
    console.error("Update verification error:", error);
    return NextResponse.json(
      { error: "An error occurred while updating verification" },
      { status: 500 }
    );
  }
}
