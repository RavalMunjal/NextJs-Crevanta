"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  Users,
  Briefcase,
  CheckCircle2,
  Clock,
  IndianRupee,
  AlertCircle,
  ArrowUpRight,
  CreditCard,
  UserPlus,
  FolderPlus,
  Calendar,
  CheckSquare,
  Award,
} from "lucide-react";
import StatCard from "@/components/StatCard";
import Loading from "@/components/Loading";
import ErrorState from "@/components/ErrorState";
import ProgressBar from "@/components/ProgressBar";
import { MonthlyRevenueChart, ProjectStatusChart } from "@/components/DashboardCharts";
import TaskForm from "@/components/TaskForm";
import PaymentForm from "@/components/PaymentForm";
import { formatDate, isOverdue, getStatusBadgeClasses } from "@/lib/utils";
import { formatINR } from "@/lib/calculations";

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);

  async function fetchDashboardData() {
    try {
      setLoading(true);
      setApiError("");
      const res = await fetch("/api/dashboard");
      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || "Failed to load dashboard data");
      }

      setData(result.data);
    } catch (err) {
      console.error("Dashboard error:", err);
      const message = err.message || "Could not connect to database";
      setApiError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading) {
    return <Loading message="Loading CREVANTA command center..." />;
  }

  if (apiError || !data) {
    return (
      <ErrorState
        title="Dashboard Data Unavailable"
        message={apiError || "Failed to load dashboard records from MongoDB."}
        onRetry={fetchDashboardData}
      />
    );
  }

  const metrics = data?.metrics || {
    totalClients: 0,
    totalProjects: 0,
    activeProjects: 0,
    completedProjects: 0,
    totalEarningsPaise: 0,
    outstandingPaise: 0,
    pendingTasks: 0,
    overdueTasks: 0,
  };

  const taskOverview = data?.taskOverview || {
    total: 0,
    toDo: 0,
    inProgress: 0,
    completed: 0,
    completionRate: 0,
  };

  const topClients = data?.topClients || [];
  const charts = data?.charts || {
    monthlyRevenue: [],
    projectStatusDistribution: [],
  };

  const recentProjects = data?.recentProjects || [];
  const recentPayments = data?.recentPayments || [];
  const recentActivities = data?.recentActivities || [];
  const upcomingDeadlines = data?.upcomingDeadlines || [];

  return (
    <div className="space-y-8">
      {/* Welcome Banner & Quick Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-ivory-border">
        <div>
          <h1 className="font-heading text-2xl sm:text-[32px] font-bold text-plum tracking-tight leading-tight">
            CREVANTA Command Center
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted mt-1">
            Create. Manage. Grow. Real-time overview of clients, project milestones, and finances.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/clients/new"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-ivory-border bg-white text-ink hover:bg-ivory-hover transition-colors"
          >
            <UserPlus className="w-3.5 h-3.5 text-plum" />
            <span>Add Client</span>
          </Link>

          <Link
            href="/projects/new"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-plum text-white hover:bg-plum-light transition-colors shadow-sm"
          >
            <FolderPlus className="w-3.5 h-3.5 text-clay" />
            <span>Create Project</span>
          </Link>

          <button
            type="button"
            onClick={() => setIsTaskModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-ivory-border bg-white text-ink hover:bg-ivory-hover transition-colors"
          >
            <CheckSquare className="w-3.5 h-3.5 text-sage" />
            <span>Add Task</span>
          </button>

          <button
            type="button"
            onClick={() => setIsPaymentModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-clay text-white hover:bg-clay-dark transition-colors shadow-sm"
          >
            <CreditCard className="w-3.5 h-3.5 text-white" />
            <span>Record Payment</span>
          </button>
        </div>
      </div>

      {/* 8 Overview Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Earnings"
          value={formatINR(metrics.totalEarningsPaise)}
          subtitle="Cleared revenue"
          icon={IndianRupee}
          colorScheme="sage"
          href="/payments"
        />

        <StatCard
          title="Outstanding Payments"
          value={formatINR(metrics.outstandingPaise)}
          subtitle="Pending contract balance"
          icon={AlertCircle}
          colorScheme={metrics.outstandingPaise > 0 ? "crimson" : "plum"}
          href="/payments"
        />

        <StatCard
          title="Active Projects"
          value={metrics.activeProjects}
          subtitle={`${metrics.totalProjects} total projects`}
          icon={Briefcase}
          colorScheme="plum"
          href="/projects"
        />

        <StatCard
          title="Completed Projects"
          value={metrics.completedProjects}
          subtitle="Delivered contracts"
          icon={CheckCircle2}
          colorScheme="clay"
          href="/projects"
        />

        <StatCard
          title="Total Clients"
          value={metrics.totalClients}
          subtitle="Registered client accounts"
          icon={Users}
          colorScheme="mauve"
          href="/clients"
        />

        <StatCard
          title="Total Projects"
          value={metrics.totalProjects}
          subtitle="All tracked engagements"
          icon={Briefcase}
          colorScheme="plum"
          href="/projects"
        />

        <StatCard
          title="Pending Tasks"
          value={metrics.pendingTasks}
          subtitle="To Do &amp; In Progress"
          icon={Clock}
          colorScheme="gold"
          href="/tasks"
        />

        <StatCard
          title="Overdue Tasks"
          value={metrics.overdueTasks}
          subtitle="Past target due date"
          icon={AlertCircle}
          colorScheme={metrics.overdueTasks > 0 ? "crimson" : "sage"}
          href="/tasks"
        />
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-5 bg-white rounded-xl border border-ivory-border card-shadow">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-ivory-border">
            <div>
              <h3 className="font-heading text-base font-bold text-ink">
                Monthly Revenue
              </h3>
              <p className="text-xs text-ink-muted">
                Recorded payments by month (INR)
              </p>
            </div>
            <Link
              href="/reports"
              className="text-xs font-semibold text-plum hover:text-clay flex items-center gap-0.5"
            >
              Full Reports <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <MonthlyRevenueChart data={charts.monthlyRevenue} />
        </div>

        <div className="p-5 bg-white rounded-xl border border-ivory-border card-shadow">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-ivory-border">
            <div>
              <h3 className="font-heading text-base font-bold text-ink">
                Project Status Distribution
              </h3>
              <p className="text-xs text-ink-muted">Portfolio breakdown</p>
            </div>
          </div>
          <ProjectStatusChart data={charts.projectStatusDistribution} />
        </div>
      </div>

      {/* Task Progress Overview & Top Clients by Revenue */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Task Progress Overview */}
        <div className="p-5 bg-white rounded-xl border border-ivory-border card-shadow flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-ivory-border">
              <div className="flex items-center gap-2">
                <CheckSquare className="w-4 h-4 text-plum" />
                <h3 className="font-heading text-base font-bold text-ink">
                  Task Progress Overview
                </h3>
              </div>
              <Link href="/tasks" className="text-xs font-semibold text-plum hover:text-clay">
                Open Kanban →
              </Link>
            </div>

            {taskOverview.total === 0 ? (
              <div className="p-6 text-center text-xs text-ink-muted">
                No tasks added yet. Add tasks to track overall completion rate.
              </div>
            ) : (
              <div className="space-y-4">
                <ProgressBar progress={taskOverview.completionRate} size="lg" />

                <div className="grid grid-cols-3 gap-3 pt-2">
                  <div className="p-3 rounded-lg bg-ivory border border-ivory-border text-center">
                    <span className="text-[11px] font-semibold uppercase text-ink-muted block">
                      To Do
                    </span>
                    <span className="font-heading text-xl font-bold text-ink">
                      {taskOverview.toDo}
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-ivory border border-ivory-border text-center">
                    <span className="text-[11px] font-semibold uppercase text-ink-muted block">
                      In Progress
                    </span>
                    <span className="font-heading text-xl font-bold text-plum">
                      {taskOverview.inProgress}
                    </span>
                  </div>
                  <div className="p-3 rounded-lg bg-sage-light border border-sage-border text-center">
                    <span className="text-[11px] font-semibold uppercase text-sage block">
                      Completed
                    </span>
                    <span className="font-heading text-xl font-bold text-sage">
                      {taskOverview.completed}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Top Clients by Revenue */}
        <div className="p-5 bg-white rounded-xl border border-ivory-border card-shadow">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-ivory-border">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-clay" />
              <h3 className="font-heading text-base font-bold text-ink">
                Top Clients by Revenue
              </h3>
            </div>
            <Link href="/clients" className="text-xs font-semibold text-plum hover:text-clay">
              All Clients →
            </Link>
          </div>

          {topClients.length === 0 ? (
            <div className="p-6 text-center text-xs text-ink-muted">
              No clients added yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {topClients.map((client) => (
                <Link
                  key={client.clientId}
                  href={`/clients/${client.clientId}`}
                  className="flex items-center justify-between p-3 rounded-lg border border-ivory-border bg-ivory/40 hover:bg-ivory-hover transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-ink truncate">
                      {client.name}
                    </p>
                    <p className="text-xs text-ink-muted truncate">{client.company}</p>
                  </div>
                  <span className="font-heading font-bold text-sm text-sage whitespace-nowrap ml-3">
                    {formatINR(client.totalEarnedPaise)}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Projects & Upcoming Deadlines */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-ivory-border card-shadow overflow-hidden">
          <div className="p-4 border-b border-ivory-border flex items-center justify-between">
            <div>
              <h3 className="font-heading text-base font-bold text-ink">
                Recent Projects
              </h3>
              <p className="text-xs text-ink-muted">
                Latest freelance contracts
              </p>
            </div>
            <Link href="/projects" className="text-xs font-semibold text-plum hover:text-clay">
              View All →
            </Link>
          </div>

          {recentProjects.length === 0 ? (
            <div className="p-8 text-center text-xs text-ink-muted">
              No projects created yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-ivory border-b border-ivory-border text-xs uppercase font-semibold text-ink-muted">
                    <th className="py-2.5 px-4">Project</th>
                    <th className="py-2.5 px-4">Client</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 min-w-[120px]">Progress</th>
                    <th className="py-2.5 px-4 text-right">Fee</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ivory-border">
                  {recentProjects.map((p) => (
                    <tr key={p._id} className="hover:bg-ivory-hover/60">
                      <td className="py-3 px-4 font-semibold text-ink">
                        <Link href={`/projects/${p._id}`} className="hover:text-plum">
                          {p.title}
                        </Link>
                      </td>
                      <td className="py-3 px-4 text-xs text-ink-muted">
                        {p.client?.fullName || "Unassigned"}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 text-xs font-medium rounded-full border ${getStatusBadgeClasses(
                            p.status
                          )}`}
                        >
                          {p.status}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <ProgressBar progress={p.progress || 0} size="sm" />
                      </td>
                      <td className="py-3 px-4 text-xs font-bold text-ink text-right whitespace-nowrap">
                        {formatINR(p.agreedAmount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Upcoming Deadlines */}
        <div className="bg-white rounded-xl border border-ivory-border card-shadow p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-ivory-border">
              <div className="flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-plum" />
                <h3 className="font-heading text-base font-bold text-ink">
                  Upcoming Deadlines
                </h3>
              </div>
              <span className="text-[11px] font-semibold text-ink-muted">
                Next 14 Days
              </span>
            </div>

            {upcomingDeadlines.length === 0 ? (
              <div className="p-8 text-center text-xs text-ink-muted">
                No project deadlines due within the next 14 days.
              </div>
            ) : (
              <div className="space-y-3">
                {upcomingDeadlines.map((p) => {
                  const overdue = isOverdue(p.deadline, p.status);
                  return (
                    <div
                      key={p._id}
                      className="p-3 rounded-lg border border-ivory-border bg-ivory/40 flex items-start justify-between"
                    >
                      <div className="min-w-0">
                        <Link
                          href={`/projects/${p._id}`}
                          className="font-bold text-xs text-ink hover:text-plum line-clamp-1"
                        >
                          {p.title}
                        </Link>
                        <span className="text-[11px] text-ink-muted block mt-0.5 truncate">
                          {p.client?.fullName || "Client"}
                        </span>
                      </div>
                      <span
                        className={`text-xs font-bold whitespace-nowrap ml-2 ${
                          overdue ? "text-crimson" : "text-ink"
                        }`}
                      >
                        {formatDate(p.deadline)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-4 pt-3 border-t border-ivory-border text-center">
            <Link href="/projects" className="text-xs font-semibold text-plum hover:text-clay">
              Manage Project Schedules →
            </Link>
          </div>
        </div>
      </div>

      {/* Recent Payments & Activity Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-ivory-border card-shadow overflow-hidden">
          <div className="p-4 border-b border-ivory-border flex items-center justify-between">
            <div>
              <h3 className="font-heading text-base font-bold text-ink">
                Recent Payments
              </h3>
              <p className="text-xs text-ink-muted">Latest cleared transactions</p>
            </div>
            <Link href="/payments" className="text-xs font-semibold text-plum hover:text-clay">
              View Ledger →
            </Link>
          </div>

          {recentPayments.length === 0 ? (
            <div className="p-8 text-center text-xs text-ink-muted">
              No payments recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-ivory border-b border-ivory-border text-xs uppercase font-semibold text-ink-muted">
                    <th className="py-2.5 px-4">Date</th>
                    <th className="py-2.5 px-4">Project</th>
                    <th className="py-2.5 px-4">Method</th>
                    <th className="py-2.5 px-4 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ivory-border">
                  {recentPayments.map((pmt) => (
                    <tr key={pmt._id} className="hover:bg-ivory-hover/60">
                      <td className="py-2.5 px-4 text-xs text-ink-muted whitespace-nowrap">
                        {formatDate(pmt.paymentDate)}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-xs text-ink truncate max-w-[140px]">
                        {pmt.project?.title || "N/A"}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-ink-muted">
                        {pmt.paymentMethod}
                      </td>
                      <td className="py-2.5 px-4 font-bold text-xs text-sage text-right whitespace-nowrap">
                        {formatINR(pmt.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Recent Activity */}
        <div className="bg-white rounded-xl border border-ivory-border card-shadow p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-ivory-border">
              <div>
                <h3 className="font-heading text-base font-bold text-ink">
                  Recent Activity
                </h3>
                <p className="text-xs text-ink-muted">
                  Recent workspace actions
                </p>
              </div>
              <Link href="/activities" className="text-xs font-semibold text-plum hover:text-clay">
                View All →
              </Link>
            </div>

            {recentActivities.length === 0 ? (
              <div className="p-8 text-center text-xs text-ink-muted">
                No activity available.
              </div>
            ) : (
              <div className="space-y-3 max-h-[300px] overflow-y-auto pr-1">
                {recentActivities.map((act) => (
                  <div key={act._id} className="flex items-start gap-2.5 text-xs">
                    <div className="p-1.5 rounded-full bg-ivory text-plum mt-0.5 border border-ivory-border">
                      <Clock className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <p className="font-bold text-ink">{act.title}</p>
                      <p className="text-ink-muted leading-snug">{act.description}</p>
                      <span className="text-[10px] font-mono text-ink-muted/80">
                        {formatDate(act.createdAt)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Action Modals */}
      <TaskForm
        isOpen={isTaskModalOpen}
        onClose={() => setIsTaskModalOpen(false)}
        onSuccess={fetchDashboardData}
      />

      <PaymentForm
        isOpen={isPaymentModalOpen}
        onClose={() => setIsPaymentModalOpen(false)}
        onSuccess={fetchDashboardData}
      />
    </div>
  );
}
