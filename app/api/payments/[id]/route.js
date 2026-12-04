import connectToDatabase from "@/lib/mongodb";
import Payment from "@/models/Payment";
import Project from "@/models/Project";
import { jsonResponse } from "@/lib/utils";
import { logActivity } from "@/lib/activity";
import { rupeesToPaise, paiseToRupees } from "@/lib/calculations";
import mongoose from "mongoose";

export const runtime = "nodejs";

const ALLOWED_METHODS = ["Cash", "UPI", "Bank Transfer", "Card", "Other"];
const ALLOWED_TYPES = ["Advance", "Partial", "Final"];

// GET /api/payments/[id] - Fetch a single payment
export async function GET(request, { params }) {
  try {
    const { id } = params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return jsonResponse(false, "Invalid payment ID format", null, 400);
    }

    await connectToDatabase();

    const payment = await Payment.findById(id).populate({
      path: "project",
      select: "title agreedAmount client status",
      populate: { path: "client", select: "fullName company email phone" },
    });

    if (!payment) {
      return jsonResponse(false, "Payment not found", null, 404);
    }

    return jsonResponse(true, "Payment fetched successfully", payment);
  } catch (error) {
    console.error("GET /api/payments/[id] error:", error);
    return jsonResponse(false, error.message || "Failed to fetch payment", null, 500);
  }
}

// PATCH /api/payments/[id] - Edit payment with balance validation
export async function PATCH(request, { params }) {
  try {
    const { id } = params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return jsonResponse(false, "Invalid payment ID format", null, 400);
    }

    await connectToDatabase();

    const existingPayment = await Payment.findById(id);
    if (!existingPayment) {
      return jsonResponse(false, "Payment not found", null, 404);
    }

    const body = await request.json();
    const { amount, paymentDate, paymentMethod, paymentType, referenceNumber, notes } = body;

    const updateData = {};

    if (amount !== undefined) {
      const amountRupees = Number(amount);
      if (isNaN(amountRupees) || amountRupees <= 0) {
        return jsonResponse(false, "Payment amount must be greater than zero", null, 400);
      }

      const newPaise = rupeesToPaise(amountRupees);
      const project = await Project.findById(existingPayment.project);
      if (!project) {
        return jsonResponse(false, "Associated project not found", null, 404);
      }

      const otherPayments = await Payment.find({
        project: existingPayment.project,
        _id: { $ne: id },
      });

      let otherTotalPaid = 0;
      for (const p of otherPayments) {
        otherTotalPaid += Number(p.amount) || 0;
      }
      const availableBalance = Math.max(0, (project.agreedAmount || 0) - otherTotalPaid);

      if (newPaise > availableBalance) {
        return jsonResponse(
          false,
          `Amount exceeds available project balance (Rs. ${paiseToRupees(availableBalance).toLocaleString("en-IN")})`,
          null,
          400
        );
      }

      updateData.amount = newPaise;
    }

    if (paymentDate !== undefined) {
      const parsedDate = new Date(paymentDate);
      if (isNaN(parsedDate.getTime())) {
        return jsonResponse(false, "Invalid payment date", null, 400);
      }
      updateData.paymentDate = parsedDate;
    }

    if (paymentMethod !== undefined) {
      if (!ALLOWED_METHODS.includes(paymentMethod)) {
        return jsonResponse(false, "Invalid payment method", null, 400);
      }
      updateData.paymentMethod = paymentMethod;
    }

    if (paymentType !== undefined) {
      if (!ALLOWED_TYPES.includes(paymentType)) {
        return jsonResponse(false, "Invalid payment type", null, 400);
      }
      updateData.paymentType = paymentType;
    }

    if (referenceNumber !== undefined) updateData.referenceNumber = referenceNumber.trim();
    if (notes !== undefined) updateData.notes = notes.trim();

    const updatedPayment = await Payment.findByIdAndUpdate(id, updateData, {
      new: true,
      runValidators: true,
    }).populate({
      path: "project",
      select: "title agreedAmount client status",
      populate: { path: "client", select: "fullName company email" },
    });

    await logActivity({
      project: existingPayment.project,
      title: "Payment Updated",
      description: `Updated payment record of Rs. ${paiseToRupees(updatedPayment.amount).toLocaleString("en-IN")}`,
      type: "PAYMENT_UPDATED",
    });

    return jsonResponse(true, "Payment updated successfully", updatedPayment);
  } catch (error) {
    console.error("PATCH /api/payments/[id] error:", error);
    return jsonResponse(false, error.message || "Failed to update payment", null, 500);
  }
}

// DELETE /api/payments/[id] - Delete payment and log activity
export async function DELETE(request, { params }) {
  try {
    const { id } = params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return jsonResponse(false, "Invalid payment ID format", null, 400);
    }

    await connectToDatabase();

    const deleted = await Payment.findByIdAndDelete(id);
    if (!deleted) {
      return jsonResponse(false, "Payment not found", null, 404);
    }

    await logActivity({
      project: deleted.project,
      title: "Payment Deleted",
      description: `Deleted payment record of Rs. ${paiseToRupees(deleted.amount).toLocaleString("en-IN")}`,
      type: "PAYMENT_DELETED",
    });

    return jsonResponse(true, "Payment record deleted successfully", { id });
  } catch (error) {
    console.error("DELETE /api/payments/[id] error:", error);
    return jsonResponse(false, error.message || "Failed to delete payment", null, 500);
  }
}
