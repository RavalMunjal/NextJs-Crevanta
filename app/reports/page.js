"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  Filter,
  FileSpreadsheet,
  FileText,
  Calendar,
  RotateCcw,
} from "lucide-react";
import Loading from "@/components/Loading";
import ErrorState from "@/components/ErrorState";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { formatINR, formatRsPlain } from "@/lib/calculations";
import { formatDate } from "@/lib/utils";
import {
  generateFinancialSummaryPDF,
  generateProjectSummaryPDF,
  generatePaymentsCSV,
} from "@/lib/exportReports";

export default function ReportsPage() {
  const [data, setData] = useState(null);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedClient, setSelectedClient] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");

  const fetchReport = useCallback(async () => {
    try {
      setLoading(true);
      setApiError("");
      const params = new URLSearchParams();
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);
      if (selectedClient) params.set("client", selectedClient);
      if (selectedStatus) params.set("status", selectedStatus);

      const res = await fetch(`/api/reports?${params.toString()}`);
      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || "Failed to load report analytics");
      }

      setData(result.data);
    } catch (err) {
      console.error("Fetch report error:", err);
      const message = err.message || "Could not connect to database";
      setApiError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate, selectedClient, selectedStatus]);

  useEffect(() => {
    async function loadClients() {
      try {
        const res = await fetch("/api/clients");
        const result = await res.json();
        if (result.success) setClients(result.data || []);
      } catch (err) {
        console.error("Error loading clients:", err);
      }
    }
    loadClients();
  }, []);

  useEffect(() => {
    fetchReport();
  }, [fetchReport]);

  function handleExportCSV() {
    const exported = generatePaymentsCSV(data?.rawPayments || []);
    if (!exported) {
      toast.error("No payments match the active filters to export");
    } else {
      toast.success("Payments CSV downloaded!");
    }
  }

  async function handleDownloadProjectPDF(projectId) {
    try {
      const res = await fetch(`/api/projects/${projectId}`);
      const result = await res.json();
      if (result.success && result.data?.project) {
        generateProjectSummaryPDF(
          result.data.project,
          result.data.tasks || [],
          result.data.deliverables || [],
          result.data.payments || []
        );
        toast.success("Project Summary PDF downloaded!");
      } else {
        toast.error("Could not load project summary");
      }
    } catch (err) {
      console.error("Project PDF error:", err);
      toast.error("Failed to generate project PDF");
    }
  }

  if (loading && !data) {
    return <Loading message="Generating CREVANTA financial analytics..." />;
  }

  if (apiError && !data) {
    return (
      <ErrorState
        title="Unable to Load Reports"
        message={apiError}
        onRetry={fetchReport}
      />
    );
  }

  const summary = data?.summary || {
    totalAgreedPaise: 0,
    totalPaidPaise: 0,
    outstandingPaise: 0,
    totalProjects: 0,
    activeProjects: 0,
    completedProjects: 0,
    totalClients: 0,
  };

  const charts = data?.charts || {
    monthlyRevenue: [],
    projectStatusDistribution: [],
  };

  const clientEarnings = data?.clientEarnings || [];
  const projectEarnings = data?.projectEarnings || [];
  const upcomingDeadlines = data?.upcomingDeadlines || [];
  const taskStats = data?.taskStats || { total: 0, completed: 0, inProgress: 0, toDo: 0 };

  const taskChartData = [
    { name: "Completed", value: taskStats.completed, color: "#7E9C87" },
    { name: "In Progress", value: taskStats.inProgress, color: "#302735" },
    { name: "To Do", value: taskStats.toDo, color: "#C6A073" },
  ].filter((t) => t.value > 0);

  const clientChartData = clientEarnings.slice(0, 6).map((c) => ({
    name: c.name.length > 12 ? c.name.substring(0, 10) + "..." : c.name,
    earnings: c.totalEarnedRupees,
  }));

  const hasFilters = Boolean(startDate || endDate || selectedClient || selectedStatus);

  return (
    <div className="space-y-6">
      {/* Header & Exports */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-ivory-border">
        <div>
          <h1 className="font-heading text-2xl sm:text-[30px] font-bold text-plum tracking-tight">
            Reports &amp; Analytics
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted mt-1">
            Analyze revenue, client contributions, task execution, and export PDF / CSV reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-ivory-border bg-white text-ink hover:bg-ivory-hover transition-colors"
          >
            <FileSpreadsheet className="w-4 h-4 text-plum" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={() =>
              generateFinancialSummaryPDF(data, {
                startDate,
                endDate,
                status: selectedStatus,
                clientName: selectedClient,
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-plum text-white hover:bg-plum-light transition-colors shadow-sm"
          >
            <FileText className="w-4 h-4 text-clay" />
            <span>Financial Summary PDF</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl border border-ivory-border card-shadow space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-ink uppercase tracking-wider">
            <Filter className="w-3.5 h-3.5 text-plum" />
            <span>Report Filters</span>
          </div>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setStartDate("");
                setEndDate("");
                setSelectedClient("");
                setSelectedStatus("");
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-clay-dark hover:underline"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Filters</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-ink-muted mb-1">
              Filter by Client
            </label>
            <select
              value={selectedClient}
              onChange={(e) => setSelectedClient(e.target.value)}
              aria-label="Filter report by client"
              className="w-full px-2.5 py-2 text-xs rounded-lg border border-ivory-border bg-ivory/40 text-ink focus:outline-none focus:ring-2 focus:ring-plum/20"
            >
              <option value="">All Clients</option>
              {clients.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.fullName}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-ink-muted mb-1">
              Project Status
            </label>
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              aria-label="Filter report by project status"
              className="w-full px-2.5 py-2 text-xs rounded-lg border border-ivory-border bg-ivory/40 text-ink focus:outline-none focus:ring-2 focus:ring-plum/20"
            >
              <option value="">All Statuses</option>
              <option value="Planning">Planning</option>
              <option value="In Progress">In Progress</option>
              <option value="On Hold">On Hold</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-ink-muted mb-1">
              Payments From
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              aria-label="Report start date"
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-ivory-border bg-ivory/40 text-ink focus:outline-none focus:ring-2 focus:ring-plum/20"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-ink-muted mb-1">
              Payments To
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              aria-label="Report end date"
              className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-ivory-border bg-ivory/40 text-ink focus:outline-none focus:ring-2 focus:ring-plum/20"
            />
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 bg-white rounded-xl border border-ivory-border card-shadow">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1">
            Total Contract Value
          </p>
          <p className="font-heading text-2xl font-bold text-ink">
            {formatINR(summary.totalAgreedPaise)}
          </p>
          <span className="text-[11px] text-ink-muted mt-1 block">
            {summary.totalProjects} matching project(s)
          </span>
        </div>

        <div className="p-5 bg-white rounded-xl border border-ivory-border card-shadow">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1">
            Total Revenue Collected
          </p>
          <p className="font-heading text-2xl font-bold text-sage">
            {formatINR(summary.totalPaidPaise)}
          </p>
          <span className="text-[11px] text-sage font-medium mt-1 block">
            {(data?.rawPayments || []).length} transaction(s) in range
          </span>
        </div>

        <div className="p-5 bg-white rounded-xl border border-ivory-border card-shadow">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1">
            Outstanding Payments
          </p>
          <p className="font-heading text-2xl font-bold text-crimson">
            {formatINR(summary.outstandingPaise)}
          </p>
          <span className="text-[11px] text-ink-muted mt-1 block">
            Pending contract receivables
          </span>
        </div>

        <div className="p-5 bg-white rounded-xl border border-ivory-border card-shadow">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1">
            Active vs Completed
          </p>
          <p className="font-heading text-2xl font-bold text-plum">
            {summary.activeProjects} / {summary.completedProjects}
          </p>
          <span className="text-[11px] text-ink-muted mt-1 block">
            Active projects / Completed projects
          </span>
        </div>
      </div>

      {/* Charts Row 1: Monthly Revenue & Client Revenue */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 bg-white rounded-xl border border-ivory-border card-shadow">
          <h3 className="font-heading text-base font-bold text-ink mb-1">
            Monthly Revenue
          </h3>
          <p className="text-xs text-ink-muted mb-4">
            Cleared payments by month (INR)
          </p>

          <div className="h-64 w-full">
            {charts.monthlyRevenue.every((m) => m.revenue === 0) ? (
              <div className="flex items-center justify-center h-full text-xs text-ink-muted border border-dashed border-ivory-border rounded-lg">
                No revenue data available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={charts.monthlyRevenue}
                  margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E9E2DC" vertical={false} />
                  <XAxis dataKey="month" stroke="#77717A" fontSize={11} tickLine={false} />
                  <YAxis
                    stroke="#77717A"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(val) => (val >= 1000 ? `₹${val / 1000}k` : `₹${val}`)}
                  />
                  <Tooltip
                    formatter={(val) => [formatRsPlain(val, false), "Revenue"]}
                    contentStyle={{
                      backgroundColor: "#302735",
                      borderRadius: "8px",
                      color: "#FAF6F0",
                      fontSize: "12px",
                      border: "1px solid #826C7B",
                    }}
                  />
                  <Bar dataKey="revenue" fill="#302735" radius={[4, 4, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="p-5 bg-white rounded-xl border border-ivory-border card-shadow">
          <h3 className="font-heading text-base font-bold text-ink mb-1">
            Client Revenue
          </h3>
          <p className="text-xs text-ink-muted mb-4">
            Collected earnings per client (INR)
          </p>

          <div className="h-64 w-full">
            {clientChartData.length === 0 ? (
              <div className="flex items-center justify-center h-full text-xs text-ink-muted border border-dashed border-ivory-border rounded-lg">
                No client payment data recorded yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={clientChartData}
                  margin={{ top: 10, right: 10, left: -10, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E9E2DC" vertical={false} />
                  <XAxis dataKey="name" stroke="#77717A" fontSize={11} tickLine={false} />
                  <YAxis
                    stroke="#77717A"
                    fontSize={11}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(val) => (val >= 1000 ? `₹${val / 1000}k` : `₹${val}`)}
                  />
                  <Tooltip
                    formatter={(val) => [formatRsPlain(val, false), "Earned"]}
                    contentStyle={{
                      backgroundColor: "#302735",
                      borderRadius: "8px",
                      color: "#FAF6F0",
                      fontSize: "12px",
                      border: "1px solid #826C7B",
                    }}
                  />
                  <Bar dataKey="earnings" fill="#CE755D" radius={[4, 4, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Charts Row 2: Project Status & Task Completion */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 bg-white rounded-xl border border-ivory-border card-shadow">
          <h3 className="font-heading text-base font-bold text-ink mb-1">
            Project Status Distribution
          </h3>
          <p className="text-xs text-ink-muted mb-4">
            Filtered portfolio breakdown
          </p>

          <div className="h-64 w-full">
            {charts.projectStatusDistribution.length === 0 ? (
              <div className="flex items-center justify-center h-full text-xs text-ink-muted border border-dashed border-ivory-border rounded-lg">
                No projects match the selected filters.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.projectStatusDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {charts.projectStatusDistribution.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val, name) => [`${val} project(s)`, name]}
                    contentStyle={{
                      backgroundColor: "#302735",
                      borderRadius: "8px",
                      color: "#FAF6F0",
                      fontSize: "12px",
                    }}
                  />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="p-5 bg-white rounded-xl border border-ivory-border card-shadow">
          <h3 className="font-heading text-base font-bold text-ink mb-1">
            Task Completion Statistics
          </h3>
          <p className="text-xs text-ink-muted mb-4">
            {taskStats.completed} of {taskStats.total} tasks completed
          </p>

          <div className="h-64 w-full">
            {taskChartData.length === 0 ? (
              <div className="flex items-center justify-center h-full text-xs text-ink-muted border border-dashed border-ivory-border rounded-lg">
                No tasks available to chart.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={taskChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {taskChartData.map((entry, index) => (
                      <Cell key={`task-cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(val, name) => [`${val} task(s)`, name]}
                    contentStyle={{
                      backgroundColor: "#302735",
                      borderRadius: "8px",
                      color: "#FAF6F0",
                      fontSize: "12px",
                    }}
                  />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Upcoming Deadlines Section */}
      <div className="bg-white rounded-xl border border-ivory-border card-shadow p-5">
        <div className="flex items-center gap-2 pb-3 mb-4 border-b border-ivory-border">
          <Calendar className="w-4 h-4 text-plum" />
          <h3 className="font-heading text-base font-bold text-ink">
            Upcoming Project Deadlines (Next 14 Days)
          </h3>
        </div>

        {upcomingDeadlines.length === 0 ? (
          <p className="text-xs text-ink-muted">
            No upcoming deadlines in the next 14 days for the selected filters.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {upcomingDeadlines.map((p) => (
              <Link
                key={p._id}
                href={`/projects/${p._id}`}
                className="p-3 rounded-lg border border-ivory-border bg-ivory/40 hover:bg-ivory-hover transition-colors flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-xs text-ink truncate">{p.title}</p>
                  <p className="text-[11px] text-ink-muted truncate">
                    {p.client?.fullName || "Client"}
                  </p>
                </div>
                <span className="text-xs font-mono font-bold text-plum whitespace-nowrap">
                  {formatDate(p.deadline)}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>

      {/* Project-Wise Financial Ledger Table */}
      <div className="bg-white rounded-xl border border-ivory-border card-shadow overflow-hidden">
        <div className="p-4 border-b border-ivory-border">
          <h3 className="font-heading text-base font-bold text-ink">
            Project-Wise Earnings &amp; Summary PDF
          </h3>
          <p className="text-xs text-ink-muted">
            Agreed fees, collected amounts, remaining balances, and downloadable Project Summary PDFs
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-ivory border-b border-ivory-border text-xs uppercase font-semibold text-ink-muted">
                <th className="py-3 px-4">Project Title</th>
                <th className="py-3 px-4">Client</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Agreed Fee</th>
                <th className="py-3 px-4">Collected</th>
                <th className="py-3 px-4">Outstanding Due</th>
                <th className="py-3 px-4">Progress</th>
                <th className="py-3 px-4 text-right">Summary PDF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-border">
              {projectEarnings.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-6 text-center text-xs text-ink-muted">
                    No project financial records match the active filters.
                  </td>
                </tr>
              ) : (
                projectEarnings.map((p) => (
                  <tr key={p.projectId} className="hover:bg-ivory-hover/60">
                    <td className="py-3.5 px-4 font-semibold text-ink">
                      <Link href={`/projects/${p.projectId}`} className="hover:text-plum">
                        {p.title}
                      </Link>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-ink-muted">{p.client}</td>
                    <td className="py-3.5 px-4 text-xs font-medium">
                      <span className="px-2 py-0.5 rounded-full bg-ivory border border-ivory-border">
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-ink">
                      {formatINR(p.agreedPaise)}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-sage">
                      {formatINR(p.collectedPaise)}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-crimson">
                      {formatINR(p.duePaise)}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-mono font-semibold text-ink">
                      {p.progress}%
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDownloadProjectPDF(p.projectId)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg bg-plum text-white hover:bg-plum-light transition-colors"
                      >
                        <FileText className="w-3 h-3 text-clay" />
                        <span>PDF</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
