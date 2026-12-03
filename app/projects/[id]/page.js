"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  CheckSquare,
  FileCheck,
  CreditCard,
  Clock,
  AlertCircle,
  Plus,
  Edit,
  Trash2,
  ExternalLink,
  RotateCcw,
  CheckCircle2,
  Download,
  FileText,
} from "lucide-react";
import Loading from "@/components/Loading";
import EmptyState from "@/components/EmptyState";
import ConfirmDialog from "@/components/ConfirmDialog";
import ProgressBar from "@/components/ProgressBar";
import TaskForm from "@/components/TaskForm";
import DeliverableForm from "@/components/DeliverableForm";
import PaymentForm from "@/components/PaymentForm";
import {
  formatDate,
  isOverdue,
  getStatusBadgeClasses,
  getPriorityBadgeClasses,
} from "@/lib/utils";
import { formatINR } from "@/lib/calculations";
import { generateProjectSummaryPDF } from "@/lib/exportReports";
import { generatePaymentReceiptPDF } from "@/lib/pdfReceipt";

export default function ProjectDetailsPage() {
  const { id } = useParams();
  const router = useRouter();

  const [workspace, setWorkspace] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");

  // Modals for managing everything right inside the Project Workspace
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const [isDeliverableModalOpen, setIsDeliverableModalOpen] = useState(false);
  const [editingDeliverable, setEditingDeliverable] = useState(null);

  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState(null);

  const fetchWorkspace = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/projects/${id}`);
      const result = await res.json();

      if (result.success) {
        setWorkspace(result.data);
      } else {
        toast.error(result.message || "Failed to load project workspace");
      }
    } catch (err) {
      console.error("Workspace error:", err);
      toast.error("Network error while loading project workspace");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    if (id) {
      fetchWorkspace();
    }
  }, [id, fetchWorkspace]);

  async function handleDeleteConfirm() {
    try {
      setIsDeleting(true);
      const res = await fetch(`/api/projects/${id}`, { method: "DELETE" });
      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || "Cannot delete project");
      }

      toast.success("Project deleted successfully");
      router.push("/projects");
      router.refresh();
    } catch (err) {
      console.error("Delete error:", err);
      toast.error(err.message || "Failed to delete project");
    } finally {
      setIsDeleting(false);
      setShowDeleteConfirm(false);
    }
  }

  async function handleProjectUpdate(field, value) {
    try {
      const res = await fetch(`/api/projects/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ [field]: value }),
      });
      const result = await res.json();

      if (result.success) {
        toast.success(`Project ${field} updated to ${value}`);
        fetchWorkspace();
      } else {
        toast.error(result.message || `Failed to update ${field}`);
      }
    } catch (err) {
      console.error("Update error:", err);
      toast.error("Could not update project");
    }
  }

  async function handleTaskStatusChange(taskId, newStatus) {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const result = await res.json();

      if (result.success) {
        toast.success(`Task marked as ${newStatus}`);
        fetchWorkspace();
      } else {
        toast.error(result.message || "Could not update task");
      }
    } catch (err) {
      console.error("Task status error:", err);
      toast.error("Network error");
    }
  }

  async function handleDeleteTask(taskId) {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, { method: "DELETE" });
      const result = await res.json();
      if (result.success) {
        toast.success("Task removed");
        fetchWorkspace();
      } else {
        toast.error(result.message || "Could not delete task");
      }
    } catch (err) {
      console.error("Delete task error:", err);
      toast.error("Network error");
    }
  }

  async function handleDeliverableApprove(deliverableId) {
    try {
      const res = await fetch(`/api/deliverables/${deliverableId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "Approved" }),
      });
      const result = await res.json();
      if (result.success) {
        toast.success("Deliverable approved");
        fetchWorkspace();
      } else {
        toast.error(result.message || "Failed to approve deliverable");
      }
    } catch (err) {
      console.error("Approve deliverable error:", err);
      toast.error("Network error");
    }
  }

  async function handleDeletePayment(paymentId) {
    try {
      const res = await fetch(`/api/payments/${paymentId}`, { method: "DELETE" });
      const result = await res.json();
      if (result.success) {
        toast.success("Payment deleted and balance updated");
        fetchWorkspace();
      } else {
        toast.error(result.message || "Could not delete payment");
      }
    } catch (err) {
      console.error("Delete payment error:", err);
      toast.error("Network error");
    }
  }

  if (loading) {
    return <Loading message="Loading CREVANTA Project Workspace..." />;
  }

  if (!workspace?.project) {
    return (
      <EmptyState
        title="Project Workspace Not Found"
        description="The requested project does not exist or has been removed."
        actionText="Back to Projects"
        actionHref="/projects"
      />
    );
  }

  const {
    project,
    tasks = [],
    deliverables = [],
    payments = [],
    activities = [],
    financialSummary,
  } = workspace;
  const overdue = isOverdue(project.deadline, project.status);
  const completedTaskCount = tasks.filter((t) => t.status === "Completed").length;

  return (
    <div className="space-y-6">
      {/* Top Workspace Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-ivory-border">
        <div className="flex items-start gap-3">
          <Link
            href="/projects"
            className="p-2 rounded-lg text-ink-muted hover:text-ink hover:bg-ivory-hover transition-colors mt-0.5"
            aria-label="Back to projects"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>

          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <h1 className="font-heading text-2xl font-bold text-plum">
                {project.title}
              </h1>
              <span
                className={`px-2.5 py-0.5 text-xs font-semibold rounded-full border ${getStatusBadgeClasses(
                  project.status
                )}`}
              >
                {project.status}
              </span>
              <span
                className={`px-2 py-0.5 text-xs font-semibold rounded-full border ${getPriorityBadgeClasses(
                  project.priority
                )}`}
              >
                {project.priority} Priority
              </span>
            </div>

            <p className="text-xs text-ink-muted">
              Client:{" "}
              {project.client ? (
                <Link
                  href={`/clients/${project.client._id}`}
                  className="font-semibold text-plum hover:text-clay hover:underline"
                >
                  {project.client.fullName}
                  {project.client.company ? ` (${project.client.company})` : ""}
                </Link>
              ) : (
                "Unassigned"
              )}
            </p>
          </div>
        </div>

        {/* Workspace Quick Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={project.status}
            onChange={(e) => handleProjectUpdate("status", e.target.value)}
            aria-label="Update project status"
            className="px-3 py-2 text-xs font-semibold rounded-lg border border-ivory-border bg-white text-ink focus:outline-none focus:ring-2 focus:ring-plum/20"
          >
            <option value="Planning">Status: Planning</option>
            <option value="In Progress">Status: In Progress</option>
            <option value="On Hold">Status: On Hold</option>
            <option value="Completed">Status: Completed</option>
            <option value="Cancelled">Status: Cancelled</option>
          </select>

          <select
            value={project.priority}
            onChange={(e) => handleProjectUpdate("priority", e.target.value)}
            aria-label="Update project priority"
            className="px-3 py-2 text-xs font-semibold rounded-lg border border-ivory-border bg-white text-ink focus:outline-none focus:ring-2 focus:ring-plum/20"
          >
            <option value="Low">Priority: Low</option>
            <option value="Medium">Priority: Medium</option>
            <option value="High">Priority: High</option>
          </select>

          <button
            type="button"
            onClick={() => generateProjectSummaryPDF(project, tasks, deliverables, payments)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-clay text-white hover:bg-clay-dark transition-colors shadow-sm"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Summary PDF</span>
          </button>

          <Link
            href={`/projects/${project._id}/edit`}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-ivory-border bg-white text-ink hover:bg-ivory-hover transition-colors"
          >
            <Edit className="w-3.5 h-3.5" />
            <span>Edit</span>
          </Link>

          <button
            type="button"
            onClick={() => setShowDeleteConfirm(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg text-crimson hover:bg-crimson-light transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {/* Middle KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 bg-white rounded-xl border border-ivory-border card-shadow">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1">
            Agreed Contract Fee
          </p>
          <p className="font-heading text-2xl font-bold text-ink">
            {formatINR(project.agreedAmount)}
          </p>
          <span className="text-[11px] text-ink-muted mt-1 block">
            Budget estimate: {formatINR(project.budget || project.agreedAmount)}
          </span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-ivory-border card-shadow">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1">
            Total Received
          </p>
          <p className="font-heading text-2xl font-bold text-sage">
            {formatINR(financialSummary?.totalPaid || 0)}
          </p>
          <span className="text-[11px] font-medium text-sage mt-1 block">
            Status: {financialSummary?.status || "Unpaid"}
          </span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-ivory-border card-shadow">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1">
            Outstanding Due
          </p>
          <p className="font-heading text-2xl font-bold text-crimson">
            {formatINR(financialSummary?.outstanding || 0)}
          </p>
          <span className="text-[11px] text-ink-muted mt-1 block">
            Remaining balance
          </span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-ivory-border card-shadow">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1">
            Project Deadline
          </p>
          <p
            className={`font-heading text-xl font-bold flex items-center gap-1.5 ${
              overdue ? "text-crimson" : "text-ink"
            }`}
          >
            {overdue && <AlertCircle className="w-5 h-5 text-crimson" />}
            {formatDate(project.deadline)}
          </p>
          <span className="text-[11px] text-ink-muted mt-1 block">
            Started: {formatDate(project.startDate)}
          </span>
        </div>
      </div>

      {/* Progress Summary Bar */}
      <div className="p-5 bg-white rounded-xl border border-ivory-border card-shadow">
        <div className="flex items-center justify-between mb-2">
          <span className="font-heading text-sm font-bold text-ink">
            Task &amp; Milestone Completion
          </span>
          <span className="text-xs text-ink-muted font-medium">
            <span className="font-mono font-bold text-ink">
              {completedTaskCount}/{tasks.length}
            </span>{" "}
            tasks completed
          </span>
        </div>
        <ProgressBar progress={project.progress || 0} size="lg" />
      </div>

      {/* Workspace Tabs */}
      <div className="border-b border-ivory-border">
        <nav className="flex gap-4 sm:gap-6 overflow-x-auto text-sm font-medium">
          {[
            { key: "overview", label: "Overview" },
            { key: "tasks", label: "Tasks & Milestones", count: tasks.length },
            { key: "deliverables", label: "Deliverables", count: deliverables.length },
            { key: "payments", label: "Payments", count: payments.length },
            { key: "activity", label: "Activity History", count: activities.length },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`pb-3 border-b-2 transition-colors flex items-center gap-1.5 whitespace-nowrap ${
                activeTab === tab.key
                  ? "border-plum text-plum font-bold"
                  : "border-transparent text-ink-muted hover:text-ink"
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span className="px-1.5 py-0.5 rounded-full text-[11px] font-mono bg-ivory-hover text-ink">
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </nav>
      </div>

      {/* TAB: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="space-y-6">
          <div className="p-6 bg-white rounded-xl border border-ivory-border card-shadow">
            <h3 className="font-heading text-base font-bold text-plum mb-3">
              Project Scope &amp; Details
            </h3>
            <p className="text-sm text-ink leading-relaxed whitespace-pre-wrap">
              {project.description || "No detailed description provided for this project."}
            </p>
          </div>

          {project.client && (
            <div className="p-6 bg-white rounded-xl border border-ivory-border card-shadow">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-heading text-base font-bold text-plum">
                  Client Information
                </h3>
                <Link
                  href={`/clients/${project.client._id}`}
                  className="text-xs font-semibold text-plum hover:text-clay hover:underline"
                >
                  View Client Profile →
                </Link>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="text-xs font-semibold uppercase text-ink-muted block mb-1">
                    Client Name
                  </span>
                  <p className="font-semibold text-ink">{project.client.fullName}</p>
                </div>
                <div>
                  <span className="text-xs font-semibold uppercase text-ink-muted block mb-1">
                    Company
                  </span>
                  <p className="text-ink">{project.client.company || "Independent"}</p>
                </div>
                <div>
                  <span className="text-xs font-semibold uppercase text-ink-muted block mb-1">
                    Email
                  </span>
                  <p className="text-ink">{project.client.email}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: TASKS & MILESTONES */}
      {activeTab === "tasks" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-heading text-base font-bold text-ink">
              Tasks &amp; Milestones ({tasks.length})
            </h3>
            <button
              type="button"
              onClick={() => {
                setEditingTask(null);
                setIsTaskModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-plum text-white hover:bg-plum-light transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-clay" />
              <span>Add Task / Milestone</span>
            </button>
          </div>

          {tasks.length === 0 ? (
            <EmptyState
              icon={CheckSquare}
              title="No tasks or milestones added"
              description="Add tasks or milestones right here to automatically track project progress."
              actionText="Add Task"
              onAction={() => {
                setEditingTask(null);
                setIsTaskModalOpen(true);
              }}
            />
          ) : (
            <div className="bg-white rounded-xl border border-ivory-border card-shadow overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-ivory border-b border-ivory-border text-xs uppercase font-semibold text-ink-muted">
                      <th className="py-3 px-4">Title</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4">Priority</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Due Date</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ivory-border">
                    {tasks.map((task) => (
                      <tr key={task._id} className="hover:bg-ivory-hover/60">
                        <td className="py-3.5 px-4 font-semibold text-ink">
                          {task.title}
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          <span className="px-2 py-0.5 rounded bg-ivory border border-ivory-border">
                            {task.type}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          <span
                            className={`px-2 py-0.5 rounded border ${getPriorityBadgeClasses(
                              task.priority
                            )}`}
                          >
                            {task.priority}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          <select
                            value={task.status}
                            onChange={(e) =>
                              handleTaskStatusChange(task._id, e.target.value)
                            }
                            aria-label={`Change status for ${task.title}`}
                            className="px-2 py-1 text-xs rounded border border-ivory-border bg-ivory/40 text-ink font-medium"
                          >
                            <option value="To Do">To Do</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Completed">Completed</option>
                          </select>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-ink-muted">
                          {formatDate(task.dueDate)}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingTask(task);
                                setIsTaskModalOpen(true);
                              }}
                              title="Edit Task"
                              className="p-1.5 rounded text-ink-muted hover:text-ink hover:bg-ivory-hover"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteTask(task._id)}
                              title="Delete Task"
                              className="p-1.5 rounded text-crimson hover:bg-crimson-light"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: DELIVERABLES */}
      {activeTab === "deliverables" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-heading text-base font-bold text-ink">
              Project Deliverables ({deliverables.length})
            </h3>
            <button
              type="button"
              onClick={() => {
                setEditingDeliverable(null);
                setIsDeliverableModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-plum text-white hover:bg-plum-light transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-clay" />
              <span>Add Deliverable</span>
            </button>
          </div>

          {deliverables.length === 0 ? (
            <EmptyState
              icon={FileCheck}
              title="No deliverables created"
              description="Add deliverables for this project to track submissions, links, and client approvals."
              actionText="Add Deliverable"
              onAction={() => {
                setEditingDeliverable(null);
                setIsDeliverableModalOpen(true);
              }}
            />
          ) : (
            <div className="bg-white rounded-xl border border-ivory-border card-shadow overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-ivory border-b border-ivory-border text-xs uppercase font-semibold text-ink-muted">
                      <th className="py-3 px-4">Deliverable</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Due Date</th>
                      <th className="py-3 px-4">Attachment</th>
                      <th className="py-3 px-4">Revision Notes</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ivory-border">
                    {deliverables.map((del) => (
                      <tr key={del._id} className="hover:bg-ivory-hover/60">
                        <td className="py-3.5 px-4 font-semibold text-ink">
                          {del.title}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-medium">
                          <span
                            className={`px-2 py-0.5 rounded-full border ${getStatusBadgeClasses(
                              del.status
                            )}`}
                          >
                            {del.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-ink-muted">
                          {formatDate(del.dueDate)}
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          {del.fileUrl ? (
                            <a
                              href={del.fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-plum font-semibold hover:text-clay hover:underline"
                            >
                              <span>Open Link</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ) : (
                            <span className="text-ink-muted">None</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-xs text-ink-muted truncate max-w-xs">
                          {del.revisionNotes || "-"}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            {del.status !== "Approved" && (
                              <button
                                type="button"
                                onClick={() => handleDeliverableApprove(del._id)}
                                title="Approve Deliverable"
                                className="p-1.5 rounded text-sage hover:bg-sage-light"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setEditingDeliverable(del);
                                setIsDeliverableModalOpen(true);
                              }}
                              title="Edit / Update Deliverable"
                              className="p-1.5 rounded text-ink-muted hover:text-ink hover:bg-ivory-hover"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: PAYMENTS */}
      {activeTab === "payments" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-heading text-base font-bold text-ink">
              Payments &amp; Ledger ({payments.length})
            </h3>
            <button
              type="button"
              onClick={() => {
                setEditingPayment(null);
                setIsPaymentModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg bg-plum text-white hover:bg-plum-light transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-clay" />
              <span>Record Payment</span>
            </button>
          </div>

          {payments.length === 0 ? (
            <EmptyState
              icon={CreditCard}
              title="No payments recorded"
              description="Record advance, partial, or final payments received for this project."
              actionText="Record Payment"
              onAction={() => {
                setEditingPayment(null);
                setIsPaymentModalOpen(true);
              }}
            />
          ) : (
            <div className="bg-white rounded-xl border border-ivory-border card-shadow overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-ivory border-b border-ivory-border text-xs uppercase font-semibold text-ink-muted">
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Amount</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4">Method</th>
                      <th className="py-3 px-4">Reference No.</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ivory-border">
                    {payments.map((pmt) => (
                      <tr key={pmt._id} className="hover:bg-ivory-hover/60">
                        <td className="py-3.5 px-4 text-xs text-ink-muted">
                          {formatDate(pmt.paymentDate)}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-sage">
                          {formatINR(pmt.amount)}
                        </td>
                        <td className="py-3.5 px-4 text-xs">
                          <span className="px-2 py-0.5 rounded bg-ivory border border-ivory-border">
                            {pmt.paymentType}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-ink-muted">
                          {pmt.paymentMethod}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-mono text-ink-muted">
                          {pmt.referenceNumber || "-"}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => generatePaymentReceiptPDF(pmt)}
                              title="Download Payment Receipt PDF"
                              className="p-1.5 rounded text-plum hover:bg-plum/10"
                            >
                              <Download className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingPayment(pmt);
                                setIsPaymentModalOpen(true);
                              }}
                              title="Edit Payment"
                              className="p-1.5 rounded text-ink-muted hover:text-ink hover:bg-ivory-hover"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeletePayment(pmt._id)}
                              title="Delete Payment"
                              className="p-1.5 rounded text-crimson hover:bg-crimson-light"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: ACTIVITY HISTORY */}
      {activeTab === "activity" && (
        <div className="space-y-4">
          <h3 className="font-heading text-base font-bold text-ink">
            Project Activity History
          </h3>

          {activities.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-xl border border-ivory-border text-xs text-ink-muted">
              No activity logged yet for this project.
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-ivory-border card-shadow divide-y divide-ivory-border">
              {activities.map((act) => (
                <div key={act._id} className="p-4 flex items-start gap-3">
                  <div className="p-2 rounded-full bg-ivory text-plum mt-0.5 border border-ivory-border">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-heading text-sm font-bold text-ink">{act.title}</h4>
                    <p className="text-xs text-ink-muted mt-0.5">{act.description}</p>
                    <span className="text-[11px] font-mono text-ink-muted/80 mt-1 block">
                      {formatDate(act.createdAt)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Embedded Modals preselected to this project */}
      <TaskForm
        isOpen={isTaskModalOpen}
        onClose={() => {
          setIsTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSuccess={fetchWorkspace}
        initialData={editingTask}
        preselectedProjectId={project._id}
      />

      <DeliverableForm
        isOpen={isDeliverableModalOpen}
        onClose={() => {
          setIsDeliverableModalOpen(false);
          setEditingDeliverable(null);
        }}
        onSuccess={fetchWorkspace}
        initialData={editingDeliverable}
        preselectedProjectId={project._id}
      />

      <PaymentForm
        isOpen={isPaymentModalOpen}
        onClose={() => {
          setIsPaymentModalOpen(false);
          setEditingPayment(null);
        }}
        onSuccess={fetchWorkspace}
        initialData={editingPayment}
        preselectedProjectId={project._id}
      />

      <ConfirmDialog
        isOpen={showDeleteConfirm}
        title="Delete Project Contract?"
        message={`Are you sure you want to delete "${project.title}"? Deletion is blocked if tasks, deliverables, or payment records are linked.`}
        confirmText="Confirm Delete"
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </div>
  );
}
