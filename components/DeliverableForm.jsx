"use client";

import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { Save, X } from "lucide-react";
import { formatDateForInput, isValidHttpUrl } from "@/lib/utils";

export default function DeliverableForm({ isOpen, onClose, onSuccess, initialData = null, preselectedProjectId = "" }) {
  const isEdit = Boolean(initialData);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const [formData, setFormData] = useState({
    project: "",
    title: "",
    description: "",
    dueDate: "",
    fileUrl: "",
    status: "Pending",
    revisionNotes: "",
  });

  useEffect(() => {
    if (!isOpen) return;

    const item = initialData || {};
    const projectId = item.project && item.project._id ? item.project._id : item.project || preselectedProjectId || "";

    setFormData({
      project: projectId,
      title: item.title || "",
      description: item.description || "",
      dueDate: item.dueDate ? formatDateForInput(item.dueDate) : "",
      fileUrl: item.fileUrl || "",
      status: item.status || "Pending",
      revisionNotes: item.revisionNotes || "",
    });
    setErrors({});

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
  }, [isOpen, initialData, preselectedProjectId]);

  if (!isOpen) return null;

  function handleChange(e) {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    if (errors[name]) setErrors({ ...errors, [name]: "" });
  }

  function validateForm() {
    const newErrors = {};
    if (!formData.title.trim()) newErrors.title = "Deliverable title is required";
    if (!formData.project) newErrors.project = "Please select a project";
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
      toast.error("Please fix the deliverable form errors");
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
      if (!res.ok || !result.success) throw new Error(result.message || "Failed to save deliverable");

      toast.success(isEdit ? "Deliverable updated!" : "Deliverable added!");
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      toast.error(err.message || "Failed to save deliverable");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="relative w-full max-w-lg card-box p-6 max-h-[92vh] overflow-y-auto shadow-xl">
        <button type="button" onClick={onClose} aria-label="Close modal" className="absolute top-4 right-4 p-1.5 rounded-lg text-ink-muted hover:bg-ivory-hover">
          <X className="w-5 h-5" />
        </button>

        <h3 className="font-heading text-lg font-bold text-plum mb-4">
          {isEdit ? "Edit Deliverable" : "Add Deliverable"}
        </h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="del-project" className="label-text">Project <span className="text-crimson">*</span></label>
            <select id="del-project" name="project" required value={formData.project} onChange={handleChange} disabled={Boolean(preselectedProjectId && !isEdit)} className="input-box">
              <option value="">-- Select Project --</option>
              {projects.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}
            </select>
            {errors.project && <p className="text-xs text-crimson mt-1">{errors.project}</p>}
          </div>

          <div>
            <label htmlFor="del-title" className="label-text">Deliverable Title <span className="text-crimson">*</span></label>
            <input id="del-title" type="text" name="title" required value={formData.title} onChange={handleChange} placeholder="e.g. Final Figma Prototype" className="input-box" />
            {errors.title && <p className="text-xs text-crimson mt-1">{errors.title}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="del-dueDate" className="label-text">Due Date</label>
              <input id="del-dueDate" type="date" name="dueDate" value={formData.dueDate} onChange={handleChange} className="input-box" />
            </div>
            <div>
              <label htmlFor="del-status" className="label-text">Status</label>
              <select id="del-status" name="status" value={formData.status} onChange={handleChange} className="input-box">
                <option value="Pending">Pending</option>
                <option value="Submitted">Submitted</option>
                <option value="Approved">Approved</option>
                <option value="Revision Required">Revision Required</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="del-fileUrl" className="label-text">Attachment Link (URL)</label>
            <input id="del-fileUrl" type="url" name="fileUrl" value={formData.fileUrl} onChange={handleChange} placeholder="https://drive.google.com/..." className="input-box" />
            {errors.fileUrl && <p className="text-xs text-crimson mt-1">{errors.fileUrl}</p>}
          </div>

          <div>
            <label htmlFor="del-description" className="label-text">Description</label>
            <textarea id="del-description" name="description" rows={2} value={formData.description} onChange={handleChange} placeholder="Deliverable details..." className="input-box" />
          </div>

          {formData.status === "Revision Required" && (
            <div>
              <label htmlFor="del-revision" className="label-text">Revision Notes</label>
              <textarea id="del-revision" name="revisionNotes" rows={2} value={formData.revisionNotes} onChange={handleChange} placeholder="Requested changes..." className="input-box" />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-ivory-border">
            <button type="button" onClick={onClose} className="btn-outline">Cancel</button>
            <button type="submit" disabled={loading} className="btn-plum">
              <Save className="w-4 h-4 text-clay" />
              {loading ? "Saving..." : isEdit ? "Update Deliverable" : "Save Deliverable"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
