"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import {
  Save,
  ArrowLeft,
  Briefcase,
  Users,
  IndianRupee,
  Calendar,
  FileText,
} from "lucide-react";
import Link from "next/link";
import { formatDateForInput } from "@/lib/utils";
import { paiseToRupees } from "@/lib/calculations";

export default function ProjectForm({ initialData = null, isEdit = false }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const preselectedClientId = searchParams?.get("clientId") || "";

  const [clients, setClients] = useState([]);
  const [loadingClients, setLoadingClients] = useState(true);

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

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    async function loadClients() {
      try {
        const res = await fetch("/api/clients");
        const result = await res.json();
        if (result.success) {
          setClients(result.data || []);
        }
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
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
  }

  function validateForm() {
    const newErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = "Project title is required";
    }

    if (!formData.client) {
      newErrors.client = "Please select a client";
    }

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
      toast.error("Please fill in all required project fields correctly");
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

      toast.success(isEdit ? "Project updated successfully!" : "Project created successfully!");
      router.push(isEdit ? `/projects/${initialData._id}` : `/projects/${result.data._id}`);
      router.refresh();
    } catch (err) {
      console.error("Project submit error:", err);
      toast.error(err.message || "An error occurred");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto bg-white rounded-xl border border-ivory-border card-shadow p-6 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-5 mb-6 border-b border-ivory-border">
        <div>
          <h2 className="font-heading text-xl font-bold text-plum">
            {isEdit ? "Edit Project Contract" : "Create New Project"}
          </h2>
          <p className="text-xs text-ink-muted mt-1">
            {isEdit
              ? "Update project timeline, agreed payment, and contract terms."
              : "Define project scope, assign a client, set deadline and budget."}
          </p>
        </div>

        <Link
          href={isEdit ? `/projects/${initialData._id}` : "/projects"}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg text-ink-muted hover:text-ink hover:bg-ivory-hover transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Project Title */}
        <div>
          <label
            htmlFor="project-title"
            className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1.5"
          >
            Project Title <span className="text-crimson">*</span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
              <Briefcase className="w-4 h-4" />
            </div>
            <input
              id="project-title"
              type="text"
              name="title"
              required
              value={formData.title}
              onChange={handleChange}
              placeholder="e.g. Brand Website Redesign"
              className={`w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20 focus:border-plum ${
                errors.title ? "border-crimson" : "border-ivory-border"
              }`}
            />
          </div>
          {errors.title && <p className="text-xs text-crimson mt-1">{errors.title}</p>}
        </div>

        {/* Client Assignment */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label
              htmlFor="project-client"
              className="text-xs font-semibold uppercase tracking-wider text-ink"
            >
              Client Assignment <span className="text-crimson">*</span>
            </label>
            <Link
              href="/clients/new"
              className="text-xs font-semibold text-plum hover:text-clay hover:underline"
            >
              + Create Client
            </Link>
          </div>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
              <Users className="w-4 h-4" />
            </div>
            <select
              id="project-client"
              name="client"
              required
              value={formData.client}
              onChange={handleChange}
              disabled={loadingClients}
              className={`w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20 focus:border-plum ${
                errors.client ? "border-crimson" : "border-ivory-border"
              }`}
            >
              <option value="">-- Select Client --</option>
              {clients.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.fullName} {c.company ? `(${c.company})` : ""}
                </option>
              ))}
            </select>
          </div>
          {errors.client && <p className="text-xs text-crimson mt-1">{errors.client}</p>}
        </div>

        {/* Financial Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="project-agreedAmount"
              className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1.5"
            >
              Agreed Payment (INR ₹) <span className="text-crimson">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
                <IndianRupee className="w-4 h-4" />
              </div>
              <input
                id="project-agreedAmount"
                type="number"
                name="agreedAmount"
                required
                value={formData.agreedAmount}
                onChange={handleChange}
                min="0"
                step="1"
                placeholder="e.g. 20000"
                className={`w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20 focus:border-plum ${
                  errors.agreedAmount ? "border-crimson" : "border-ivory-border"
                }`}
              />
            </div>
            {errors.agreedAmount && (
              <p className="text-xs text-crimson mt-1">{errors.agreedAmount}</p>
            )}
            <span className="text-[11px] text-ink-muted mt-1 block">
              Contract fee expected from client.
            </span>
          </div>

          <div>
            <label
              htmlFor="project-budget"
              className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1.5"
            >
              Estimated Budget (INR ₹)
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
                <IndianRupee className="w-4 h-4" />
              </div>
              <input
                id="project-budget"
                type="number"
                name="budget"
                value={formData.budget}
                onChange={handleChange}
                min="0"
                step="1"
                placeholder="e.g. 25000"
                className={`w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20 focus:border-plum ${
                  errors.budget ? "border-crimson" : "border-ivory-border"
                }`}
              />
            </div>
            {errors.budget && <p className="text-xs text-crimson mt-1">{errors.budget}</p>}
            <span className="text-[11px] text-ink-muted mt-1 block">
              Internal project budget estimation.
            </span>
          </div>
        </div>

        {/* Dates */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="project-startDate"
              className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1.5"
            >
              Start Date
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
                <Calendar className="w-4 h-4" />
              </div>
              <input
                id="project-startDate"
                type="date"
                name="startDate"
                value={formData.startDate}
                onChange={handleChange}
                className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-ivory-border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20 focus:border-plum"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="project-deadline"
              className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1.5"
            >
              Project Deadline <span className="text-crimson">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
                <Calendar className="w-4 h-4" />
              </div>
              <input
                id="project-deadline"
                type="date"
                name="deadline"
                required
                value={formData.deadline}
                onChange={handleChange}
                className={`w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20 focus:border-plum ${
                  errors.deadline ? "border-crimson" : "border-ivory-border"
                }`}
              />
            </div>
            {errors.deadline && (
              <p className="text-xs text-crimson mt-1">{errors.deadline}</p>
            )}
          </div>
        </div>

        {/* Priority & Status */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="project-priority"
              className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1.5"
            >
              Priority Level
            </label>
            <select
              id="project-priority"
              name="priority"
              value={formData.priority}
              onChange={handleChange}
              className="w-full px-3 py-2.5 text-sm rounded-lg border border-ivory-border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20 focus:border-plum"
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="project-status"
              className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1.5"
            >
              Project Status
            </label>
            <select
              id="project-status"
              name="status"
              value={formData.status}
              onChange={handleChange}
              className="w-full px-3 py-2.5 text-sm rounded-lg border border-ivory-border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20 focus:border-plum"
            >
              <option value="Planning">Planning</option>
              <option value="In Progress">In Progress</option>
              <option value="On Hold">On Hold</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        {/* Description */}
        <div>
          <label
            htmlFor="project-description"
            className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1.5"
          >
            Project Description &amp; Scope
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 pt-3 pointer-events-none text-ink-muted">
              <FileText className="w-4 h-4" />
            </div>
            <textarea
              id="project-description"
              name="description"
              rows={4}
              value={formData.description}
              onChange={handleChange}
              placeholder="Detailed project scope, deliverable specifications, key milestones..."
              className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-ivory-border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20 focus:border-plum"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-ivory-border">
          <Link
            href={isEdit ? `/projects/${initialData._id}` : "/projects"}
            className="px-4 py-2.5 text-sm font-medium rounded-lg border border-ivory-border text-ink bg-white hover:bg-ivory-hover transition-colors"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={loading}
            className={`inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-plum text-white hover:bg-plum-light transition-colors shadow-sm ${
              loading ? "opacity-75 cursor-not-allowed" : ""
            }`}
          >
            {loading ? (
              <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
            ) : (
              <Save className="w-4 h-4 text-clay" />
            )}
            <span>{isEdit ? "Update Project" : "Create Project"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
