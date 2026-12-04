"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { Save, ArrowLeft } from "lucide-react";
import { formatDateForInput } from "@/lib/utils";
import { paiseToRupees } from "@/lib/calculations";

const inputClass =
  "w-full px-3 py-2 text-sm rounded-lg border border-ivory-border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20 focus:border-plum";
const labelClass =
  "block text-xs font-semibold uppercase tracking-wider text-ink mb-1";

export default function ProjectForm({ initialData = null, isEdit = false }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedClientId = searchParams?.get("clientId") || "";

  const [clients, setClients] = useState([]);
  const [loadingClients, setLoadingClients] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const [formData, setFormData] = useState({
    title: initialData?.title || "",
    client: initialData?.client?._id || initialData?.client || preselectedClientId,
    description: initialData?.description || "",
    budget: initialData?.budget ? paiseToRupees(initialData.budget) : "",
    agreedAmount: initialData?.agreedAmount ? paiseToRupees(initialData.agreedAmount) : "",
    startDate: initialData?.startDate
      ? formatDateForInput(initialData.startDate)
      : formatDateForInput(new Date()),
    deadline: initialData?.deadline ? formatDateForInput(initialData.deadline) : "",
    priority: initialData?.priority || "Medium",
    status: initialData?.status || "Planning",
  });

  useEffect(() => {
    async function loadClients() {
      try {
        const res = await fetch("/api/clients");
        const result = await res.json();
        if (result.success) setClients(result.data || []);
      } catch (err) {
        console.error("Failed to load clients:", err);
      } finally {
        setLoadingClients(false);
      }
    }
    loadClients();
  }, []);

  function handleChange(e) {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    if (errors[name]) {
      setErrors({ ...errors, [name]: "" });
    }
  }

  function validateForm() {
    const newErrors = {};
    if (!formData.title.trim()) newErrors.title = "Project title is required";
    if (!formData.client) newErrors.client = "Please select a client";
    if (formData.agreedAmount === "" || Number(formData.agreedAmount) < 0) {
      newErrors.agreedAmount = "Valid agreed payment amount is required";
    }
    if (formData.budget !== "" && Number(formData.budget) < 0) {
      newErrors.budget = "Budget cannot be negative";
    }
    if (!formData.deadline) {
      newErrors.deadline = "Project deadline is required";
    } else if (formData.startDate && new Date(formData.deadline) < new Date(formData.startDate)) {
      newErrors.deadline = "Deadline cannot be earlier than start date";
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (loading) return;

    if (!validateForm()) {
      toast.error("Please fix the form errors");
      return;
    }

    setLoading(true);
    try {
      const url = isEdit ? `/api/projects/${initialData._id}` : "/api/projects";
      const method = isEdit ? "PATCH" : "POST";

      const payload = {
        ...formData,
        budget: formData.budget !== "" ? Number(formData.budget) : Number(formData.agreedAmount),
        agreedAmount: Number(formData.agreedAmount),
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || "Failed to save project");
      }

      toast.success(isEdit ? "Project updated!" : "Project created!");
      router.push(isEdit ? `/projects/${initialData._id}` : `/projects/${result.data._id}`);
      router.refresh();
    } catch (err) {
      toast.error(err.message || "Failed to save project");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto bg-white rounded-xl border border-ivory-border card-shadow p-6 md:p-8">
      <div className="flex items-center justify-between pb-4 mb-6 border-b border-ivory-border">
        <div>
          <h2 className="font-heading text-xl font-bold text-plum">
            {isEdit ? "Edit Project" : "Create New Project"}
          </h2>
          <p className="text-xs text-ink-muted mt-1">
            Set client, agreed payment, budget, and project timeline.
          </p>
        </div>

        <Link
          href={isEdit ? `/projects/${initialData._id}` : "/projects"}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg text-ink-muted hover:text-ink hover:bg-ivory-hover"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="project-title" className={labelClass}>
            Project Title <span className="text-crimson">*</span>
          </label>
          <input
            id="project-title"
            type="text"
            name="title"
            required
            value={formData.title}
            onChange={handleChange}
            placeholder="e.g. Brand Website Redesign"
            className={inputClass}
          />
          {errors.title && <p className="text-xs text-crimson mt-1">{errors.title}</p>}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="project-client" className="text-xs font-semibold uppercase tracking-wider text-ink">
              Client <span className="text-crimson">*</span>
            </label>
            <Link href="/clients/new" className="text-xs font-semibold text-plum hover:underline">
              + Create Client
            </Link>
          </div>
          <select
            id="project-client"
            name="client"
            required
            value={formData.client}
            onChange={handleChange}
            disabled={loadingClients}
            className={inputClass}
          >
            <option value="">-- Select Client --</option>
            {clients.map((c) => (
              <option key={c._id} value={c._id}>
                {c.fullName} {c.company ? `(${c.company})` : ""}
              </option>
            ))}
          </select>
          {errors.client && <p className="text-xs text-crimson mt-1">{errors.client}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="project-agreedAmount" className={labelClass}>
              Agreed Payment (INR) <span className="text-crimson">*</span>
            </label>
            <input
              id="project-agreedAmount"
              type="number"
              name="agreedAmount"
              required
              min="0"
              value={formData.agreedAmount}
              onChange={handleChange}
              placeholder="e.g. 20000"
              className={inputClass}
            />
            {errors.agreedAmount && <p className="text-xs text-crimson mt-1">{errors.agreedAmount}</p>}
          </div>

          <div>
            <label htmlFor="project-budget" className={labelClass}>
              Estimated Budget (INR)
            </label>
            <input
              id="project-budget"
              type="number"
              name="budget"
              min="0"
              value={formData.budget}
              onChange={handleChange}
              placeholder="e.g. 25000"
              className={inputClass}
            />
            {errors.budget && <p className="text-xs text-crimson mt-1">{errors.budget}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="project-startDate" className={labelClass}>
              Start Date
            </label>
            <input
              id="project-startDate"
              type="date"
              name="startDate"
              value={formData.startDate}
              onChange={handleChange}
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="project-deadline" className={labelClass}>
              Deadline <span className="text-crimson">*</span>
            </label>
            <input
              id="project-deadline"
              type="date"
              name="deadline"
              required
              value={formData.deadline}
              onChange={handleChange}
              className={inputClass}
            />
            {errors.deadline && <p className="text-xs text-crimson mt-1">{errors.deadline}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="project-priority" className={labelClass}>
              Priority
            </label>
            <select
              id="project-priority"
              name="priority"
              value={formData.priority}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
          </div>

          <div>
            <label htmlFor="project-status" className={labelClass}>
              Status
            </label>
            <select
              id="project-status"
              name="status"
              value={formData.status}
              onChange={handleChange}
              className={inputClass}
            >
              <option value="Planning">Planning</option>
              <option value="In Progress">In Progress</option>
              <option value="On Hold">On Hold</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="project-description" className={labelClass}>
            Description &amp; Scope
          </label>
          <textarea
            id="project-description"
            name="description"
            rows={4}
            value={formData.description}
            onChange={handleChange}
            placeholder="Project goals, milestones, and deliverables..."
            className={inputClass}
          />
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-ivory-border">
          <Link
            href={isEdit ? `/projects/${initialData._id}` : "/projects"}
            className="px-4 py-2 text-sm font-medium rounded-lg border border-ivory-border text-ink hover:bg-ivory-hover"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium rounded-lg bg-plum text-white hover:bg-plum-light disabled:opacity-70"
          >
            <Save className="w-4 h-4 text-clay" />
            <span>{loading ? "Saving..." : isEdit ? "Update Project" : "Create Project"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
