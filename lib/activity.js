import Activity from "@/models/Activity";

// Save an activity log record without failing the main action
export async function logActivity({ project = null, title, description, type }) {
  try {
    return await Activity.create({ project, title, description, type });
  } catch (error) {
    console.error("Activity logging error:", error);
    return null;
  }
}
