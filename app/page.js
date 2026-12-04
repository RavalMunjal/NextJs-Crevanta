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
  const [reloadCount, setReloadCount] = useState(0);

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);

  // Load dashboard metrics from MongoDB
  useEffect(() => {
    async function loadDashboard() {
      try {
        setLoading(true);
        setApiError("");
        const res = await fetch("/api/dashboard");
        const result = await res.json();

        if (!res.ok || !result.success) {
          throw new Error(result.message || "Failed to load dashboard");
        }
        setData(result.data);
      } catch (err) {
        const message = err.message || "Could not connect to database";
        setApiError(message);
        toast.error(message);
      } finally {
        setLoading(false);
      }
    }

    loadDashboard();
  }, [reloadCount]);

  function refreshDashboard() {
    setReloadCount((prev) => prev + 1);
  }

  if (loading) return <Loading message="Loading CREVANTA command center..." />;

  if (apiError || !data) {
    return (
      <ErrorState
        title="Dashboard Data Unavailable"
        message={apiError || "Failed to load dashboard records."}
        onRetry={refreshDashboard}
      />
    );
  }

  const metrics = data.metrics;
  const taskOverview = data.taskOverview;
  const topClients = data.topClients || [];
  const charts = data.charts;
  const recentProjects = data.recentProjects || [];
  const recentPayments = data.recentPayments || [];
  const recentActivities = data.recentActivities || [];
  const upcomingDeadlines = data.upcomingDeadlines || [];

  return (
    <div className="space-y-8">
      {/* Top Banner & Quick Actions */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-ivory-border">
        <div>
          <h1 className="font-heading text-2xl sm:text-[32px] font-bold text-plum">
            CREVANTA Command Center
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted mt-1">
            Create. Manage. Grow. Live overview of your clients, projects, and finances.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/clients/new" className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-ivory-border bg-white text-ink hover:bg-ivory-hover">
            <UserPlus className="w-3.5 h-3.5 text-plum" />
            <span>Add Client</span>
          </Link>
          <Link href="/projects/new" className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-plum text-white hover:bg-plum-light">
            <FolderPlus className="w-3.5 h-3.5 text-clay" />
            <span>Create Project</span>
          </Link>
          <button type="button" onClick={() => setIsTaskModalOpen(true)} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-ivory-border bg-white text-ink hover:bg-ivory-hover">
            <CheckSquare className="w-3.5 h-3.5 text-sage" />
            <span>Add Task</span>
          </button>
          <button type="button" onClick={() => setIsPaymentModalOpen(true)} className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-clay text-white hover:bg-clay-dark">
            <CreditCard className="w-3.5 h-3.5" />
            <span>Record Payment</span>
          </button>
        </div>
      </div>

      {/* 8 Overview Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Earnings" value={formatINR(metrics.totalEarningsPaise)} subtitle="Cleared revenue" icon={IndianRupee} colorScheme="sage" href="/payments" />
        <StatCard title="Outstanding Payments" value={formatINR(metrics.outstandingPaise)} subtitle="Pending balance" icon={AlertCircle} colorScheme={metrics.outstandingPaise > 0 ? "crimson" : "plum"} href="/payments" />
        <StatCard title="Active Projects" value={metrics.activeProjects} subtitle={`${metrics.totalProjects} total projects`} icon={Briefcase} colorScheme="plum" href="/projects" />
        <StatCard title="Completed Projects" value={metrics.completedProjects} subtitle="Delivered contracts" icon={CheckCircle2} colorScheme="clay" href="/projects" />
        <StatCard title="Total Clients" value={metrics.totalClients} subtitle="Registered clients" icon={Users} colorScheme="mauve" href="/clients" />
        <StatCard title="Total Projects" value={metrics.totalProjects} subtitle="All contracts" icon={Briefcase} colorScheme="plum" href="/projects" />
        <StatCard title="Pending Tasks" value={metrics.pendingTasks} subtitle="To Do & In Progress" icon={Clock} colorScheme="gold" href="/tasks" />
        <StatCard title="Overdue Tasks" value={metrics.overdueTasks} subtitle="Past due date" icon={AlertCircle} colorScheme={metrics.overdueTasks > 0 ? "crimson" : "sage"} href="/tasks" />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-5 bg-white rounded-xl border border-ivory-border card-shadow">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-ivory-border">
            <h3 className="font-heading text-base font-bold text-ink">Monthly Revenue</h3>
            <Link href="/reports" className="text-xs font-semibold text-plum hover:text-clay">Full Reports →</Link>
          </div>
          <MonthlyRevenueChart data={charts.monthlyRevenue} />
        </div>

        <div className="p-5 bg-white rounded-xl border border-ivory-border card-shadow">
          <div className="mb-4 pb-2 border-b border-ivory-border">
            <h3 className="font-heading text-base font-bold text-ink">Project Status</h3>
          </div>
          <ProjectStatusChart data={charts.projectStatusDistribution} />
        </div>
      </div>

      {/* Task Progress Overview & Top Clients */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 bg-white rounded-xl border border-ivory-border card-shadow">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-ivory-border">
            <div className="flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-plum" />
              <h3 className="font-heading text-base font-bold text-ink">Task Progress Overview</h3>
            </div>
            <Link href="/tasks" className="text-xs font-semibold text-plum hover:text-clay">Open Kanban →</Link>
          </div>

          {taskOverview.total === 0 ? (
            <p className="p-6 text-center text-xs text-ink-muted">No tasks added yet.</p>
          ) : (
            <div className="space-y-4">
              <ProgressBar progress={taskOverview.completionRate} size="lg" />
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-lg bg-ivory border border-ivory-border text-center">
                  <span className="text-[11px] font-semibold uppercase text-ink-muted block">To Do</span>
                  <span className="font-heading text-xl font-bold text-ink">{taskOverview.toDo}</span>
                </div>
                <div className="p-3 rounded-lg bg-ivory border border-ivory-border text-center">
                  <span className="text-[11px] font-semibold uppercase text-ink-muted block">In Progress</span>
                  <span className="font-heading text-xl font-bold text-plum">{taskOverview.inProgress}</span>
                </div>
                <div className="p-3 rounded-lg bg-sage-light border border-sage-border text-center">
                  <span className="text-[11px] font-semibold uppercase text-sage block">Completed</span>
                  <span className="font-heading text-xl font-bold text-sage">{taskOverview.completed}</span>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="p-5 bg-white rounded-xl border border-ivory-border card-shadow">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-ivory-border">
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-clay" />
              <h3 className="font-heading text-base font-bold text-ink">Top Clients by Revenue</h3>
            </div>
            <Link href="/clients" className="text-xs font-semibold text-plum hover:text-clay">All Clients →</Link>
          </div>

          {topClients.length === 0 ? (
            <p className="p-6 text-center text-xs text-ink-muted">No clients added yet.</p>
          ) : (
            <div className="space-y-2.5">
              {topClients.map((client) => (
                <Link key={client.clientId} href={`/clients/${client.clientId}`} className="flex items-center justify-between p-3 rounded-lg border border-ivory-border bg-ivory/40 hover:bg-ivory-hover">
                  <div>
                    <p className="font-semibold text-sm text-ink">{client.name}</p>
                    <p className="text-xs text-ink-muted">{client.company}</p>
                  </div>
                  <span className="font-heading font-bold text-sm text-sage">{formatINR(client.totalEarnedPaise)}</span>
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
            <h3 className="font-heading text-base font-bold text-ink">Recent Projects</h3>
            <Link href="/projects" className="text-xs font-semibold text-plum hover:text-clay">View All →</Link>
          </div>

          {recentProjects.length === 0 ? (
            <p className="p-8 text-center text-xs text-ink-muted">No projects created yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="bg-ivory border-b border-ivory-border text-xs uppercase font-semibold text-ink-muted">
                    <th className="py-2.5 px-4">Project</th>
                    <th className="py-2.5 px-4">Client</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4">Progress</th>
                    <th className="py-2.5 px-4 text-right">Fee</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ivory-border">
                  {recentProjects.map((p) => (
                    <tr key={p._id} className="hover:bg-ivory-hover/60">
                      <td className="py-3 px-4 font-semibold text-ink">
                        <Link href={`/projects/${p._id}`} className="hover:text-plum">{p.title}</Link>
                      </td>
                      <td className="py-3 px-4 text-xs text-ink-muted">{p.client?.fullName || "Unassigned"}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 text-xs font-medium rounded-full border ${getStatusBadgeClasses(p.status)}`}>{p.status}</span>
                      </td>
                      <td className="py-3 px-4 min-w-[110px]">
                        <ProgressBar progress={p.progress || 0} size="sm" />
                      </td>
                      <td className="py-3 px-4 text-xs font-bold text-right">{formatINR(p.agreedAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-ivory-border card-shadow p-4">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-ivory-border">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-plum" />
              <h3 className="font-heading text-base font-bold text-ink">Upcoming Deadlines</h3>
            </div>
            <span className="text-[11px] text-ink-muted">Next 14 Days</span>
          </div>

          {upcomingDeadlines.length === 0 ? (
            <p className="p-8 text-center text-xs text-ink-muted">No upcoming deadlines.</p>
          ) : (
            <div className="space-y-3">
              {upcomingDeadlines.map((p) => (
                <div key={p._id} className="p-3 rounded-lg border border-ivory-border bg-ivory/40 flex items-center justify-between gap-2">
                  <div>
                    <Link href={`/projects/${p._id}`} className="font-bold text-xs text-ink hover:text-plum">{p.title}</Link>
                    <p className="text-[11px] text-ink-muted">{p.client?.fullName || "Client"}</p>
                  </div>
                  <span className={`text-xs font-bold ${isOverdue(p.deadline, p.status) ? "text-crimson" : "text-ink"}`}>
                    {formatDate(p.deadline)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Payments & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-ivory-border card-shadow overflow-hidden">
          <div className="p-4 border-b border-ivory-border flex items-center justify-between">
            <h3 className="font-heading text-base font-bold text-ink">Recent Payments</h3>
            <Link href="/payments" className="text-xs font-semibold text-plum hover:text-clay">View Ledger →</Link>
          </div>
          {recentPayments.length === 0 ? (
            <p className="p-8 text-center text-xs text-ink-muted">No payments recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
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
                      <td className="py-2.5 px-4 text-xs text-ink-muted">{formatDate(pmt.paymentDate)}</td>
                      <td className="py-2.5 px-4 text-xs font-medium text-ink">{pmt.project?.title || "N/A"}</td>
                      <td className="py-2.5 px-4 text-xs text-ink-muted">{pmt.paymentMethod}</td>
                      <td className="py-2.5 px-4 text-xs font-bold text-sage text-right">{formatINR(pmt.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-ivory-border card-shadow p-4">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-ivory-border">
            <h3 className="font-heading text-base font-bold text-ink">Recent Activity</h3>
            <Link href="/activities" className="text-xs font-semibold text-plum hover:text-clay">View All →</Link>
          </div>
          {recentActivities.length === 0 ? (
            <p className="p-8 text-center text-xs text-ink-muted">No activity available.</p>
          ) : (
            <div className="space-y-3 max-h-[280px] overflow-y-auto">
              {recentActivities.map((act) => (
                <div key={act._id} className="flex items-start gap-2.5 text-xs">
                  <Clock className="w-4 h-4 text-plum mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-bold text-ink">{act.title}</p>
                    <p className="text-ink-muted">{act.description}</p>
                    <span className="text-[10px] font-mono text-ink-muted">{formatDate(act.createdAt)}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <TaskForm isOpen={isTaskModalOpen} onClose={() => setIsTaskModalOpen(false)} onSuccess={refreshDashboard} />
      <PaymentForm isOpen={isPaymentModalOpen} onClose={() => setIsPaymentModalOpen(false)} onSuccess={refreshDashboard} />
    </div>
  );
}
