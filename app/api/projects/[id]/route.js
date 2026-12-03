import connectToDatabase from "@/lib/mongodb";
import Project from "@/models/Project";
import Client from "@/models/Client";
import Task from "@/models/Task";
import Deliverable from "@/models/Deliverable";
import Payment from "@/models/Payment";
import Activity from "@/models/Activity";
import { jsonResponse } from "@/lib/utils";
import { logActivity } from "@/lib/activity";
import { calculateBalance, rupeesToPaise, paiseToRupees } from "@/lib/calculations";
import mongoose from "mongoose";

export const runtime = "nodejs";

const ALLOWED_STATUSES = ["Planning", "In Progress", "On Hold", "Completed", "Cancelled"];
const ALLOWED_PRIORITIES = ["Low", "Medium", "High"];

/**
 * GET /api/projects/[id]
 * Fetch full project workspace: details, client, tasks, deliverables, payments, activities
 */
export async function GET(request, { params }) {
  try {
    const { id } = params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return jsonResponse(false, "Invalid project ID format", null, 400);
    }

    await connectToDatabase();

    const project = await Project.findById(id).populate(
      "client",
      "fullName company email phone"
    );
    if (!project) {
      return jsonResponse(false, "Project not found", null, 404);
    }

    const [tasks, deliverables, payments, activities] = await Promise.all([
      Task.find({ project: id }).sort({ createdAt: -1 }),
      Deliverable.find({ project: id }).sort({ createdAt: -1 }),
      Payment.find({ project: id })
        .populate({
          path: "project",
          select: "title agreedAmount status client",
          populate: { path: "client", select: "fullName company email" },
        })
        .sort({ paymentDate: -1 }),
      Activity.find({ project: id }).sort({ createdAt: -1 }).limit(25),
    ]);

    const financialSummary = calculateBalance(project.agreedAmount, payments);

    return jsonResponse(true, "Project workspace loaded successfully", {
      project,
      tasks,
      deliverables,
      payments,
      activities,
      financialSummary,
    });
  } catch (error) {
    console.error("GET /api/projects/[id] error:", error);
    return jsonResponse(false, error.message || "Failed to fetch project workspace", null, 500);
  }
}

/**
 * PATCH /api/projects/[id]
 * Update project details, status, priority, dates, or financial terms
 */
