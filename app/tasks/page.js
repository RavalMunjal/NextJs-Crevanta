"use client";

import { useState, useEffect, useCallback } from "react";
import toast from "react-hot-toast";
import {
  CheckSquare,
  Plus,
  Search,
  AlertCircle,
  Clock,
  Trash2,
  Edit,
  Flag,
} from "lucide-react";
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

  // Filters
  const [search, setSearch] = useState("");
  const [selectedProject, setSelectedProject] = useState("");
  const [selectedPriority, setSelectedPriority] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [selectedType, setSelectedType] = useState("");
  const [deadlineFilter, setDeadlineFilter] = useState("all"); // "all" | "overdue" | "upcoming"

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const getTasks = useCallback(async () => {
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
      console.error("Fetch tasks error:", err);
      const message = err.message || "Could not connect to database";
      setApiError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [search, selectedProject, selectedPriority, selectedStatus, selectedType]);

  useEffect(() => {
    async function loadProjects() {
      try {
        const res = await fetch("/api/projects");
        const result = await res.json();
        if (result.success) setProjects(result.data || []);
      } catch (err) {
        console.error("Error loading projects for filter:", err);
      }
    }
    loadProjects();
  }, []);

  useEffect(() => {
    getTasks();
  }, [getTasks]);

  async function handleStatusChange(taskId, newStatus) {
    try {
      const res = await fetch(`/api/tasks/${taskId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const result = await res.json();

      if (result.success) {
        toast.success(`Task moved to ${newStatus}`);
        getTasks();
      } else {
        toast.error(result.message || "Could not update status");
      }
    } catch (err) {
      console.error("Task status update error:", err);
      toast.error("Network error");
    }
  }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;

    try {
      setIsDeleting(true);
      const res = await fetch(`/api/tasks/${deleteTarget._id}`, {
        method: "DELETE",
      });
      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || "Failed to delete task");
      }

      toast.success("Task removed and project progress updated");
      setTasks((prev) => prev.filter((t) => t._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (err) {
      console.error("Delete task error:", err);
      toast.error(err.message || "Could not delete task");
    } finally {
      setIsDeleting(false);
    }
  }

  // Filter tasks by deadline view
  const now = new Date();
  const filteredTasks = tasks.filter((task) => {
    if (deadlineFilter === "overdue") {
      return isOverdue(task.dueDate, task.status);
    }
    if (deadlineFilter === "upcoming") {
      if (!task.dueDate || task.status === "Completed") return false;
      const due = new Date(task.dueDate);
      const diffDays = (due - now) / (1000 * 60 * 60 * 24);
      return diffDays >= 0 && diffDays <= 7;
    }
    return true;
  });

  const overdueCount = tasks.filter((t) => isOverdue(t.dueDate, t.status)).length;
  const upcomingMilestoneCount = tasks.filter((t) => {
    if (t.type !== "Milestone" || t.status === "Completed" || !t.dueDate) return false;
    const diffDays = (new Date(t.dueDate) - now) / (1000 * 60 * 60 * 24);
    return diffDays >= 0 && diffDays <= 14;
  }).length;

  const todoTasks = filteredTasks.filter((t) => t.status === "To Do");
  const inProgressTasks = filteredTasks.filter((t) => t.status === "In Progress");
  const completedTasks = filteredTasks.filter((t) => t.status === "Completed");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-ivory-border">
        <div>
          <h1 className="font-heading text-2xl sm:text-[30px] font-bold text-plum tracking-tight">
            Tasks &amp; Milestones
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted mt-1">
            Kanban workflow to organize tasks, hit milestones, and keep project progress accurate.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingTask(null);
            setIsModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-plum text-white hover:bg-plum-light transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4 text-clay" />
          <span>Add Task / Milestone</span>
        </button>
      </div>

      {/* Overdue & Upcoming Milestones Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 bg-white rounded-xl border border-ivory-border card-shadow flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Total Visible Tasks
            </p>
            <p className="font-heading text-2xl font-bold text-ink mt-0.5">
              {filteredTasks.length}
            </p>
          </div>
          <div className="p-2.5 rounded-lg bg-plum/10 text-plum">
            <CheckSquare className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 bg-white rounded-xl border border-ivory-border card-shadow flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Overdue Tasks
            </p>
            <p
              className={`font-heading text-2xl font-bold mt-0.5 ${
                overdueCount > 0 ? "text-crimson" : "text-sage"
              }`}
            >
              {overdueCount}
            </p>
          </div>
          <div
            className={`p-2.5 rounded-lg ${
              overdueCount > 0
                ? "bg-crimson-light text-crimson"
                : "bg-sage-light text-sage"
            }`}
          >
            <AlertCircle className="w-5 h-5" />
          </div>
        </div>

        <div className="p-4 bg-white rounded-xl border border-ivory-border card-shadow flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Upcoming Milestones
            </p>
            <p className="font-heading text-2xl font-bold text-clay-dark mt-0.5">
              {upcomingMilestoneCount}
            </p>
          </div>
          <div className="p-2.5 rounded-lg bg-clay-light text-clay-dark">
            <Flag className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-ivory-border card-shadow space-y-3">
        <div className="relative w-full">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search tasks by title or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-ivory-border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2.5 pt-2 border-t border-ivory-border">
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
            <option value="To Do">To Do</option>
            <option value="In Progress">In Progress</option>
            <option value="Completed">Completed</option>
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
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            aria-label="Filter by type"
            className="px-3 py-2 text-xs rounded-lg border border-ivory-border bg-ivory/40 text-ink focus:outline-none focus:ring-2 focus:ring-plum/20"
          >
            <option value="">All Types</option>
            <option value="Task">Tasks Only</option>
            <option value="Milestone">Milestones Only</option>
          </select>

          <select
            value={deadlineFilter}
            onChange={(e) => setDeadlineFilter(e.target.value)}
            aria-label="Filter by deadline"
            className="px-3 py-2 text-xs rounded-lg border border-ivory-border bg-ivory/40 text-ink focus:outline-none focus:ring-2 focus:ring-plum/20"
          >
            <option value="all">All Deadlines</option>
            <option value="overdue">Overdue Tasks Only</option>
            <option value="upcoming">Due Next 7 Days</option>
          </select>
        </div>
      </div>

      {/* Kanban Board */}
      {loading ? (
        <Loading message="Loading tasks and milestones..." />
      ) : apiError ? (
        <ErrorState
          title="Unable to Load Tasks"
          message={apiError}
          onRetry={getTasks}
        />
      ) : filteredTasks.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="No tasks or milestones found"
          description="Create a task or milestone to break down your project goals and track completion."
          actionText="Create Task"
          onAction={() => {
            setEditingTask(null);
            setIsModalOpen(true);
          }}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* COLUMN: TO DO */}
          <KanbanColumn
            title="To Do"
            dotColor="bg-mauve"
            countColor="text-ink"
            tasks={todoTasks}
            emptyText="No pending tasks"
            onStatusChange={handleStatusChange}
            onEdit={(t) => {
              setEditingTask(t);
              setIsModalOpen(true);
            }}
            onDelete={(t) => setDeleteTarget(t)}
          />

          {/* COLUMN: IN PROGRESS */}
          <KanbanColumn
            title="In Progress"
            dotColor="bg-plum"
            countColor="text-plum"
            tasks={inProgressTasks}
            emptyText="No active tasks"
            onStatusChange={handleStatusChange}
            onEdit={(t) => {
              setEditingTask(t);
              setIsModalOpen(true);
            }}
            onDelete={(t) => setDeleteTarget(t)}
          />

          {/* COLUMN: COMPLETED */}
          <KanbanColumn
            title="Completed"
            dotColor="bg-sage"
            countColor="text-sage"
            tasks={completedTasks}
            emptyText="No completed tasks yet"
            onStatusChange={handleStatusChange}
            onEdit={(t) => {
              setEditingTask(t);
              setIsModalOpen(true);
            }}
            onDelete={(t) => setDeleteTarget(t)}
          />
        </div>
      )}

      <TaskForm
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingTask(null);
        }}
        onSuccess={getTasks}
        initialData={editingTask}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Task / Milestone?"
        message={`Are you sure you want to remove "${deleteTarget?.title}"? Project completion progress will recalculate automatically.`}
        confirmText="Delete Task"
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function KanbanColumn({
  title,
  dotColor,
  countColor,
  tasks,
  emptyText,
  onStatusChange,
  onEdit,
  onDelete,
}) {
  return (
    <div className="bg-white/70 rounded-xl border border-ivory-border p-4 flex flex-col">
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-ivory-border">
        <div className="flex items-center gap-2">
          <span className={`w-2.5 h-2.5 rounded-full ${dotColor}`} />
          <h3 className="font-heading text-sm font-bold text-ink uppercase tracking-wider">
            {title}
          </h3>
        </div>
        <span
          className={`px-2 py-0.5 rounded-full text-xs font-mono font-semibold bg-ivory border border-ivory-border ${countColor}`}
        >
          {tasks.length}
        </span>
      </div>

      <div className="space-y-3 flex-1 overflow-y-auto max-h-[680px] pr-1">
        {tasks.length === 0 ? (
          <div className="p-6 text-center text-xs text-ink-muted border border-dashed border-ivory-border rounded-lg bg-white">
            {emptyText}
          </div>
        ) : (
          tasks.map((task) => (
            <TaskCard
              key={task._id}
              task={task}
              onStatusChange={onStatusChange}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))
        )}
      </div>
    </div>
  );
}

function TaskCard({ task, onStatusChange, onEdit, onDelete }) {
  const overdue = isOverdue(task.dueDate, task.status);

  return (
    <div
      className={`bg-white rounded-xl border p-4 card-shadow transition-all ${
        overdue
          ? "border-crimson/70 bg-crimson-light/20"
          : "border-ivory-border hover:border-mauve"
      }`}
    >
      <div className="flex items-center justify-between gap-2 mb-1.5 text-xs">
        <span className="font-semibold text-mauve truncate">
          {task.project?.title || "Project"}
        </span>
        <span
          className={`px-2 py-0.5 rounded text-[10px] font-semibold flex-shrink-0 ${
            task.type === "Milestone"
              ? "bg-clay-light text-clay-dark"
              : "bg-ivory text-ink-muted border border-ivory-border"
          }`}
        >
          {task.type}
        </span>
      </div>

      <h4
        className={`font-heading text-sm font-bold mb-1.5 ${
          task.status === "Completed" ? "line-through text-ink-muted" : "text-ink"
        }`}
      >
        {task.title}
      </h4>

      {task.description && (
        <p className="text-xs text-ink-muted line-clamp-2 mb-3 leading-relaxed">
          {task.description}
        </p>
      )}

      <div className="flex items-center justify-between text-xs pt-2 border-t border-ivory-border mb-3">
        <span
          className={`px-2 py-0.5 text-[10px] font-semibold rounded border ${getPriorityBadgeClasses(
            task.priority
          )}`}
        >
          {task.priority}
        </span>

        {task.dueDate && (
          <span
            className={`flex items-center gap-1 text-[11px] font-medium ${
              overdue ? "text-crimson font-bold" : "text-ink-muted"
            }`}
          >
            {overdue ? (
              <AlertCircle className="w-3.5 h-3.5 text-crimson" />
            ) : (
              <Clock className="w-3 h-3 text-mauve" />
            )}
            {formatDate(task.dueDate)}
          </span>
        )}
      </div>

      <div className="flex items-center justify-between pt-1">
        <select
          value={task.status}
          onChange={(e) => onStatusChange(task._id, e.target.value)}
          aria-label={`Status for ${task.title}`}
          className="text-xs py-1.5 px-2 rounded-lg border border-ivory-border bg-ivory/40 text-ink font-medium focus:outline-none focus:ring-2 focus:ring-plum/20"
        >
          <option value="To Do">To Do</option>
          <option value="In Progress">In Progress</option>
          <option value="Completed">Completed</option>
        </select>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onEdit(task)}
            title="Edit Task"
            className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-ivory-hover"
          >
            <Edit className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(task)}
            title="Delete Task"
            className="p-1.5 rounded-lg text-crimson hover:bg-crimson-light"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
