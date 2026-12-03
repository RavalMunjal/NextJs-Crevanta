import connectToDatabase from "@/lib/mongodb";
import Client from "@/models/Client";
import Project from "@/models/Project";
import Task from "@/models/Task";
import Payment from "@/models/Payment";
import { jsonResponse } from "@/lib/utils";
import {
  buildMonthlyRevenueSeries,
  buildProjectStatusDistribution,
  buildClientEarningsList,
} from "@/lib/reports";
import mongoose from "mongoose";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/reports
 * Analytics endpoint with synchronized date range, client, and project status filters
 */
export async function GET(request) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get("startDate") || "";
    const endDate = searchParams.get("endDate") || "";
    const clientId = searchParams.get("client") || "";
    const status = searchParams.get("status") || "";

    // Build project query
    const projectQuery = {};
    if (clientId && mongoose.Types.ObjectId.isValid(clientId)) {
      projectQuery.client = clientId;
    }
    if (status) {
      projectQuery.status = status;
    }

    const [clients, projects] = await Promise.all([
      Client.find().sort({ fullName: 1 }),
      Project.find(projectQuery)
        .populate("client", "fullName company email")
        .sort({ createdAt: -1 }),
    ]);

    const filteredProjectIds = projects.map((p) => p._id);

    // Filter tasks to only the matching projects
    const tasks = await Task.find({
      project: { $in: filteredProjectIds },
    }).populate("project", "title");

    // Filter payments to matching projects AND selected date range
    const paymentQuery = {
      project: { $in: filteredProjectIds },
    };

    if (startDate || endDate) {
      paymentQuery.paymentDate = {};
      if (startDate) {
        paymentQuery.paymentDate.$gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        paymentQuery.paymentDate.$lte = end;
      }
    }

    const payments = await Payment.find(paymentQuery)
      .populate({
        path: "project",
        select: "title agreedAmount client status",
        populate: { path: "client", select: "fullName company email" },
      })
      .sort({ paymentDate: -1 });

    // For accurate per-project outstanding balance, also get all payments on filtered projects
    const allPaymentsForProjects =
      startDate || endDate
        ? await Payment.find({ project: { $in: filteredProjectIds } }).select("project amount")
        : payments;

    const totalAgreedPaise = projects.reduce(
      (sum, p) => sum + (Number(p.agreedAmount) || 0),
      0
    );
    const totalPaidInRangePaise = payments.reduce(
      (sum, p) => sum + (Number(p.amount) || 0),
      0
    );
    const totalPaidAllTimePaise = allPaymentsForProjects.reduce(
      (sum, p) => sum + (Number(p.amount) || 0),
      0
    );
    const outstandingPaise = Math.max(0, totalAgreedPaise - totalPaidAllTimePaise);

    const activeProjects = projects.filter(
      (p) => p.status === "In Progress" || p.status === "Planning"
    ).length;
    const completedProjects = projects.filter((p) => p.status === "Completed").length;

    const now = new Date();
    const upcomingDeadlines = projects
      .filter((p) => {
        if (p.status === "Completed" || p.status === "Cancelled" || !p.deadline) return false;
        const diffDays = (new Date(p.deadline) - now) / (1000 * 60 * 60 * 24);
        return diffDays >= -1 && diffDays <= 14;
      })
      .slice(0, 6);

    const taskStats = {
      total: tasks.length,
      completed: tasks.filter((t) => t.status === "Completed").length,
      inProgress: tasks.filter((t) => t.status === "In Progress").length,
      toDo: tasks.filter((t) => t.status === "To Do").length,
    };

    const relevantClients =
      clientId && mongoose.Types.ObjectId.isValid(clientId)
        ? clients.filter((c) => c._id.toString() === clientId)
        : clients;

    const clientEarnings = buildClientEarningsList(relevantClients, projects, payments);

    const projectEarnings = projects.map((proj) => {
      const projId = proj._id.toString();
      const projRangePayments = payments.filter(
        (p) => (p.project?._id?.toString() || p.project?.toString()) === projId
      );
      const projAllPayments = allPaymentsForProjects.filter(
        (p) => (p.project?._id?.toString() || p.project?.toString()) === projId
      );

      const collectedPaise = projRangePayments.reduce(
        (sum, p) => sum + (Number(p.amount) || 0),
        0
      );
      const allTimePaidPaise = projAllPayments.reduce(
        (sum, p) => sum + (Number(p.amount) || 0),
        0
      );
      const agreedPaise = Number(proj.agreedAmount) || 0;
      const duePaise = Math.max(0, agreedPaise - allTimePaidPaise);

      return {
        projectId: projId,
        title: proj.title,
        client: proj.client?.fullName || "Unassigned",
        status: proj.status,
        agreedPaise,
        collectedPaise,
        duePaise,
        progress: proj.progress || 0,
      };
    });

    const monthlyRevenue = buildMonthlyRevenueSeries(payments);
    const projectStatusDistribution = buildProjectStatusDistribution(projects);

    return jsonResponse(true, "Report metrics generated successfully", {
      summary: {
        totalAgreedPaise,
        totalPaidPaise: totalPaidInRangePaise,
        outstandingPaise,
        totalProjects: projects.length,
        activeProjects,
        completedProjects,
        totalClients: relevantClients.length,
      },
      taskStats,
      clientEarnings,
      projectEarnings,
      upcomingDeadlines,
      charts: {
        monthlyRevenue,
        projectStatusDistribution,
      },
      rawPayments: payments,
    });
  } catch (error) {
    console.error("GET /api/reports error:", error);
    return jsonResponse(false, error.message || "Failed to generate report", null, 500);
  }
}
