import connectToDatabase from "@/lib/mongodb";
import Client from "@/models/Client";
import Project from "@/models/Project";
import Task from "@/models/Task";
import Payment from "@/models/Payment";
import Activity from "@/models/Activity";
import { jsonResponse } from "@/lib/utils";
import {
  buildMonthlyRevenueSeries,
  buildProjectStatusDistribution,
  buildClientEarningsList,
} from "@/lib/reports";
import { calculateProgress } from "@/lib/calculations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/dashboard
 * Aggregated dashboard statistics, charts data, task overview, top clients, and activity feed
 */
export async function GET() {
  try {
    await connectToDatabase();

    const now = new Date();

    const [clients, projects, tasks, payments, recentActivities] = await Promise.all([
      Client.find().sort({ createdAt: -1 }),
      Project.find().populate("client", "fullName company email").sort({ createdAt: -1 }),
      Task.find().populate("project", "title").sort({ dueDate: 1 }),
      Payment.find()
        .populate({
          path: "project",
          select: "title agreedAmount client",
          populate: { path: "client", select: "fullName" },
        })
        .sort({ paymentDate: -1 }),
      Activity.find().populate("project", "title").sort({ createdAt: -1 }).limit(8),
    ]);

    // Financial totals (avoiding double counting)
    const totalEarningsPaise = payments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const totalAgreedPaise = projects.reduce((sum, p) => sum + (Number(p.agreedAmount) || 0), 0);
    const outstandingPaise = Math.max(0, totalAgreedPaise - totalEarningsPaise);

    // Project counts
    const activeProjects = projects.filter(
      (p) => p.status === "In Progress" || p.status === "Planning"
    ).length;
    const completedProjects = projects.filter((p) => p.status === "Completed").length;

    // Task counts
    const pendingTasks = tasks.filter((t) => t.status !== "Completed").length;
    const overdueTasks = tasks.filter((t) => {
      if (t.status === "Completed" || !t.dueDate) return false;
      const due = new Date(t.dueDate);
      due.setHours(23, 59, 59, 999);
      return due < now;
    }).length;

    const taskOverview = {
      total: tasks.length,
      toDo: tasks.filter((t) => t.status === "To Do").length,
      inProgress: tasks.filter((t) => t.status === "In Progress").length,
      completed: tasks.filter((t) => t.status === "Completed").length,
      completionRate: calculateProgress(tasks),
    };

    // Upcoming deadlines within next 14 days
    const upcomingDeadlines = projects
      .filter((p) => {
        if (p.status === "Completed" || p.status === "Cancelled" || !p.deadline) return false;
        const d = new Date(p.deadline);
        const diffDays = (d - now) / (1000 * 60 * 60 * 24);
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
      charts: {
        monthlyRevenue,
        projectStatusDistribution,
      },
      recentProjects: projects.slice(0, 5),
      recentPayments: payments.slice(0, 5),
      recentActivities,
      upcomingDeadlines,
    });
  } catch (error) {
    console.error("GET /api/dashboard error:", error);
    return jsonResponse(false, error.message || "Failed to load dashboard statistics", null, 500);
  }
}
