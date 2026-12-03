import connectToDatabase from "@/lib/mongodb";
import Payment from "@/models/Payment";
import { jsonResponse } from "@/lib/utils";
import { logActivity } from "@/lib/activity";
import { rupeesToPaise } from "@/lib/calculations";
import { createPaymentSafely } from "@/lib/paymentHelper";
import mongoose from "mongoose";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_METHODS = ["Cash", "UPI", "Bank Transfer", "Card", "Other"];
const ALLOWED_TYPES = ["Advance", "Partial", "Final"];

/**
 * GET /api/payments
 * List payment records with search, project, client, method, type, and date range filters
 */
export async function GET(request) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const projectId = searchParams.get("project") || "";
    const clientId = searchParams.get("client") || "";
    const method = searchParams.get("method") || "";
    const type = searchParams.get("type") || "";
    const startDate = searchParams.get("startDate") || "";
    const endDate = searchParams.get("endDate") || "";

    const query = {};

    if (projectId && mongoose.Types.ObjectId.isValid(projectId)) {
      query.project = projectId;
    }

    if (method && ALLOWED_METHODS.includes(method)) {
      query.paymentMethod = method;
    }

    if (type && ALLOWED_TYPES.includes(type)) {
      query.paymentType = type;
    }

    if (startDate || endDate) {
      query.paymentDate = {};
      if (startDate) {
        query.paymentDate.$gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        query.paymentDate.$lte = end;
      }
    }

    let payments = await Payment.find(query)
      .populate({
        path: "project",
        select: "title agreedAmount client status",
        populate: {
          path: "client",
          select: "fullName company email",
        },
      })
      .sort({ paymentDate: -1, createdAt: -1 });

    if (clientId && mongoose.Types.ObjectId.isValid(clientId)) {
      payments = payments.filter((p) => {
        const cId = p.project?.client?._id?.toString() || p.project?.client?.toString();
        return cId === clientId;
      });
    }

    if (search.trim()) {
      const term = search.trim().toLowerCase();
      payments = payments.filter((p) => {
        const refMatch = (p.referenceNumber || "").toLowerCase().includes(term);
        const notesMatch = (p.notes || "").toLowerCase().includes(term);
        const projectMatch = (p.project?.title || "").toLowerCase().includes(term);
        const clientMatch = (p.project?.client?.fullName || "").toLowerCase().includes(term);
        return refMatch || notesMatch || projectMatch || clientMatch;
      });
    }

    return jsonResponse(true, "Payments fetched successfully", payments);
  } catch (error) {
    console.error("GET /api/payments error:", error);
    return jsonResponse(false, error.message || "Failed to fetch payments", null, 500);
  }
}

/**
 * POST /api/payments
 * Record a payment with concurrency-safe balance validation (prevents overpayments)
 */
export async function POST(request) {
  try {
    await connectToDatabase();

    const body = await request.json();
    const {
      project,
      amount,
      paymentDate,
      paymentMethod,
      paymentType,
      referenceNumber,
      notes,
    } = body;

    if (!project || !mongoose.Types.ObjectId.isValid(project)) {
      return jsonResponse(false, "Valid project reference is required", null, 400);
    }

    const amountRupees = Number(amount);
    if (isNaN(amountRupees) || amountRupees <= 0) {
      return jsonResponse(false, "Payment amount must be greater than zero", null, 400);
    }

    const parsedDate = paymentDate ? new Date(paymentDate) : new Date();
    if (isNaN(parsedDate.getTime())) {
      return jsonResponse(false, "Please provide a valid payment date", null, 400);
    }

    const safeMethod = paymentMethod || "UPI";
    if (!ALLOWED_METHODS.includes(safeMethod)) {
      return jsonResponse(false, "Invalid payment method", null, 400);
    }

    const safeType = paymentType || "Partial";
    if (!ALLOWED_TYPES.includes(safeType)) {
      return jsonResponse(false, "Invalid payment type", null, 400);
    }

    const paymentAmountPaise = rupeesToPaise(amountRupees);
    if (paymentAmountPaise <= 0) {
      return jsonResponse(false, "Payment amount must be greater than zero", null, 400);
    }

    // Use atomic transaction / serialized lock to prevent concurrent overpayments
    const newPayment = await createPaymentSafely({
      projectId: project,
      amountPaise: paymentAmountPaise,
      paymentDate: parsedDate,
      paymentMethod: safeMethod,
      paymentType: safeType,
      referenceNumber: (referenceNumber || "").trim(),
      notes: (notes || "").trim(),
    });

    await newPayment.populate({
      path: "project",
      select: "title agreedAmount client status",
      populate: { path: "client", select: "fullName company email" },
    });

    await logActivity({
      project,
      title: "Payment Recorded",
      description: `Recorded ${safeType} payment of Rs. ${amountRupees.toLocaleString("en-IN")} via ${safeMethod}`,
      type: "PAYMENT_RECORDED",
    });

    return jsonResponse(true, "Payment recorded successfully", newPayment, 201);
  } catch (error) {
    console.error("POST /api/payments error:", error);
    const status = error.status || 500;
    return jsonResponse(false, error.message || "Failed to record payment", null, status);
  }
}
