import connectToDatabase from "@/lib/mongodb";
import Activity from "@/models/Activity";
import { jsonResponse } from "@/lib/utils";
import mongoose from "mongoose";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/activities
 * Fetch recent activity history with optional project or type filters
 */
export async function GET(request) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const limit = Math.min(100, Math.max(1, parseInt(searchParams.get("limit") || "50", 10)));
    const projectId = searchParams.get("project") || "";
    const type = searchParams.get("type") || "";

    const query = {};
    if (projectId && mongoose.Types.ObjectId.isValid(projectId)) {
      query.project = projectId;
    }
    if (type) {
      query.type = type;
    }

    const activities = await Activity.find(query)
      .populate("project", "title status client")
      .sort({ createdAt: -1 })
      .limit(limit);

    return jsonResponse(true, "Activities fetched successfully", activities);
  } catch (error) {
    console.error("GET /api/activities error:", error);
    return jsonResponse(false, error.message || "Failed to fetch activities", null, 500);
  }
}
