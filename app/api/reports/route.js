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

// GET /api/reports - Generate filtered analytics and ledger data
export async function GET(request) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get("startDate") || "";
    const endDate = searchParams.get("endDate") || "";
    const clientId = searchParams.get("client") || "";
    const status = searchParams.get("status") || "";

    const projectQuery = {};
    if (clientId && mongoose.Types.ObjectId.isValid(clientId)) {
      projectQuery.client = clientId;
    }
    if (status) {
      projectQuery.status = status;
    }

    const clients = await Client.find().sort({ fullName: 1 });
    const projects = await Project.find(projectQuery)
      .populate("client", "fullName company email")
      .sort({ createdAt: -1 });

    const projectIds = projects.map((p) => p._id);

    // Only load tasks and payments belonging to the filtered projects
    const tasks = await Task.find({ project: { $in: projectIds } });

    const paymentQuery = { project: { $in: projectIds } };
    if (startDate || endDate) {
      paymentQuery.paymentDate = {};
      if (startDate) paymentQuery.paymentDate.$gte = new Date(startDate);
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

    const allProjectPayments =
      startDate || endDate
        ? await Payment.find({ project: { $in: projectIds } })
        : payments;

    // Calculate summary totals
    let totalAgreedPaise = 0;
    for (const p of projects) totalAgreedPaise += Number(p.agreedAmount) || 0;

    let totalPaidPaise = 0;
    for (const p of payments) totalPaidPaise += Number(p.amount) || 0;

    let totalPaidAllTime = 0;
    for (const p of allProjectPayments) totalPaidAllTime += Number(p.amount) || 0;

    const outstandingPaise = Math.max(0, totalAgreedPaise - totalPaidAllTime);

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
      const id = proj._id.toString();
      const rangePayments = payments.filter(
        (p) => String(p.project?._id || p.project) === id
      );
      const allProjPmts = allProjectPayments.filter(
        (p) => String(p.project?._id || p.project) === id
      );

      let collectedPaise = 0;
      for (const pmt of rangePayments) collectedPaise += Number(pmt.amount) || 0;

      let paidAllTime = 0;
      for (const pmt of allProjPmts) paidAllTime += Number(pmt.amount) || 0;

      const agreedPaise = Number(proj.agreedAmount) || 0;

      return {
        projectId: id,
        title: proj.title,
        client: proj.client?.fullName || "Unassigned",
        status: proj.status,
        agreedPaise,
        collectedPaise,
        duePaise: Math.max(0, agreedPaise - paidAllTime),
        progress: proj.progress || 0,
      };
    });

    return jsonResponse(true, "Report metrics generated successfully", {
      summary: {
        totalAgreedPaise,
        totalPaidPaise,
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
        monthlyRevenue: buildMonthlyRevenueSeries(payments),
        projectStatusDistribution: buildProjectStatusDistribution(projects),
      },
      rawPayments: payments,
    });
  } catch (error) {
    console.error("GET /api/reports error:", error);
    return jsonResponse(false, error.message || "Failed to generate report", null, 500);
  }
}
