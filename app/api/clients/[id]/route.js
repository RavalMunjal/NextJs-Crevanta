import connectToDatabase from "@/lib/mongodb";
import Client from "@/models/Client";
import Project from "@/models/Project";
import Payment from "@/models/Payment";
import { jsonResponse, isValidEmail, isValidPhone } from "@/lib/utils";
import { calculateBalance } from "@/lib/calculations";
import { logActivity } from "@/lib/activity";
import mongoose from "mongoose";

export const runtime = "nodejs";

/**
 * GET /api/clients/[id]
 * Fetch client details, associated projects, payment history, and financial summary
 */
export async function GET(request, { params }) {
  try {
    const { id } = params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return jsonResponse(false, "Invalid client ID format", null, 400);
    }

    await connectToDatabase();

    const client = await Client.findById(id);
    if (!client) {
      return jsonResponse(false, "Client not found", null, 404);
    }

    const projects = await Project.find({ client: id }).sort({ createdAt: -1 });
    const projectIds = projects.map((p) => p._id);

    const payments = await Payment.find({ project: { $in: projectIds } })
      .populate({
        path: "project",
        select: "title agreedAmount status client",
        populate: { path: "client", select: "fullName company email" },
      })
      .sort({ paymentDate: -1 });

    const totalAgreed = projects.reduce(
      (sum, p) => sum + (Number(p.agreedAmount) || 0),
      0
    );

    const summary = calculateBalance(totalAgreed, payments);

    return jsonResponse(true, "Client details fetched successfully", {
      client,
      projects,
      payments,
      financialSummary: {
        totalProjects: projects.length,
        totalAgreedPaise: summary.agreedAmount,
        totalPaidPaise: summary.totalPaid,
        outstandingPaise: summary.outstanding,
        paymentStatus: summary.status,
      },
    });
  } catch (error) {
    console.error("GET /api/clients/[id] error:", error);
    return jsonResponse(false, error.message || "Failed to fetch client details", null, 500);
  }
}

/**
 * PATCH /api/clients/[id]
 * Update an existing client profile and record update activity
 */
export async function PATCH(request, { params }) {
  try {
    const { id } = params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return jsonResponse(false, "Invalid client ID format", null, 400);
    }

    await connectToDatabase();

    const body = await request.json();
    const { fullName, email, phone, company, address, notes } = body;

    if (fullName !== undefined && !fullName.trim()) {
      return jsonResponse(false, "Full name cannot be empty", null, 400);
    }

    if (email !== undefined && !isValidEmail(email)) {
      return jsonResponse(false, "Please provide a valid email address", null, 400);
    }

    if (phone !== undefined && !isValidPhone(phone)) {
      return jsonResponse(false, "Phone number must contain 7 to 15 digits", null, 400);
    }

    // Whitelist only expected fields
    const updateData = {};
    if (fullName !== undefined) updateData.fullName = fullName.trim();
    if (email !== undefined) updateData.email = email.trim().toLowerCase();
    if (phone !== undefined) updateData.phone = phone.trim();
    if (company !== undefined) updateData.company = company.trim();
    if (address !== undefined) updateData.address = address.trim();
    if (notes !== undefined) updateData.notes = notes.trim();

    const updatedClient = await Client.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    });

    if (!updatedClient) {
      return jsonResponse(false, "Client not found", null, 404);
    }

    await logActivity({
      title: "Client Updated",
      description: `Updated client profile for "${updatedClient.fullName}"`,
      type: "CLIENT_UPDATED",
    });

    return jsonResponse(true, "Client updated successfully", updatedClient);
  } catch (error) {
    console.error("PATCH /api/clients/[id] error:", error);
    return jsonResponse(false, error.message || "Failed to update client", null, 500);
  }
}

/**
 * DELETE /api/clients/[id]
 * Safe deletion: prevent deleting clients with associated projects or financial records
 */
export async function DELETE(request, { params }) {
  try {
    const { id } = params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return jsonResponse(false, "Invalid client ID format", null, 400);
    }

    await connectToDatabase();

    const projectCount = await Project.countDocuments({ client: id });
    if (projectCount > 0) {
      return jsonResponse(
        false,
        `Cannot delete client. This client has ${projectCount} associated project(s). Resolve or delete those projects first.`,
        null,
        409
      );
    }

    const deletedClient = await Client.findByIdAndDelete(id);
    if (!deletedClient) {
      return jsonResponse(false, "Client not found", null, 404);
    }

    return jsonResponse(true, "Client deleted successfully", { id });
  } catch (error) {
    console.error("DELETE /api/clients/[id] error:", error);
    return jsonResponse(false, error.message || "Failed to delete client", null, 500);
  }
}
