"use client";

import { useState, useEffect, useCallback } from "react";
import toast from "react-hot-toast";
import {
  FileCheck,
  Plus,
  Search,
  ExternalLink,
  CheckCircle2,
  RotateCcw,
  AlertCircle,
  Edit,
  Trash2,
  Send,
  History,
  X,
  Clock,
} from "lucide-react";
import Loading from "@/components/Loading";
import ErrorState from "@/components/ErrorState";
import EmptyState from "@/components/EmptyState";
import ConfirmDialog from "@/components/ConfirmDialog";
import DeliverableForm from "@/components/DeliverableForm";
import { formatDate, isOverdue, getStatusBadgeClasses, isValidHttpUrl } from "@/lib/utils";

export default function DeliverablesPage() {
  const [deliverables, setDeliverables] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");

  const [search, setSearch] = useState("");
  const [selectedProject, setSelectedProject] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDeliverable, setEditingDeliverable] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Revision modal
  const [revisionTarget, setRevisionTarget] = useState(null);
  const [revisionText, setRevisionText] = useState("");
  const [isSubmittingRevision, setIsSubmittingRevision] = useState(false);

  // Submit / Resubmit URL modal
  const [submitTarget, setSubmitTarget] = useState(null);
  const [submissionUrl, setSubmissionUrl] = useState("");
  const [isSubmittingLink, setIsSubmittingLink] = useState(false);

  // Update history viewer modal
  const [historyTarget, setHistoryTarget] = useState(null);

  const getDeliverables = useCallback(async () => {
    try {
      setLoading(true);
      setApiError("");
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (selectedProject) params.set("project", selectedProject);
      if (selectedStatus) params.set("status", selectedStatus);

      const res = await fetch(`/api/deliverables?${params.toString()}`);
      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || "Failed to load deliverables");
      }

      setDeliverables(result.data || []);
    } catch (err) {
      console.error("Fetch deliverables error:", err);
      const message = err.message || "Could not connect to database";
      setApiError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [search, selectedProject, selectedStatus]);

  useEffect(() => {
    async function loadProjects() {
      try {
        const res = await fetch("/api/projects");
        const result = await res.json();
        if (result.success) setProjects(result.data || []);
      } catch (err) {
        console.error("Error loading projects:", err);
      }
    }
    loadProjects();
  }, []);

  useEffect(() => {
    getDeliverables();
  }, [getDeliverables]);

  async function handleApprove(deliverableId) {
    try {
      const res = await fetch(`/api/deliverables/${deliverableId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "Approved" }),
      });
      const result = await res.json();

      if (result.success) {
        toast.success("Deliverable marked as Approved!");
        getDeliverables();
      } else {
        toast.error(result.message || "Could not approve deliverable");
      }
    } catch (err) {
      console.error("Approve error:", err);
      toast.error("Network error");
    }
  }

  async function handleSubmitLink(e) {
    e.preventDefault();
    if (!submitTarget || isSubmittingLink) return;

    if (!submissionUrl.trim() || !isValidHttpUrl(submissionUrl)) {
      toast.error("Please enter a valid URL starting with http:// or https://");
      return;
    }

    try {
      setIsSubmittingLink(true);
      const res = await fetch(`/api/deliverables/${submitTarget._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "Submitted",
          fileUrl: submissionUrl.trim(),
        }),
      });
      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || "Failed to submit link");
      }

      toast.success(
        submitTarget.status === "Revision Required"
          ? "Deliverable resubmitted for review!"
          : "Deliverable submitted for review!"
      );
      setSubmitTarget(null);
      setSubmissionUrl("");
      getDeliverables();
    } catch (err) {
      console.error("Submit link error:", err);
      toast.error(err.message || "Failed to submit");
    } finally {
      setIsSubmittingLink(false);
    }
  }

  async function handleRequestRevision(e) {
    e.preventDefault();
    if (!revisionTarget || isSubmittingRevision) return;

    if (!revisionText.trim()) {
      toast.error("Please enter revision notes");
      return;
    }

    try {
      setIsSubmittingRevision(true);
      const res = await fetch(`/api/deliverables/${revisionTarget._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "Revision Required",
          revisionNotes: revisionText.trim(),
        }),
      });
      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || "Failed to request revision");
      }

      toast.success("Revision requested and notes saved");
      setRevisionTarget(null);
      setRevisionText("");
      getDeliverables();
    } catch (err) {
      console.error("Revision error:", err);
      toast.error(err.message || "Failed to request revision");
    } finally {
      setIsSubmittingRevision(false);
    }
  }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;

    try {
      setIsDeleting(true);
      const res = await fetch(`/api/deliverables/${deleteTarget._id}`, {
        method: "DELETE",
      });
      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || "Failed to delete deliverable");
      }

      toast.success("Deliverable removed");
      setDeliverables((prev) => prev.filter((d) => d._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (err) {
      console.error("Delete error:", err);
      toast.error(err.message || "Could not delete deliverable");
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
            Deliverable Pipeline
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted mt-1">
            Submit project links, inspect client feedback, handle revisions, and track approval history.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingDeliverable(null);
            setIsModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-plum text-white hover:bg-plum-light transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4 text-clay" />
          <span>Add Deliverable</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-ivory-border card-shadow flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search deliverables..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-ivory-border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={selectedProject}
            onChange={(e) => setSelectedProject(e.target.value)}
            aria-label="Filter by project"
            className="px-3 py-2 text-xs rounded-lg border border-ivory-border bg-ivory/40 text-ink focus:outline-none focus:ring-2 focus:ring-plum/20"
          >
            <option value="">All Projects</option>
            {projects.map((p) => (
              <option key={p._id} value={p._id}>
                {p.title}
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
            <option value="Pending">Pending</option>
            <option value="Submitted">Submitted</option>
            <option value="Approved">Approved</option>
            <option value="Revision Required">Revision Required</option>
          </select>
        </div>
      </div>

      {/* Deliverables Table */}
      {loading ? (
        <Loading message="Loading deliverables..." />
      ) : apiError ? (
        <ErrorState
          title="Unable to Load Deliverables"
          message={apiError}
          onRetry={getDeliverables}
        />
      ) : deliverables.length === 0 ? (
        <EmptyState
          icon={FileCheck}
          title="No deliverables submitted"
          description="Create your first deliverable to manage review links, revision notes, and approvals."
          actionText="Create Deliverable"
          onAction={() => {
            setEditingDeliverable(null);
            setIsModalOpen(true);
          }}
        />
      ) : (
        <div className="bg-white rounded-xl border border-ivory-border card-shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-ivory border-b border-ivory-border text-xs uppercase font-semibold text-ink-muted">
                  <th className="py-3 px-4">Deliverable</th>
                  <th className="py-3 px-4">Project</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4">Submitted On</th>
                  <th className="py-3 px-4">Attachment</th>
                  <th className="py-3 px-4">Revision Notes</th>
                  <th className="py-3 px-4 text-right">Workflow Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ivory-border">
                {deliverables.map((del) => {
                  const overdue = isOverdue(del.dueDate, del.status);

                  return (
                    <tr
                      key={del._id}
                      className={`hover:bg-ivory-hover/60 transition-colors ${
                        overdue ? "bg-crimson-light/20" : ""
                      }`}
                    >
                      <td className="py-3.5 px-4 font-semibold text-ink">
                        <div>
                          <p>{del.title}</p>
                          {del.description && (
                            <p className="text-xs text-ink-muted font-normal line-clamp-1">
                              {del.description}
                            </p>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-ink">
                        <span className="font-medium block">
                          {del.project?.title || "Project"}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 text-xs font-medium rounded-full border whitespace-nowrap ${getStatusBadgeClasses(
                            del.status
                          )}`}
                        >
                          {del.status}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                        <span
                          className={`flex items-center gap-1 ${
                            overdue ? "text-crimson font-bold" : "text-ink-muted"
                          }`}
                        >
                          {overdue && <AlertCircle className="w-3.5 h-3.5 text-crimson" />}
                          {formatDate(del.dueDate)}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 text-xs text-ink-muted whitespace-nowrap">
                        {del.submissionDate ? formatDate(del.submissionDate) : "-"}
                      </td>

                      <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                        {del.fileUrl ? (
                          <a
                            href={del.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-plum hover:text-clay hover:underline"
                          >
                            <span>Open Link</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setSubmitTarget(del);
                              setSubmissionUrl("");
                            }}
                            className="text-xs text-clay-dark hover:underline font-semibold"
                          >
                            + Attach Link
                          </button>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-xs text-ink-muted max-w-[180px] truncate">
                        {del.revisionNotes ? (
                          <span className="text-crimson font-medium" title={del.revisionNotes}>
                            {del.revisionNotes}
                          </span>
                        ) : (
                          "-"
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setSubmitTarget(del);
                              setSubmissionUrl(del.fileUrl || "");
                            }}
                            title={
                              del.status === "Revision Required"
                                ? "Resubmit Deliverable"
                                : "Submit / Update Link"
                            }
                            className="p-1.5 rounded-lg text-plum hover:bg-plum/10"
                          >
                            <Send className="w-3.5 h-3.5" />
                          </button>

                          {del.status !== "Approved" && (
                            <button
                              type="button"
                              onClick={() => handleApprove(del._id)}
                              title="Approve Deliverable"
                              className="p-1.5 rounded-lg text-sage hover:bg-sage-light"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {del.status !== "Revision Required" && (
                            <button
                              type="button"
                              onClick={() => {
                                setRevisionTarget(del);
                                setRevisionText(del.revisionNotes || "");
                              }}
                              title="Request Revision"
                              className="p-1.5 rounded-lg text-gold hover:bg-gold-light"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => setHistoryTarget(del)}
                            title="View Update History"
                            className="p-1.5 rounded-lg text-ink-muted hover:text-plum hover:bg-ivory-hover"
                          >
                            <History className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setEditingDeliverable(del);
                              setIsModalOpen(true);
                            }}
                            title="Edit Deliverable"
                            className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-ivory-hover"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => setDeleteTarget(del)}
                            title="Delete Deliverable"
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

      {/* Deliverable Form Modal */}
      <DeliverableForm
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingDeliverable(null);
        }}
        onSuccess={getDeliverables}
        initialData={editingDeliverable}
      />

      {/* Submit / Resubmit Link Modal */}
      {submitTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="relative w-full max-w-md bg-white rounded-xl shadow-2xl border border-ivory-border p-6">
            <h3 className="font-heading text-lg font-bold text-plum mb-1">
              {submitTarget.status === "Revision Required"
                ? "Resubmit Deliverable"
                : "Submit Deliverable Link"}
            </h3>
            <p className="text-xs text-ink-muted mb-4">
              Attach external link for &quot;{submitTarget.title}&quot;.
            </p>

            <form onSubmit={handleSubmitLink} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1">
                  Attachment URL <span className="text-crimson">*</span>
                </label>
                <input
                  type="url"
                  required
                  placeholder="https://drive.google.com/..."
                  value={submissionUrl}
                  onChange={(e) => setSubmissionUrl(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-ivory-border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSubmitTarget(null)}
                  className="px-3.5 py-2 text-xs font-medium rounded-lg border border-ivory-border hover:bg-ivory-hover"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingLink}
                  className="px-4 py-2 text-xs font-medium rounded-lg bg-plum text-white hover:bg-plum-light flex items-center gap-1.5"
                >
                  {isSubmittingLink && (
                    <div className="w-3 h-3 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  )}
                  <span>
                    {submitTarget.status === "Revision Required"
                      ? "Resubmit for Review"
                      : "Submit for Review"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Request Revision Modal */}
      {revisionTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="relative w-full max-w-md bg-white rounded-xl shadow-2xl border border-ivory-border p-6">
            <h3 className="font-heading text-lg font-bold text-plum mb-1">
              Request Revision
            </h3>
            <p className="text-xs text-ink-muted mb-4">
              Specify requested changes for &quot;{revisionTarget.title}&quot;.
            </p>

            <form onSubmit={handleRequestRevision} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1">
                  Revision Notes &amp; Feedback <span className="text-crimson">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Describe required revisions, client comments, or corrections..."
                  value={revisionText}
                  onChange={(e) => setRevisionText(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm rounded-lg border border-ivory-border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRevisionTarget(null)}
                  className="px-3.5 py-2 text-xs font-medium rounded-lg border border-ivory-border hover:bg-ivory-hover"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingRevision}
                  className="px-4 py-2 text-xs font-medium rounded-lg bg-crimson text-white hover:opacity-90 flex items-center gap-1.5"
                >
                  {isSubmittingRevision && (
                    <div className="w-3 h-3 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  )}
                  <span>Request Revision</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Deliverable Update History Modal */}
      {historyTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="relative w-full max-w-lg bg-white rounded-xl shadow-2xl border border-ivory-border p-6 max-h-[85vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setHistoryTarget(null)}
              aria-label="Close history modal"
              className="absolute top-4 right-4 p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-ivory-hover"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-4 pb-3 border-b border-ivory-border">
              <div className="p-2 rounded-lg bg-plum/10 text-plum">
                <History className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-heading text-lg font-bold text-plum">
                  Deliverable Update History
                </h3>
                <p className="text-xs text-ink-muted">{historyTarget.title}</p>
              </div>
            </div>

            {!historyTarget.history || historyTarget.history.length === 0 ? (
              <p className="text-xs text-ink-muted py-6 text-center">
                No update history recorded yet for this deliverable.
              </p>
            ) : (
              <div className="space-y-3">
                {[...historyTarget.history].reverse().map((item, index) => (
                  <div
                    key={index}
                    className="p-3.5 rounded-lg border border-ivory-border bg-ivory/50 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <span
                        className={`inline-block px-2 py-0.5 text-[11px] font-semibold rounded-full border ${getStatusBadgeClasses(
                          item.status
                        )}`}
                      >
                        {item.status}
                      </span>
                      <p className="text-xs text-ink">{item.notes || "Status updated"}</p>
                    </div>
                    <span className="text-[11px] font-mono text-ink-muted flex items-center gap-1 whitespace-nowrap">
                      <Clock className="w-3 h-3" />
                      {formatDate(item.date)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Deliverable?"
        message={`Are you sure you want to remove deliverable "${deleteTarget?.title}"?`}
        confirmText="Delete"
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
