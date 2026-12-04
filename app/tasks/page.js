"use client";

import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { CheckSquare, Plus, Search, AlertCircle, Clock, Trash2, Edit, Flag } from "lucide-react";
import Loading from "@/components/Loading";
import ErrorState from "@/components/ErrorState";
import EmptyState from "@/components/EmptyState";
import ConfirmDialog from "@/components/ConfirmDialog";
import TaskForm from "@/components/TaskForm";
import { formatDate, isOverdue, getPriorityBadgeClasses } from "@/lib/utils";

export default function TasksPage() {
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");
  const [reloadCount, setReloadCount] = useState(0);

  const [search, setSearch] = useState("");
  const [selectedProject, setSelectedProject] = useState("");
  const [selectedPriority, setSelectedPriority] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [selectedType, setSelectedType] = useState("");
  const [deadlineFilter, setDeadlineFilter] = useState("all");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Load projects for dropdown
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

  // Load tasks when filters change
  useEffect(() => {
    async function loadTasks() {
      try {
        setLoading(true);
        setApiError("");
        const params = new URLSearchParams();
        if (search.trim()) params.set("search", search.trim());
        if (selectedProject) params.set("project", selectedProject);
        if (selectedPriority) params.set("priority", selectedPriority);
        if (selectedStatus) params.set("status", selectedStatus);
        if (selectedType) params.set("type", selectedType);

        const res = await fetch(`/api/tasks?${params.toString()}`);
        const result = await res.json();

        if (!res.ok || !result.success) {
          throw new Error(result.message || "Failed to load tasks");
        }
        setTasks(result.data || []);
      } catch (err) {
        const message = err.message || "Could not connect to database";
        setApiError(message);
        toast.error(message);
      } finally {
        setLoading(false);
      }
    }
    loadTasks();
  }, [search, selectedProject, selectedPriority, selectedStatus, selectedType, reloadCount]);

  async function handleStatusChange(taskId, newStatus) {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const result = await res.json();
      if (!result.success) throw new Error(result.message);

      toast.success(`Moved to ${newStatus}`);
      setReloadCount((c) => c + 1);
    } catch (err) {
      toast.error(err.message || "Could not update status");
    }
  }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    try {
      setIsDeleting(true);
      const res = await fetch(`/api/tasks/${deleteTarget._id}`, { method: "DELETE" });
      const result = await res.json();
      if (!res.ok || !result.success) throw new Error(result.message);

      toast.success("Task deleted");
      setDeleteTarget(null);
      setReloadCount((c) => c + 1);
    } catch (err) {
      toast.error(err.message || "Could not delete task");
    } finally {
      setIsDeleting(false);
    }
  }

  // Filter by overdue / upcoming
  const now = new Date();
  const filteredTasks = tasks.filter((task) => {
    if (deadlineFilter === "overdue") return isOverdue(task.dueDate, task.status);
    if (deadlineFilter === "upcoming") {
      if (!task.dueDate || task.status === "Completed") return false;
      const diffDays = (new Date(task.dueDate) - now) / (1000 * 60 * 60 * 24);
      return diffDays >= 0 && diffDays <= 7;
    }
    return true;
  });

  const overdueCount = tasks.filter((t) => isOverdue(t.dueDate, t.status)).length;
  const milestoneCount = tasks.filter((t) => t.type === "Milestone" && t.status !== "Completed").length;

  const columns = [
    { key: "To Do", title: "To Do", dot: "bg-mauve", tasks: filteredTasks.filter((t) => t.status === "To Do") },
    { key: "In Progress", title: "In Progress", dot: "bg-plum", tasks: filteredTasks.filter((t) => t.status === "In Progress") },
    { key: "Completed", title: "Completed", dot: "bg-sage", tasks: filteredTasks.filter((t) => t.status === "Completed") },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-ivory-border">
        <div>
          <h1 className="font-heading text-2xl sm:text-[30px] font-bold text-plum">Tasks &amp; Milestones</h1>
          <p className="text-xs sm:text-sm text-ink-muted mt-1">
            Kanban board with automatic project progress calculation.
          </p>
        </div>

        <button type="button" onClick={() => { setEditingTask(null); setIsModalOpen(true); }} className="inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-plum text-white hover:bg-plum-light">
          <Plus className="w-4 h-4 text-clay" />
          <span>Add Task / Milestone</span>
        </button>
      </div>

      {/* Counters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 bg-white rounded-xl border border-ivory-border card-shadow flex justify-between items-center">
          <div>
            <p className="text-xs font-semibold uppercase text-ink-muted">Visible Tasks</p>
            <p className="font-heading text-2xl font-bold text-ink">{filteredTasks.length}</p>
          </div>
          <CheckSquare className="w-5 h-5 text-plum" />
        </div>
        <div className="p-4 bg-white rounded-xl border border-ivory-border card-shadow flex justify-between items-center">
          <div>
            <p className="text-xs font-semibold uppercase text-ink-muted">Overdue Tasks</p>
            <p className={`font-heading text-2xl font-bold ${overdueCount > 0 ? "text-crimson" : "text-sage"}`}>{overdueCount}</p>
          </div>
          <AlertCircle className={`w-5 h-5 ${overdueCount > 0 ? "text-crimson" : "text-sage"}`} />
        </div>
        <div className="p-4 bg-white rounded-xl border border-ivory-border card-shadow flex justify-between items-center">
          <div>
            <p className="text-xs font-semibold uppercase text-ink-muted">Open Milestones</p>
            <p className="font-heading text-2xl font-bold text-clay-dark">{milestoneCount}</p>
          </div>
          <Flag className="w-5 h-5 text-clay" />
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl border border-ivory-border card-shadow space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input type="text" placeholder="Search tasks..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-ivory-border bg-ivory/40" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2.5 pt-2 border-t border-ivory-border">
          <select value={selectedProject} onChange={(e) => setSelectedProject(e.target.value)} className="px-3 py-2 text-xs rounded-lg border border-ivory-border bg-ivory/40">
            <option value="">All Projects</option>
            {projects.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}
          </select>
          <select value={selectedStatus} onChange={(e) => setSelectedStatus(e.target.value)} className="px-3 py-2 text-xs rounded-lg border border-ivory-border bg-ivory/40">
            <option value="">All Statuses</option>
            <option value="To Do">To Do</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
          </select>
          <select value={selectedPriority} onChange={(e) => setSelectedPriority(e.target.value)} className="px-3 py-2 text-xs rounded-lg border border-ivory-border bg-ivory/40">
            <option value="">All Priorities</option>
            <option value="High">High</option>
            <option value="Medium">Medium</option>
            <option value="Low">Low</option>
          </select>
          <select value={selectedType} onChange={(e) => setSelectedType(e.target.value)} className="px-3 py-2 text-xs rounded-lg border border-ivory-border bg-ivory/40">
            <option value="">All Types</option>
            <option value="Task">Tasks</option>
            <option value="Milestone">Milestones</option>
          </select>
          <select value={deadlineFilter} onChange={(e) => setDeadlineFilter(e.target.value)} className="px-3 py-2 text-xs rounded-lg border border-ivory-border bg-ivory/40">
            <option value="all">All Deadlines</option>
            <option value="overdue">Overdue Only</option>
            <option value="upcoming">Next 7 Days</option>
          </select>
        </div>
      </div>

      {/* Kanban */}
      {loading ? (
        <Loading message="Loading tasks..." />
      ) : apiError ? (
        <ErrorState title="Unable to Load Tasks" message={apiError} onRetry={() => setReloadCount((c) => c + 1)} />
      ) : filteredTasks.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No tasks or milestones found"
          description="Add a task or milestone manually to track project progress."
          actionText="Create Task"
          onAction={() => { setEditingTask(null); setIsModalOpen(true); }}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {columns.map((col) => (
            <div key={col.key} className="bg-white/70 rounded-xl border border-ivory-border p-4">
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-ivory-border">
                <div className="flex items-center gap-2">
                  <span className={`w-2.5 h-2.5 rounded-full ${col.dot}`} />
                  <h3 className="font-heading text-sm font-bold uppercase">{col.title}</h3>
                </div>
                <span className="px-2 py-0.5 rounded-full text-xs font-mono bg-ivory border border-ivory-border">{col.tasks.length}</span>
              </div>

              <div className="space-y-3 max-h-[650px] overflow-y-auto">
                {col.tasks.length === 0 ? (
                  <p className="p-6 text-center text-xs text-ink-muted bg-white rounded-lg border border-dashed border-ivory-border">
                    No tasks here
                  </p>
                ) : (
                  col.tasks.map((task) => {
                    const overdue = isOverdue(task.dueDate, task.status);
                    return (
                      <div key={task._id} className={`bg-white rounded-xl border p-4 card-shadow ${overdue ? "border-crimson bg-crimson-light/20" : "border-ivory-border"}`}>
                        <div className="flex justify-between gap-2 text-xs mb-1">
                          <span className="font-semibold text-mauve truncate">{task.project?.title || "Project"}</span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-ivory border border-ivory-border">{task.type}</span>
                        </div>
                        <h4 className={`font-heading text-sm font-bold mb-1 ${task.status === "Completed" ? "line-through text-ink-muted" : "text-ink"}`}>
                          {task.title}
                        </h4>
                        {task.description && <p className="text-xs text-ink-muted line-clamp-2 mb-2">{task.description}</p>}

                        <div className="flex justify-between text-xs pt-2 border-t border-ivory-border mb-3">
                          <span className={`px-2 py-0.5 text-[10px] font-semibold rounded border ${getPriorityBadgeClasses(task.priority)}`}>{task.priority}</span>
                          {task.dueDate && (
                            <span className={overdue ? "text-crimson font-bold" : "text-ink-muted"}>
                              <Clock className="w-3 h-3 inline mr-1" />
                              {formatDate(task.dueDate)}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between">
                          <select value={task.status} onChange={(e) => handleStatusChange(task._id, e.target.value)} className="text-xs py-1 px-2 rounded border border-ivory-border bg-ivory/40">
                            <option value="To Do">To Do</option>
                            <option value="In Progress">In Progress</option>
                            <option value="Completed">Completed</option>
                          </select>
                          <div className="flex gap-1">
                            <button type="button" onClick={() => { setEditingTask(task); setIsModalOpen(true); }} className="p-1.5 text-ink-muted hover:bg-ivory-hover rounded"><Edit className="w-3.5 h-3.5" /></button>
                            <button type="button" onClick={() => setDeleteTarget(task)} className="p-1.5 text-crimson hover:bg-crimson-light rounded"><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <TaskForm isOpen={isModalOpen} onClose={() => { setIsModalOpen(false); setEditingTask(null); }} onSuccess={() => setReloadCount((c) => c + 1)} initialData={editingTask} />
      <ConfirmDialog isOpen={Boolean(deleteTarget)} title="Delete Task?" message={`Remove "${deleteTarget?.title}"?`} confirmText="Delete" isLoading={isDeleting} onConfirm={handleDeleteConfirm} onCancel={() => setDeleteTarget(null)} />
    </div>
  );
}
