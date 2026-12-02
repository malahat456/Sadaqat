import { NextResponse } from "next/server";
import { requireRole } from "@/app/lib/session";
import { getDb } from "@/app/lib/mongodb";

// GET - Get system settings
export async function GET(request) {
  try {
    // Check admin role
    const auth = await requireRole(["admin"]);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const db = await getDb();
    
    // Get or create settings collection
    const settings = db.collection("settings");
    let systemSettings = await settings.findOne({ type: "system" });

    // Default settings if not exists
    if (!systemSettings) {
      systemSettings = {
        type: "system",
        maxFileSize: 25 * 1024 * 1024, // 25MB
        allowedImageTypes: [".jpg", ".jpeg", ".png", ".gif"],
        allowedVideoTypes: [".mp4", ".mov", ".avi"],
        allowedTextTypes: [".txt", ".doc", ".docx", ".pdf"],
        otpExpiry: 10, // minutes
        sessionExpiry: 7, // days
        autoApproveVerifications: false,
        requireAdminApproval: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      
      await settings.insertOne(systemSettings);
    }

    return NextResponse.json({
      settings: systemSettings,
    });
  } catch (error) {
    console.error("Get settings error:", error);
    return NextResponse.json(
      { error: "An error occurred while fetching settings" },
      { status: 500 }
    );
  }
}

// PUT - Update system settings
export async function PUT(request) {
  try {
    // Check admin role
    const auth = await requireRole(["admin"]);
    if (auth.error) {
      return NextResponse.json({ error: auth.error }, { status: auth.status });
    }

    const updates = await request.json();

    const db = await getDb();
    const settings = db.collection("settings");

    const result = await settings.updateOne(
      { type: "system" },
      {
        $set: {
          ...updates,
          updatedAt: new Date(),
        },
      },
      { upsert: true }
    );

    return NextResponse.json({
      message: "Settings updated successfully",
      updated: result.modifiedCount > 0,
    });
  } catch (error) {
    console.error("Update settings error:", error);
    return NextResponse.json(
      { error: "An error occurred while updating settings" },
      { status: 500 }
    );
  }
}
