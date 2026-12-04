"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { FileSpreadsheet, FileText, RotateCcw } from "lucide-react";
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
  const [reloadCount, setReloadCount] = useState(0);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedClient, setSelectedClient] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");

  useEffect(() => {
    async function loadClients() {
      try {
        const res = await fetch("/api/clients");
        const result = await res.json();
        if (result.success) setClients(result.data || []);
      } catch (err) {
        console.error("Failed to load clients:", err);
      }
    }
    loadClients();
  }, []);

  useEffect(() => {
    async function loadReports() {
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
        if (!res.ok || !result.success) throw new Error(result.message);
        setData(result.data);
      } catch (err) {
        const message = err.message || "Could not connect to database";
        setApiError(message);
        toast.error(message);
      } finally {
        setLoading(false);
      }
    }
    loadReports();
  }, [startDate, endDate, selectedClient, selectedStatus, reloadCount]);

  function handleExportCSV() {
    const ok = generatePaymentsCSV(data?.rawPayments || []);
    if (!ok) {
      toast.error("No payments match the active filters");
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
      }
    } catch {
      toast.error("Failed to generate project PDF");
    }
  }

  if (loading && !data) return <Loading message="Generating CREVANTA reports..." />;
  if (apiError && !data) {
    return <ErrorState title="Unable to Load Reports" message={apiError} onRetry={() => setReloadCount((c) => c + 1)} />;
  }

  const summary = data.summary;
  const charts = data.charts;
  const projectEarnings = data.projectEarnings || [];
  const taskStats = data.taskStats;

  const taskChartData = [
    { name: "Completed", value: taskStats.completed, color: "#7E9C87" },
    { name: "In Progress", value: taskStats.inProgress, color: "#302735" },
    { name: "To Do", value: taskStats.toDo, color: "#C6A073" },
  ].filter((t) => t.value > 0);

  const clientChartData = (data.clientEarnings || []).slice(0, 6).map((c) => ({
    name: c.name.length > 12 ? c.name.substring(0, 10) + "..." : c.name,
    earnings: c.totalEarnedRupees,
  }));

  const hasFilters = Boolean(startDate || endDate || selectedClient || selectedStatus);

  return (
    <div className="space-y-6">
      {/* Header & Export */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-ivory-border">
        <div>
          <h1 className="font-heading text-2xl sm:text-[30px] font-bold text-plum">Reports &amp; Analytics</h1>
          <p className="text-xs sm:text-sm text-ink-muted mt-1">
            Real-time charts and downloadable PDF / CSV reports from MongoDB.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleExportCSV} className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-ivory-border bg-white text-ink hover:bg-ivory-hover">
            <FileSpreadsheet className="w-4 h-4 text-plum" />
            <span>Export CSV</span>
          </button>
          <button type="button" onClick={() => generateFinancialSummaryPDF(data)} className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-plum text-white hover:bg-plum-light">
            <FileText className="w-4 h-4 text-clay" />
            <span>Financial Summary PDF</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl border border-ivory-border card-shadow space-y-3">
        <div className="flex items-center justify-between text-xs font-bold uppercase text-ink">
          <span>Filters</span>
          {hasFilters && (
            <button type="button" onClick={() => { setStartDate(""); setEndDate(""); setSelectedClient(""); setSelectedStatus(""); }} className="text-clay-dark hover:underline flex items-center gap-1">
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select value={selectedClient} onChange={(e) => setSelectedClient(e.target.value)} className="px-2.5 py-2 text-xs rounded-lg border border-ivory-border bg-ivory/40">
            <option value="">All Clients</option>
            {clients.map((c) => <option key={c._id} value={c._id}>{c.fullName}</option>)}
          </select>
          <select value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)} className="px-2.5 py-2 text-xs rounded-lg border border-ivory-border bg-ivory/40">
            <option value="">All Statuses</option>
            <option value="Planning">Planning</option>
            <option value="In Progress">In Progress</option>
            <option value="On Hold">On Hold</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="px-2.5 py-1.5 text-xs rounded-lg border border-ivory-border bg-ivory/40" />
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="px-2.5 py-1.5 text-xs rounded-lg border border-ivory-border bg-ivory/40" />
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 bg-white rounded-xl border border-ivory-border card-shadow">
          <p className="text-xs font-semibold uppercase text-ink-muted">Contract Value</p>
          <p className="font-heading text-2xl font-bold text-ink">{formatINR(summary.totalAgreedPaise)}</p>
        </div>
        <div className="p-4 bg-white rounded-xl border border-ivory-border card-shadow">
          <p className="text-xs font-semibold uppercase text-ink-muted">Total Collected</p>
          <p className="font-heading text-2xl font-bold text-sage">{formatINR(summary.totalPaidPaise)}</p>
        </div>
        <div className="p-4 bg-white rounded-xl border border-ivory-border card-shadow">
          <p className="text-xs font-semibold uppercase text-ink-muted">Outstanding</p>
          <p className="font-heading text-2xl font-bold text-crimson">{formatINR(summary.outstandingPaise)}</p>
        </div>
        <div className="p-4 bg-white rounded-xl border border-ivory-border card-shadow">
          <p className="text-xs font-semibold uppercase text-ink-muted">Active / Completed</p>
          <p className="font-heading text-2xl font-bold text-plum">{summary.activeProjects} / {summary.completedProjects}</p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 bg-white rounded-xl border border-ivory-border card-shadow">
          <h3 className="font-heading text-base font-bold text-ink mb-4">Monthly Revenue</h3>
          <div className="h-64">
            {charts.monthlyRevenue.every((m) => m.revenue === 0) ? (
              <div className="flex items-center justify-center h-full text-xs text-ink-muted border border-dashed border-ivory-border rounded-lg">
                No revenue data available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.monthlyRevenue}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E9E2DC" vertical={false} />
                  <XAxis dataKey="month" stroke="#77717A" fontSize={11} />
                  <YAxis stroke="#77717A" fontSize={11} />
                  <Tooltip formatter={(val) => [formatRsPlain(val, false), "Revenue"]} />
                  <Bar dataKey="revenue" fill="#302735" radius={[4, 4, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="p-5 bg-white rounded-xl border border-ivory-border card-shadow">
          <h3 className="font-heading text-base font-bold text-ink mb-4">Client Revenue</h3>
          <div className="h-64">
            {clientChartData.every((c) => c.earnings === 0) || clientChartData.length === 0 ? (
              <div className="flex items-center justify-center h-full text-xs text-ink-muted border border-dashed border-ivory-border rounded-lg">
                No revenue data available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={clientChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E9E2DC" vertical={false} />
                  <XAxis dataKey="name" stroke="#77717A" fontSize={11} />
                  <YAxis stroke="#77717A" fontSize={11} />
                  <Tooltip formatter={(val) => [formatRsPlain(val, false), "Earned"]} />
                  <Bar dataKey="earnings" fill="#CE755D" radius={[4, 4, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="p-5 bg-white rounded-xl border border-ivory-border card-shadow">
          <h3 className="font-heading text-base font-bold text-ink mb-4">Project Status</h3>
          <div className="h-64">
            {charts.projectStatusDistribution.length === 0 ? (
              <div className="flex items-center justify-center h-full text-xs text-ink-muted border border-dashed border-ivory-border rounded-lg">
                No projects created yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={charts.projectStatusDistribution} cx="50%" cy="50%" innerRadius={50} outerRadius={75} dataKey="value">
                    {charts.projectStatusDistribution.map((entry, idx) => <Cell key={idx} fill={entry.color} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="p-5 bg-white rounded-xl border border-ivory-border card-shadow">
          <h3 className="font-heading text-base font-bold text-ink mb-4">Task Completion ({taskStats.completed}/{taskStats.total})</h3>
          <div className="h-64">
            {taskChartData.length === 0 ? (
              <div className="flex items-center justify-center h-full text-xs text-ink-muted border border-dashed border-ivory-border rounded-lg">
                No tasks available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={taskChartData} cx="50%" cy="50%" innerRadius={50} outerRadius={75} dataKey="value">
                    {taskChartData.map((entry, idx) => <Cell key={idx} fill={entry.color} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Project Breakdown Table */}
      <div className="bg-white rounded-xl border border-ivory-border card-shadow overflow-hidden">
        <div className="p-4 border-b border-ivory-border">
          <h3 className="font-heading text-base font-bold text-ink">Project Financial Breakdown</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="bg-ivory border-b border-ivory-border text-xs uppercase font-semibold text-ink-muted">
                <th className="py-3 px-4">Project</th>
                <th className="py-3 px-4">Client</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Agreed</th>
                <th className="py-3 px-4">Collected</th>
                <th className="py-3 px-4">Due</th>
                <th className="py-3 px-4 text-right">PDF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-border">
              {projectEarnings.length === 0 ? (
                <tr><td colSpan={7} className="py-6 text-center text-xs text-ink-muted">No projects created yet.</td></tr>
              ) : (
                projectEarnings.map((p) => (
                  <tr key={p.projectId} className="hover:bg-ivory-hover/60">
                    <td className="py-3 px-4 font-semibold"><Link href={`/projects/${p.projectId}`} className="hover:text-plum">{p.title}</Link></td>
                    <td className="py-3 px-4 text-xs text-ink-muted">{p.client}</td>
                    <td className="py-3 px-4 text-xs">{p.status}</td>
                    <td className="py-3 px-4">{formatINR(p.agreedPaise)}</td>
                    <td className="py-3 px-4 font-bold text-sage">{formatINR(p.collectedPaise)}</td>
                    <td className="py-3 px-4 font-bold text-crimson">{formatINR(p.duePaise)}</td>
                    <td className="py-3 px-4 text-right">
                      <button type="button" onClick={() => handleDownloadProjectPDF(p.projectId)} className="px-2.5 py-1 text-xs rounded bg-plum text-white">PDF</button>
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