export async function PATCH(request, { params }) {
  try {
    const { id } = params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return jsonResponse(false, "Invalid project ID format", null, 400);
    }

    await connectToDatabase();

    const currentProject = await Project.findById(id);
    if (!currentProject) {
      return jsonResponse(false, "Project not found", null, 404);
    }

    const body = await request.json();
    const {
      title,
      client,
      description,
      budget,
      agreedAmount,
      startDate,
      deadline,
      priority,
      status,
      progress,
    } = body;

    const updateData = {};

    if (title !== undefined) {
      if (!title.trim()) {
        return jsonResponse(false, "Project title cannot be empty", null, 400);
      }
      updateData.title = title.trim();
    }

    if (client !== undefined) {
      if (!mongoose.Types.ObjectId.isValid(client)) {
        return jsonResponse(false, "Invalid client reference", null, 400);
      }
      const existingClient = await Client.findById(client);
      if (!existingClient) {
        return jsonResponse(false, "Selected client does not exist", null, 404);
      }
      updateData.client = client;
    }

    if (description !== undefined) {
      updateData.description = description.trim();
    }

    if (priority !== undefined) {
      if (!ALLOWED_PRIORITIES.includes(priority)) {
        return jsonResponse(false, "Invalid project priority", null, 400);
      }
      updateData.priority = priority;
    }

    // Validate agreed amount against payments already received
    if (agreedAmount !== undefined) {
      const agreedNum = Number(agreedAmount);
      if (isNaN(agreedNum) || agreedNum < 0) {
        return jsonResponse(false, "Agreed amount cannot be negative", null, 400);
      }

      const newAgreedPaise = rupeesToPaise(agreedNum);
      const payments = await Payment.find({ project: id });
      const totalPaid = payments.reduce((sum, p) => sum + Number(p.amount || 0), 0);

      if (newAgreedPaise < totalPaid) {
        return jsonResponse(
          false,
          `Cannot reduce agreed amount below received payments (Rs. ${paiseToRupees(totalPaid).toLocaleString("en-IN")})`,
          null,
          400
        );
      }
      updateData.agreedAmount = newAgreedPaise;
    }

    if (budget !== undefined) {
      const budgetNum = Number(budget);
      if (isNaN(budgetNum) || budgetNum < 0) {
        return jsonResponse(false, "Budget cannot be negative", null, 400);
      }
      updateData.budget = rupeesToPaise(budgetNum);
    }

    // Validate date consistency
    const finalStart = startDate !== undefined ? new Date(startDate) : currentProject.startDate;
    const finalDeadline = deadline !== undefined ? new Date(deadline) : currentProject.deadline;

    if (isNaN(finalStart.getTime()) || isNaN(finalDeadline.getTime())) {
      return jsonResponse(false, "Invalid start or deadline date", null, 400);
    }

    if (finalDeadline < finalStart) {
      return jsonResponse(false, "Project deadline cannot be earlier than start date", null, 400);
    }

    if (startDate !== undefined) updateData.startDate = finalStart;
    if (deadline !== undefined) updateData.deadline = finalDeadline;

    if (progress !== undefined) {
      updateData.progress = Math.min(100, Math.max(0, Number(progress) || 0));
    }

    let statusChanged = false;
    if (status !== undefined) {
      if (!ALLOWED_STATUSES.includes(status)) {
        return jsonResponse(false, "Invalid project status", null, 400);
      }
      statusChanged = status !== currentProject.status;
      updateData.status = status;
    }

    const updatedProject = await Project.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    }).populate("client", "fullName company email");

    if (statusChanged) {
      await logActivity({
        project: id,
        title: "Project Status Changed",
        description: `Project "${updatedProject.title}" status changed from ${currentProject.status} to ${status}`,
        type: "PROJECT_STATUS_CHANGED",
      });
    } else {
      await logActivity({
        project: id,
        title: "Project Updated",
        description: `Updated project details for "${updatedProject.title}"`,
        type: "PROJECT_UPDATED",
      });
    }

    return jsonResponse(true, "Project updated successfully", updatedProject);
  } catch (error) {
    console.error("PATCH /api/projects/[id] error:", error);
    return jsonResponse(false, error.message || "Failed to update project", null, 500);
  }
}

/**
 * DELETE /api/projects/[id]
 * Safe delete: prevent deletion if tasks, deliverables, or payments exist
 */
export async function DELETE(request, { params }) {
  try {
    const { id } = params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return jsonResponse(false, "Invalid project ID format", null, 400);
    }

    await connectToDatabase();

    const [taskCount, deliverableCount, paymentCount] = await Promise.all([
      Task.countDocuments({ project: id }),
      Deliverable.countDocuments({ project: id }),
      Payment.countDocuments({ project: id }),
    ]);

    if (taskCount > 0 || deliverableCount > 0 || paymentCount > 0) {
      return jsonResponse(
        false,
        `Cannot delete project with dependent records (${taskCount} task(s), ${deliverableCount} deliverable(s), ${paymentCount} payment(s)). Resolve them first.`,
        null,
        409
      );
    }

    const deletedProject = await Project.findByIdAndDelete(id);
    if (!deletedProject) {
      return jsonResponse(false, "Project not found", null, 404);
    }

    return jsonResponse(true, "Project deleted successfully", { id });
  } catch (error) {
    console.error("DELETE /api/projects/[id] error:", error);
    return jsonResponse(false, error.message || "Failed to delete project", null, 500);
  }
}
