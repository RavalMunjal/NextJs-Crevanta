import connectToDatabase from "@/lib/mongodb";
import Client from "@/models/Client";
import Project from "@/models/Project";
import Task from "@/models/Task";
import Payment from "@/models/Payment";
import Activity from "@/models/Activity";
import { jsonResponse, isOverdue } from "@/lib/utils";
import {
  buildMonthlyRevenueSeries,
  buildProjectStatusDistribution,
  buildClientEarningsList,
} from "@/lib/reports";
import { calculateProgress } from "@/lib/calculations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/dashboard - Fetch dashboard stats, charts, and recent records
export async function GET() {
  try {
    await connectToDatabase();

    const clients = await Client.find().sort({ createdAt: -1 });
    const projects = await Project.find()
      .populate("client", "fullName company email")
      .sort({ createdAt: -1 });
    const tasks = await Task.find().populate("project", "title").sort({ dueDate: 1 });
    const payments = await Payment.find()
      .populate({
        path: "project",
        select: "title agreedAmount client",
        populate: { path: "client", select: "fullName" },
      })
      .sort({ paymentDate: -1 });
    const recentActivities = await Activity.find()
      .populate("project", "title")
      .sort({ createdAt: -1 })
      .limit(8);

    // Sum total earnings and total agreed amount
    let totalEarningsPaise = 0;
    for (const pmt of payments) {
      totalEarningsPaise += Number(pmt.amount) || 0;
    }

    let totalAgreedPaise = 0;
    for (const proj of projects) {
      totalAgreedPaise += Number(proj.agreedAmount) || 0;
    }

    const outstandingPaise = Math.max(0, totalAgreedPaise - totalEarningsPaise);

    // Count project statuses
    const activeProjects = projects.filter(
      (p) => p.status === "In Progress" || p.status === "Planning"
    ).length;
    const completedProjects = projects.filter((p) => p.status === "Completed").length;

    // Count task statuses
    const pendingTasks = tasks.filter((t) => t.status !== "Completed").length;
    const overdueTasks = tasks.filter((t) => isOverdue(t.dueDate, t.status)).length;

    const taskOverview = {
      total: tasks.length,
      toDo: tasks.filter((t) => t.status === "To Do").length,
      inProgress: tasks.filter((t) => t.status === "In Progress").length,
      completed: tasks.filter((t) => t.status === "Completed").length,
      completionRate: calculateProgress(tasks),
    };

    // Find deadlines within next 14 days
    const now = new Date();
    const upcomingDeadlines = projects
      .filter((p) => {
        if (p.status === "Completed" || p.status === "Cancelled" || !p.deadline) return false;
        const diffDays = (new Date(p.deadline) - now) / (1000 * 60 * 60 * 24);
        return diffDays >= -1 && diffDays <= 14;
      })
      .slice(0, 5);

    const monthlyRevenue = buildMonthlyRevenueSeries(payments);
    const projectStatusDistribution = buildProjectStatusDistribution(projects);
    const topClients = buildClientEarningsList(clients, projects, payments).slice(0, 5);

    return jsonResponse(true, "Dashboard metrics loaded successfully", {
      metrics: {
        totalClients: clients.length,
        totalProjects: projects.length,
        activeProjects,
        completedProjects,
        totalEarningsPaise,
        outstandingPaise,
        pendingTasks,
        overdueTasks,
      },
      taskOverview,
      topClients,
      charts: { monthlyRevenue, projectStatusDistribution },
      recentProjects: projects.slice(0, 5),
      recentPayments: payments.slice(0, 5),
      recentActivities,
      upcomingDeadlines,
    });
  } catch (error) {
    console.error("GET /api/dashboard error:", error);
    return jsonResponse(false, error.message || "Failed to load dashboard", null, 500);
  }
}
