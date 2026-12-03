"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  Briefcase,
  Search,
  Plus,
  LayoutGrid,
  List,
  AlertCircle,
  Edit,
  Trash2,
} from "lucide-react";
import EmptyState from "@/components/EmptyState";
import Loading from "@/components/Loading";
import ErrorState from "@/components/ErrorState";
import ConfirmDialog from "@/components/ConfirmDialog";
import ProgressBar from "@/components/ProgressBar";
import {
  formatDate,
  isOverdue,
  getStatusBadgeClasses,
  getPriorityBadgeClasses,
} from "@/lib/utils";
import { formatINR } from "@/lib/calculations";

export default function ProjectsPage() {
  const [projects, setProjects] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");

  const [viewMode, setViewMode] = useState("grid");
  const [search, setSearch] = useState("");
  const [selectedClient, setSelectedClient] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [selectedPriority, setSelectedPriority] = useState("");
  const [sortBy, setSortBy] = useState("newest");

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const getProjects = useCallback(async () => {
    try {
      setLoading(true);
      setApiError("");
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (selectedClient) params.set("client", selectedClient);
      if (selectedStatus) params.set("status", selectedStatus);
      if (selectedPriority) params.set("priority", selectedPriority);
      if (sortBy) params.set("sort", sortBy);

      const res = await fetch(`/api/projects?${params.toString()}`);
      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || "Failed to load projects");
      }

      setProjects(result.data || []);
    } catch (err) {
      console.error("Fetch projects error:", err);
      const message = err.message || "Could not connect to database";
      setApiError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [search, selectedClient, selectedStatus, selectedPriority, sortBy]);

  useEffect(() => {
    async function loadClients() {
      try {
        const res = await fetch("/api/clients");
        const result = await res.json();
        if (result.success) setClients(result.data || []);
      } catch (err) {
        console.error("Error loading clients for filter:", err);
      }
    }
    loadClients();
  }, []);

  useEffect(() => {
    getProjects();
  }, [getProjects]);

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;

    try {
      setIsDeleting(true);
      const res = await fetch(`/api/projects/${deleteTarget._id}`, {
        method: "DELETE",
      });
      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || "Failed to delete project");
      }

      toast.success("Project deleted successfully");
      setProjects((prev) => prev.filter((p) => p._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (err) {
      console.error("Delete project error:", err);
      toast.error(err.message || "Could not delete project");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-ivory-border">
        <div>
          <h1 className="font-heading text-2xl sm:text-[30px] font-bold text-plum tracking-tight">
            Project Portfolio
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted mt-1">
            Track client contracts, deadlines, priorities, and automated milestone progress.
          </p>
        </div>

        <Link
          href="/projects/new"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-plum text-white hover:bg-plum-light transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4 text-clay" />
          <span>Create Project</span>
        </Link>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-ivory-border card-shadow space-y-3">
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search projects by title or scope..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-ivory-border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20 focus:border-plum"
            />
          </div>

          <div className="flex items-center gap-1 bg-ivory p-1 rounded-lg border border-ivory-border self-end lg:self-auto">
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              title="Card View"
              aria-label="Switch to card view"
              className={`p-1.5 rounded text-xs font-medium transition-colors ${
                viewMode === "grid"
                  ? "bg-plum text-white shadow-sm"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("list")}
              title="List View"
              aria-label="Switch to list view"
              className={`p-1.5 rounded text-xs font-medium transition-colors ${
                viewMode === "list"
                  ? "bg-plum text-white shadow-sm"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5 pt-2 border-t border-ivory-border">
          <select
            value={selectedClient}
            onChange={(e) => setSelectedClient(e.target.value)}
            aria-label="Filter by client"
            className="px-3 py-2 text-xs rounded-lg border border-ivory-border bg-ivory/40 text-ink focus:outline-none focus:ring-2 focus:ring-plum/20"
          >
            <option value="">All Clients</option>
            {clients.map((c) => (
              <option key={c._id} value={c._id}>
                {c.fullName}
              </option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            aria-label="Filter by status"
            className="px-3 py-2 text-xs rounded-lg border border-ivory-border bg-ivory/40 text-ink focus:outline-none focus:ring-2 focus:ring-plum/20"
          >
            <option value="">All Statuses</option>
            <option value="Planning">Planning</option>
            <option value="In Progress">In Progress</option>
            <option value="On Hold">On Hold</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          <select
            value={selectedPriority}
            onChange={(e) => setSelectedPriority(e.target.value)}
            aria-label="Filter by priority"
            className="px-3 py-2 text-xs rounded-lg border border-ivory-border bg-ivory/40 text-ink focus:outline-none focus:ring-2 focus:ring-plum/20"
          >
            <option value="">All Priorities</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort projects"
            className="px-3 py-2 text-xs rounded-lg border border-ivory-border bg-ivory/40 text-ink focus:outline-none focus:ring-2 focus:ring-plum/20"
          >
            <option value="newest">Sort: Newest First</option>
            <option value="deadline">Sort: Deadline</option>
            <option value="budget">Sort: Highest Budget</option>
            <option value="oldest">Sort: Oldest First</option>
          </select>
        </div>
      </div>

      {/* Main Content */}
      {loading ? (
        <Loading message="Loading projects..." />
      ) : apiError ? (
        <ErrorState
          title="Unable to Load Projects"
          message={apiError}
          onRetry={getProjects}
        />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No projects created yet."
          description={
            search || selectedClient || selectedStatus || selectedPriority
              ? "No projects match your active filters. Try resetting filters."
              : "Create your first project to organize tasks, deliverables, and track agreed payments."
          }
          actionText={
            search || selectedClient || selectedStatus || selectedPriority
              ? "Reset Filters"
              : "Create Project"
          }
          onAction={
            search || selectedClient || selectedStatus || selectedPriority
              ? () => {
                  setSearch("");
                  setSelectedClient("");
                  setSelectedStatus("");
                  setSelectedPriority("");
                }
              : null
          }
          actionHref={
            search || selectedClient || selectedStatus || selectedPriority
              ? null
              : "/projects/new"
          }
        />
      ) : viewMode === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {projects.map((proj) => {
            const overdue = isOverdue(proj.deadline, proj.status);

            return (
              <div
                key={proj._id}
                className={`bg-white rounded-xl border card-shadow card-hover p-5 flex flex-col justify-between ${
                  overdue
                    ? "border-crimson/60 ring-1 ring-crimson/20"
                    : "border-ivory-border"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <span className="text-xs font-semibold text-mauve truncate">
                      {proj.client?.fullName || "Unassigned"}
                    </span>
                    <span
                      className={`px-2 py-0.5 text-[11px] font-semibold rounded-full border flex-shrink-0 ${getStatusBadgeClasses(
                        proj.status
                      )}`}
                    >
                      {proj.status}
                    </span>
                  </div>

                  <Link
                    href={`/projects/${proj._id}`}
                    className="block font-heading text-base font-bold text-ink hover:text-plum line-clamp-1 mb-1.5"
                  >
                    {proj.title}
                  </Link>

                  <p className="text-xs text-ink-muted line-clamp-2 mb-4 leading-relaxed">
                    {proj.description || "No description provided."}
                  </p>

                  <div className="mb-4">
                    <ProgressBar progress={proj.progress || 0} size="sm" />
                  </div>
                </div>

                <div className="pt-3 border-t border-ivory-border">
                  <div className="flex items-center justify-between text-xs mb-3">
                    <div>
                      <span className="text-ink-muted block text-[10px] uppercase font-semibold">
                        Agreed Fee
                      </span>
                      <span className="font-heading font-bold text-ink">
                        {formatINR(proj.agreedAmount)}
                      </span>
                    </div>

                    <div className="text-right">
                      <span className="text-ink-muted block text-[10px] uppercase font-semibold">
                        Deadline
                      </span>
                      <span
                        className={`font-medium flex items-center gap-1 ${
                          overdue ? "text-crimson font-bold" : "text-ink"
                        }`}
                      >
                        {overdue && <AlertCircle className="w-3 h-3 text-crimson" />}
                        {formatDate(proj.deadline)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <span
                      className={`px-2 py-0.5 text-[10px] font-semibold rounded border ${getPriorityBadgeClasses(
                        proj.priority
                      )}`}
                    >
                      {proj.priority} Priority
                    </span>

                    <div className="flex items-center gap-1">
                      <Link
                        href={`/projects/${proj._id}`}
                        className="px-2.5 py-1 text-xs font-medium rounded-lg bg-plum text-white hover:bg-plum-light transition-colors"
                      >
                        Workspace
                      </Link>
                      <Link
                        href={`/projects/${proj._id}/edit`}
                        title="Edit Project"
                        className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-ivory-hover"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(proj)}
                        title="Delete Project"
                        className="p-1.5 rounded-lg text-crimson hover:bg-crimson-light"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-ivory-border card-shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-ivory border-b border-ivory-border text-xs uppercase font-semibold text-ink-muted">
                  <th className="py-3 px-4">Project</th>
                  <th className="py-3 px-4">Client</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Priority</th>
                  <th className="py-3 px-4">Agreed Amount</th>
                  <th className="py-3 px-4 min-w-[120px]">Progress</th>
                  <th className="py-3 px-4">Deadline</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ivory-border">
                {projects.map((proj) => {
                  const overdue = isOverdue(proj.deadline, proj.status);

                  return (
                    <tr
                      key={proj._id}
                      className={`hover:bg-ivory-hover/60 transition-colors ${
                        overdue ? "bg-crimson-light/20" : ""
                      }`}
                    >
                      <td className="py-3.5 px-4 font-semibold text-ink">
                        <Link href={`/projects/${proj._id}`} className="hover:text-plum">
                          {proj.title}
                        </Link>
                      </td>
                      <td className="py-3.5 px-4 text-ink-muted">
                        {proj.client?.fullName || "Unassigned"}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 text-xs font-medium rounded-full border ${getStatusBadgeClasses(
                            proj.status
                          )}`}
                        >
                          {proj.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 text-xs font-medium rounded-full border ${getPriorityBadgeClasses(
                            proj.priority
                          )}`}
                        >
                          {proj.priority}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-ink">
                        {formatINR(proj.agreedAmount)}
                      </td>
                      <td className="py-3.5 px-4">
                        <ProgressBar progress={proj.progress || 0} size="sm" />
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        <span
                          className={`flex items-center gap-1 ${
                            overdue ? "text-crimson font-bold" : "text-ink-muted"
                          }`}
                        >
                          {overdue && <AlertCircle className="w-3 h-3 text-crimson" />}
                          {formatDate(proj.deadline)}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Link
                            href={`/projects/${proj._id}`}
                            className="px-2.5 py-1 text-xs font-medium rounded-lg bg-plum text-white hover:bg-plum-light"
                          >
                            Workspace
                          </Link>
                          <Link
                            href={`/projects/${proj._id}/edit`}
                            className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-ivory-hover"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(proj)}
                            className="p-1.5 rounded-lg text-crimson hover:bg-crimson-light"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Project Contract?"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? Projects with linked tasks, deliverables, or payments cannot be deleted until those records are resolved.`}
        confirmText="Delete Project"
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
