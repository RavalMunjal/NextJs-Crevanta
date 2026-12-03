"use client";

import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { Save, X, FileCheck, Briefcase, Link as LinkIcon } from "lucide-react";
import { formatDateForInput, isValidHttpUrl } from "@/lib/utils";

export default function DeliverableForm({
  isOpen,
  onClose,
  onSuccess,
  initialData = null,
  preselectedProjectId = "",
}) {
  const isEdit = Boolean(initialData);

  const [projects, setProjects] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(true);

  const [formData, setFormData] = useState({
    project: initialData?.project?._id || initialData?.project || preselectedProjectId || "",
    title: initialData?.title || "",
    description: initialData?.description || "",
    dueDate: initialData?.dueDate ? formatDateForInput(initialData.dueDate) : "",
    fileUrl: initialData?.fileUrl || "",
    status: initialData?.status || "Pending",
    revisionNotes: initialData?.revisionNotes || "",
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isOpen) {
      setFormData({
        project: initialData?.project?._id || initialData?.project || preselectedProjectId || "",
        title: initialData?.title || "",
        description: initialData?.description || "",
        dueDate: initialData?.dueDate ? formatDateForInput(initialData.dueDate) : "",
        fileUrl: initialData?.fileUrl || "",
        status: initialData?.status || "Pending",
        revisionNotes: initialData?.revisionNotes || "",
      });
      setErrors({});
    }
  }, [isOpen, initialData, preselectedProjectId]);

  useEffect(() => {
    async function loadProjects() {
      try {
        const res = await fetch("/api/projects");
        const result = await res.json();
        if (result.success) setProjects(result.data || []);
      } catch (err) {
        console.error("Failed to load projects for deliverable form:", err);
      } finally {
        setLoadingProjects(false);
      }
    }
    if (isOpen) {
      loadProjects();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  function handleChange(e) {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  }

  function validateForm() {
    const newErrors = {};
    if (!formData.title.trim()) {
      newErrors.title = "Deliverable title is required";
    }
    if (!formData.project) {
      newErrors.project = "Please select an associated project";
    }
    if (formData.fileUrl && !isValidHttpUrl(formData.fileUrl)) {
      newErrors.fileUrl = "URL must start with http:// or https://";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (loading) return;

    if (!validateForm()) {
      toast.error("Please fill in the deliverable fields correctly");
      return;
    }

    setLoading(true);

    try {
      const url = isEdit ? `/api/deliverables/${initialData._id}` : "/api/deliverables";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || "Failed to save deliverable");
      }

      toast.success(isEdit ? "Deliverable updated!" : "Deliverable added successfully!");
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      console.error("Deliverable submit error:", err);
      toast.error(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="relative w-full max-w-lg bg-white rounded-xl shadow-2xl border border-ivory-border p-6 overflow-y-auto max-h-[92vh]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close deliverable form"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-ivory-hover transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-ivory-border">
          <div className="p-2 rounded-lg bg-plum/10 text-plum">
            <FileCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-heading text-lg font-bold text-plum">
              {isEdit ? "Edit Deliverable" : "Add Deliverable"}
            </h3>
            <p className="text-xs text-ink-muted">
              Track project deliverables, external asset links, and client approvals.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Project */}
          <div>
            <label
              htmlFor="deliverable-project"
              className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1"
            >
              Project <span className="text-crimson">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
                <Briefcase className="w-4 h-4" />
              </div>
              <select
                id="deliverable-project"
                name="project"
                required
                value={formData.project}
                onChange={handleChange}
                disabled={loadingProjects || Boolean(preselectedProjectId && !isEdit)}
                className={`w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20 ${
                  errors.project ? "border-crimson" : "border-ivory-border"
                }`}
              >
                <option value="">-- Select Project --</option>
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
            {errors.project && <p className="text-xs text-crimson mt-1">{errors.project}</p>}
          </div>

          {/* Title */}
          <div>
            <label
              htmlFor="deliverable-title"
              className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1"
            >
              Deliverable Title <span className="text-crimson">*</span>
            </label>
            <input
              id="deliverable-title"
              type="text"
              name="title"
              required
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g. Final Production UI Assets & Source Code"
              className={`w-full px-3 py-2.5 text-sm rounded-lg border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20 ${
                errors.title ? "border-crimson" : "border-ivory-border"
              }`}
            />
            {errors.title && <p className="text-xs text-crimson mt-1">{errors.title}</p>}
          </div>

          {/* Due Date & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="deliverable-dueDate"
                className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1"
              >
                Due Date
              </label>
              <input
                id="deliverable-dueDate"
                type="date"
                name="dueDate"
                value={formData.dueDate}
                onChange={handleChange}
                className="w-full px-3 py-2.5 text-sm rounded-lg border border-ivory-border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20"
              />
            </div>

            <div>
              <label
                htmlFor="deliverable-status"
                className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1"
              >
                Status
              </label>
              <select
                id="deliverable-status"
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="w-full px-3 py-2.5 text-sm rounded-lg border border-ivory-border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20"
              >
                <option value="Pending">Pending</option>
                <option value="Submitted">Submitted</option>
                <option value="Approved">Approved</option>
                <option value="Revision Required">Revision Required</option>
              </select>
            </div>
          </div>

          {/* Attachment URL */}
          <div>
            <label
              htmlFor="deliverable-fileUrl"
              className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1"
            >
              Attachment Link (Google Drive, Figma, GitHub)
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
                <LinkIcon className="w-4 h-4" />
              </div>
              <input
                id="deliverable-fileUrl"
                type="url"
                name="fileUrl"
                value={formData.fileUrl}
                onChange={handleChange}
                placeholder="https://drive.google.com/..."
                className={`w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20 ${
                  errors.fileUrl ? "border-crimson" : "border-ivory-border"
                }`}
              />
            </div>
            {errors.fileUrl && <p className="text-xs text-crimson mt-1">{errors.fileUrl}</p>}
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="deliverable-description"
              className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1"
            >
              Description
            </label>
            <textarea
              id="deliverable-description"
              name="description"
              rows={2}
              value={formData.description}
              onChange={handleChange}
              placeholder="Scope, specifications, or format notes..."
              className="w-full px-3 py-2.5 text-sm rounded-lg border border-ivory-border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20"
            />
          </div>

          {/* Revision Notes */}
          {formData.status === "Revision Required" && (
            <div>
              <label
                htmlFor="deliverable-revisionNotes"
                className="block text-xs font-semibold uppercase tracking-wider text-crimson mb-1"
              >
                Revision Notes &amp; Feedback
              </label>
              <textarea
                id="deliverable-revisionNotes"
                name="revisionNotes"
                rows={2}
                value={formData.revisionNotes}
                onChange={handleChange}
                placeholder="Client feedback, requested modifications..."
                className="w-full px-3 py-2.5 text-sm rounded-lg border border-crimson/50 bg-crimson-light/30 focus:outline-none focus:ring-2 focus:ring-crimson/20"
              />
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-ivory-border">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-ivory-border text-ink hover:bg-ivory-hover transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-plum text-white hover:bg-plum-light transition-colors shadow-sm disabled:opacity-70"
            >
              {loading && (
                <div className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
              )}
              <Save className="w-4 h-4 text-clay" />
              <span>{isEdit ? "Update Deliverable" : "Save Deliverable"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
