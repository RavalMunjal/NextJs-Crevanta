"use client";

import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { Save, X, CheckSquare, Briefcase } from "lucide-react";
import { formatDateForInput } from "@/lib/utils";

export default function TaskForm({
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
    type: initialData?.type || "Task",
    priority: initialData?.priority || "Medium",
    dueDate: initialData?.dueDate ? formatDateForInput(initialData.dueDate) : "",
    status: initialData?.status || "To Do",
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isOpen) {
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
    }
  }, [isOpen, initialData, preselectedProjectId]);

  useEffect(() => {
    async function loadProjects() {
      try {
        const res = await fetch("/api/projects");
        const result = await res.json();
        if (result.success) {
          setProjects(result.data || []);
        }
      } catch (err) {
        console.error("Failed to load projects for task form:", err);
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
      newErrors.title = "Task title is required";
    }
    if (!formData.project) {
      newErrors.project = "Please select an associated project";
    }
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

      toast.success(isEdit ? "Task updated!" : "Task created successfully!");
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      console.error("Task submit error:", err);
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
          aria-label="Close task form"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-ivory-hover transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-ivory-border">
          <div className="p-2 rounded-lg bg-plum/10 text-plum">
            <CheckSquare className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-heading text-lg font-bold text-plum">
              {isEdit ? "Edit Task / Milestone" : "Add Task or Milestone"}
            </h3>
            <p className="text-xs text-ink-muted">
              Break down project deliverables and automatically track progress.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Associated Project */}
          <div>
            <label
              htmlFor="task-project"
              className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1"
            >
              Project <span className="text-crimson">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
                <Briefcase className="w-4 h-4" />
              </div>
              <select
                id="task-project"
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
              htmlFor="task-title"
              className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1"
            >
              Title <span className="text-crimson">*</span>
            </label>
            <input
              id="task-title"
              type="text"
              name="title"
              required
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g. Design homepage wireframes"
              className={`w-full px-3 py-2.5 text-sm rounded-lg border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20 ${
                errors.title ? "border-crimson" : "border-ivory-border"
              }`}
            />
            {errors.title && <p className="text-xs text-crimson mt-1">{errors.title}</p>}
          </div>

          {/* Type & Priority */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="task-type"
                className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1"
              >
                Type
              </label>
              <select
                id="task-type"
                name="type"
                value={formData.type}
                onChange={handleChange}
                className="w-full px-3 py-2.5 text-sm rounded-lg border border-ivory-border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20"
              >
                <option value="Task">Standard Task</option>
                <option value="Milestone">Key Milestone</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="task-priority"
                className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1"
              >
                Priority
              </label>
              <select
                id="task-priority"
                name="priority"
                value={formData.priority}
                onChange={handleChange}
                className="w-full px-3 py-2.5 text-sm rounded-lg border border-ivory-border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20"
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
              </select>
            </div>
          </div>

          {/* Status & Due Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="task-status"
                className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1"
              >
                Status
              </label>
              <select
                id="task-status"
                name="status"
                value={formData.status}
                onChange={handleChange}
                className="w-full px-3 py-2.5 text-sm rounded-lg border border-ivory-border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20"
              >
                <option value="To Do">To Do</option>
                <option value="In Progress">In Progress</option>
                <option value="Completed">Completed</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="task-dueDate"
                className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1"
              >
                Due Date
              </label>
              <input
                id="task-dueDate"
                type="date"
                name="dueDate"
                value={formData.dueDate}
                onChange={handleChange}
                className="w-full px-3 py-2.5 text-sm rounded-lg border border-ivory-border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="task-description"
              className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1"
            >
              Description (Optional)
            </label>
            <textarea
              id="task-description"
              name="description"
              rows={2}
              value={formData.description}
              onChange={handleChange}
              placeholder="Add details, criteria or checklist items..."
              className="w-full px-3 py-2.5 text-sm rounded-lg border border-ivory-border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20"
            />
          </div>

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
              <span>{isEdit ? "Update Task" : "Save Task"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
