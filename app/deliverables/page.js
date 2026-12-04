"use client";

import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import {
  FileCheck,
  Plus,
  Search,
  ExternalLink,
  CheckCircle2,
  RotateCcw,
  Edit,
  Trash2,
  Send,
  History,
  X,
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
  const [reloadCount, setReloadCount] = useState(0);

  const [search, setSearch] = useState("");
  const [selectedProject, setSelectedProject] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingDeliverable, setEditingDeliverable] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [submitTarget, setSubmitTarget] = useState(null);
  const [submissionUrl, setSubmissionUrl] = useState("");

  const [revisionTarget, setRevisionTarget] = useState(null);
  const [revisionText, setRevisionText] = useState("");

  const [historyTarget, setHistoryTarget] = useState(null);

  useEffect(() => {
    async function loadProjects() {
      try {
        const res = await fetch("/api/projects");
        const result = await res.json();
        if (result.success) setProjects(result.data || []);
      } catch (err) {
        console.error("Failed to load projects:", err);
      }
    }
    loadProjects();
  }, []);

  useEffect(() => {
    async function loadDeliverables() {
      try {
        setLoading(true);
        setApiError("");
        const params = new URLSearchParams();
        if (search.trim()) params.set("search", search.trim());
        if (selectedProject) params.set("project", selectedProject);
        if (selectedStatus) params.set("status", selectedStatus);

        const res = await fetch(`/api/deliverables?${params.toString()}`);
        const result = await res.json();
        if (!res.ok || !result.success) throw new Error(result.message);
        setDeliverables(result.data || []);
      } catch (err) {
        const message = err.message || "Could not connect to database";
        setApiError(message);
        toast.error(message);
      } finally {
        setLoading(false);
      }
    }
    loadDeliverables();
  }, [search, selectedProject, selectedStatus, reloadCount]);

  async function updateDeliverable(id, payload, successMessage) {
    try {
      const res = await fetch(`/api/deliverables/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await res.json();
      if (!res.ok || !result.success) throw new Error(result.message);

      toast.success(successMessage);
      setReloadCount((c) => c + 1);
      return true;
    } catch (err) {
      toast.error(err.message || "Update failed");
      return false;
    }
  }

  async function handleSubmitLink(e) {
    e.preventDefault();
    if (!submitTarget) return;
    if (!submissionUrl.trim() || !isValidHttpUrl(submissionUrl)) {
      toast.error("URL must start with http:// or https://");
      return;
    }

    const ok = await updateDeliverable(
      submitTarget._id,
      { status: "Submitted", fileUrl: submissionUrl.trim() },
      "Deliverable submitted!"
    );
    if (ok) {
      setSubmitTarget(null);
      setSubmissionUrl("");
    }
  }

  async function handleRequestRevision(e) {
    e.preventDefault();
    if (!revisionTarget || !revisionText.trim()) {
      toast.error("Please enter revision notes");
      return;
    }

    const ok = await updateDeliverable(
      revisionTarget._id,
      { status: "Revision Required", revisionNotes: revisionText.trim() },
      "Revision requested"
    );
    if (ok) {
      setRevisionTarget(null);
      setRevisionText("");
    }
  }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    try {
      setIsDeleting(true);
      const res = await fetch(`/api/deliverables/${deleteTarget._id}`, { method: "DELETE" });
      const result = await res.json();
      if (!res.ok || !result.success) throw new Error(result.message);

      toast.success("Deliverable deleted");
      setDeleteTarget(null);
      setReloadCount((c) => c + 1);
    } catch (err) {
      toast.error(err.message || "Could not delete deliverable");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-ivory-border">
        <div>
          <h1 className="font-heading text-2xl sm:text-[30px] font-bold text-plum">Deliverable Pipeline</h1>
          <p className="text-xs sm:text-sm text-ink-muted mt-1">
            Submit review links, approve deliverables, request revisions, and inspect update history.
          </p>
        </div>

        <button type="button" onClick={() => { setEditingDeliverable(null); setIsModalOpen(true); }} className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-plum text-white hover:bg-plum-light">
          <Plus className="w-4 h-4 text-clay" />
          <span>Add Deliverable</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl border border-ivory-border card-shadow flex flex-col md:flex-row gap-3 justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input type="text" placeholder="Search deliverables..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-ivory-border bg-ivory/40" />
        </div>

        <div className="flex flex-wrap gap-2.5">
          <select value={selectedProject} onChange={(e) => setSelectedProject(e.target.value)} className="px-3 py-2 text-xs rounded-lg border border-ivory-border bg-ivory/40">
            <option value="">All Projects</option>
            {projects.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}
          </select>

          <select value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)} className="px-3 py-2 text-xs rounded-lg border border-ivory-border bg-ivory/40">
            <option value="">All Statuses</option>
            <option value="Pending">Pending</option>
            <option value="Submitted">Submitted</option>
            <option value="Approved">Approved</option>
            <option value="Revision Required">Revision Required</option>
          </select>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <Loading message="Loading deliverables..." />
      ) : apiError ? (
        <ErrorState title="Unable to Load Deliverables" message={apiError} onRetry={() => setReloadCount((c) => c + 1)} />
      ) : deliverables.length === 0 ? (
        <EmptyState
          icon={FileCheck}
          title="No deliverables submitted"
          description="Add deliverables manually to track submission links and approvals."
          actionText="Create Deliverable"
          onAction={() => { setEditingDeliverable(null); setIsModalOpen(true); }}
        />
      ) : (
        <div className="bg-white rounded-xl border border-ivory-border card-shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-ivory border-b border-ivory-border text-xs uppercase font-semibold text-ink-muted">
                  <th className="py-3 px-4">Deliverable</th>
                  <th className="py-3 px-4">Project</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4">Submitted</th>
                  <th className="py-3 px-4">Link</th>
                  <th className="py-3 px-4">Revision Notes</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ivory-border">
                {deliverables.map((del) => {
                  const overdue = isOverdue(del.dueDate, del.status);
                  return (
                    <tr key={del._id} className="hover:bg-ivory-hover/60">
                      <td className="py-3.5 px-4 font-semibold text-ink">{del.title}</td>
                      <td className="py-3.5 px-4 text-ink-muted">{del.project?.title || "Project"}</td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2 py-0.5 text-xs rounded-full border whitespace-nowrap ${getStatusBadgeClasses(del.status)}`}>
                          {del.status}
                        </span>
                      </td>
                      <td className={`py-3.5 px-4 text-xs ${overdue ? "text-crimson font-bold" : "text-ink-muted"}`}>
                        {formatDate(del.dueDate)}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-ink-muted">
                        {del.submissionDate ? formatDate(del.submissionDate) : "-"}
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        {del.fileUrl ? (
                          <a href={del.fileUrl} target="_blank" rel="noopener noreferrer" className="text-plum font-semibold hover:underline inline-flex items-center gap-1">
                            <span>Open</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          <span className="text-ink-muted">-</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-crimson max-w-[160px] truncate">{del.revisionNotes || "-"}</td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button type="button" onClick={() => { setSubmitTarget(del); setSubmissionUrl(del.fileUrl || ""); }} title="Submit / Resubmit Link" className="p-1.5 rounded text-plum hover:bg-plum/10">
                            <Send className="w-3.5 h-3.5" />
                          </button>
                          {del.status !== "Approved" && (
                            <button type="button" onClick={() => updateDeliverable(del._id, { status: "Approved" }, "Deliverable approved!")} title="Approve" className="p-1.5 rounded text-sage hover:bg-sage-light">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {del.status !== "Revision Required" && (
                            <button type="button" onClick={() => { setRevisionTarget(del); setRevisionText(del.revisionNotes || ""); }} title="Request Revision" className="p-1.5 rounded text-gold hover:bg-gold-light">
                              <RotateCcw className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button type="button" onClick={() => setHistoryTarget(del)} title="View History" className="p-1.5 rounded text-ink-muted hover:bg-ivory-hover">
                            <History className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => { setEditingDeliverable(del); setIsModalOpen(true); }} title="Edit" className="p-1.5 rounded text-ink-muted hover:bg-ivory-hover">
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => setDeleteTarget(del)} title="Delete" className="p-1.5 rounded text-crimson hover:bg-crimson-light">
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

      <DeliverableForm isOpen={isModalOpen} onClose={() => { setIsModalOpen(false); setEditingDeliverable(null); }} onSuccess={() => setReloadCount((c) => c + 1)} initialData={editingDeliverable} />

      {/* Submit Link Modal */}
      {submitTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="w-full max-w-md bg-white rounded-xl border border-ivory-border p-6">
            <h3 className="font-heading text-lg font-bold text-plum mb-2">Submit Deliverable Link</h3>
            <form onSubmit={handleSubmitLink} className="space-y-4">
              <input type="url" required placeholder="https://drive.google.com/..." value={submissionUrl} onChange={(e) => setSubmissionUrl(e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-ivory-border" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setSubmitTarget(null)} className="px-3.5 py-2 text-xs rounded-lg border border-ivory-border">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs font-medium rounded-lg bg-plum text-white">Submit</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Request Revision Modal */}
      {revisionTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="w-full max-w-md bg-white rounded-xl border border-ivory-border p-6">
            <h3 className="font-heading text-lg font-bold text-plum mb-2">Request Revision</h3>
            <form onSubmit={handleRequestRevision} className="space-y-4">
              <textarea rows={3} required placeholder="Enter revision notes..." value={revisionText} onChange={(e) => setRevisionText(e.target.value)} className="w-full px-3 py-2 text-sm rounded-lg border border-ivory-border" />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setRevisionTarget(null)} className="px-3.5 py-2 text-xs rounded-lg border border-ivory-border">Cancel</button>
                <button type="submit" className="px-4 py-2 text-xs font-medium rounded-lg bg-crimson text-white">Save Revision</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Update History Modal */}
      {historyTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
          <div className="relative w-full max-w-md bg-white rounded-xl border border-ivory-border p-6 max-h-[80vh] overflow-y-auto">
            <button type="button" onClick={() => setHistoryTarget(null)} className="absolute top-4 right-4 p-1 text-ink-muted"><X className="w-5 h-5" /></button>
            <h3 className="font-heading text-lg font-bold text-plum mb-4">Update History</h3>
            <div className="space-y-2.5">
              {(historyTarget.history || []).map((item, idx) => (
                <div key={idx} className="p-3 rounded-lg bg-ivory border border-ivory-border text-xs flex justify-between gap-2">
                  <div>
                    <span className={`inline-block px-2 py-0.5 rounded-full border mb-1 ${getStatusBadgeClasses(item.status)}`}>{item.status}</span>
                    <p className="text-ink">{item.notes}</p>
                  </div>
                  <span className="font-mono text-ink-muted whitespace-nowrap">{formatDate(item.date)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog isOpen={Boolean(deleteTarget)} title="Delete Deliverable?" message={`Delete "${deleteTarget?.title}"?`} confirmText="Delete" isLoading={isDeleting} onConfirm={handleDeleteConfirm} onCancel={() => setDeleteTarget(null)} />
    </div>
  );
}
