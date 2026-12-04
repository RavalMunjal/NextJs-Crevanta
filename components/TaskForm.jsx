"use client";

import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { Save, X } from "lucide-react";
import { formatDateForInput } from "@/lib/utils";

const inputClass =
  "w-full px-3 py-2 text-sm rounded-lg border border-ivory-border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20";
const labelClass =
  "block text-xs font-semibold uppercase tracking-wider text-ink mb-1";

export default function TaskForm({
  isOpen,
  onClose,
  onSuccess,
  initialData = null,
  preselectedProjectId = "",
}) {
  const isEdit = Boolean(initialData);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const [formData, setFormData] = useState({
    project: "",
    title: "",
    description: "",
    type: "Task",
    priority: "Medium",
    dueDate: "",
    status: "To Do",
  });

  useEffect(() => {
    if (!isOpen) return;

    setFormData({
      project: initialData?.project?._id || initialData?.project || preselectedProjectId || "",
      title: initialData?.title || "",
      description: initialData?.description || "",
      type: initialData?.type || "Task",
      priority: initialData?.priority || "Medium",
      dueDate: initialData?.dueDate ? formatDateForInput(initialData.dueDate) : "",
      status: initialData?.status || "To Do",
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
    if (!formData.title.trim()) newErrors.title = "Task title is required";
    if (!formData.project) newErrors.project = "Please select a project";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (loading) return;

    if (!validateForm()) {
      toast.error("Please fill in required fields");
      return;
    }

    setLoading(true);
    try {
      const url = isEdit ? `/api/tasks/${initialData._id}` : "/api/tasks";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || "Failed to save task");
      }

      toast.success(isEdit ? "Task updated!" : "Task added!");
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      toast.error(err.message || "Failed to save task");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="relative w-full max-w-lg bg-white rounded-xl shadow-xl border border-ivory-border p-6 max-h-[92vh] overflow-y-auto">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-ink-muted hover:bg-ivory-hover"
        >
          <X className="w-5 h-5" />
        </button>

        <h3 className="font-heading text-lg font-bold text-plum mb-4">
          {isEdit ? "Edit Task / Milestone" : "Add Task or Milestone"}
        </h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="task-project" className={labelClass}>
              Project <span className="text-crimson">*</span>
            </label>
            <select
              id="task-project"
              name="project"
              required
              value={formData.project}
              onChange={handleChange}
              disabled={Boolean(preselectedProjectId && !isEdit)}
              className={inputClass}
            >
              <option value="">-- Select Project --</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.title}
                </option>
              ))}
            </select>
            {errors.project && <p className="text-xs text-crimson mt-1">{errors.project}</p>}
          </div>

          <div>
            <label htmlFor="task-title" className={labelClass}>
              Title <span className="text-crimson">*</span>
            </label>
            <input
              id="task-title"
              type="text"
              name="title"
              required
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g. Design homepage layout"
              className={inputClass}
            />
            {errors.title && <p className="text-xs text-crimson mt-1">{errors.title}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="task-type" className={labelClass}>
                Type
              </label>
              <select id="task-type" name="type" value={formData.type} onChange={handleChange} className={inputClass}>
                <option value="Task">Task</option>
                <option value="Milestone">Milestone</option>
              </select>
            </div>

            <div>
              <label htmlFor="task-priority" className={labelClass}>
                Priority
              </label>
              <select id="task-priority" name="priority" value={formData.priority} onChange={handleChange} className={inputClass}>
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="task-status" className={labelClass}>
                Status
              </label>
              <select id="task-status" name="status" value={formData.status} onChange={handleChange} className={inputClass}>
                <option value="To Do">To Do</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>

            <div>
              <label htmlFor="task-dueDate" className={labelClass}>
                Due Date
              </label>
              <input id="task-dueDate" type="date" name="dueDate" value={formData.dueDate} onChange={handleChange} className={inputClass} />
            </div>
          </div>

          <div>
            <label htmlFor="task-description" className={labelClass}>
              Description
            </label>
            <textarea
              id="task-description"
              name="description"
              rows={2}
              value={formData.description}
              onChange={handleChange}
              placeholder="Task notes..."
              className={inputClass}
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-ivory-border">
            <button type="button" onClick={onClose} className="px-4 py-2 text-sm rounded-lg border border-ivory-border hover:bg-ivory-hover">
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-plum text-white hover:bg-plum-light disabled:opacity-70"
            >
              <Save className="w-4 h-4 text-clay" />
              <span>{loading ? "Saving..." : isEdit ? "Update Task" : "Save Task"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
