"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { Save, ArrowLeft } from "lucide-react";
import { formatDateForInput } from "@/lib/utils";
import { paiseToRupees } from "@/lib/calculations";

export default function ProjectForm({ initialData = null, isEdit = false }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const item = initialData || {};
  const initialClientId = item.client && item.client._id ? item.client._id : item.client || searchParams.get("clientId") || "";

  const [clients, setClients] = useState([]);
  const [loadingClients, setLoadingClients] = useState(true);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const [formData, setFormData] = useState({
    title: item.title || "",
    client: initialClientId,
    description: item.description || "",
    budget: item.budget ? paiseToRupees(item.budget) : "",
    agreedAmount: item.agreedAmount ? paiseToRupees(item.agreedAmount) : "",
    startDate: item.startDate ? formatDateForInput(item.startDate) : formatDateForInput(new Date()),
    deadline: item.deadline ? formatDateForInput(item.deadline) : "",
    priority: item.priority || "Medium",
    status: item.status || "Planning",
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
    if (errors[name]) setErrors({ ...errors, [name]: "" });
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
      const url = isEdit ? `/api/projects/${item._id}` : "/api/projects";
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
      if (!res.ok || !result.success) throw new Error(result.message || "Failed to save project");

      toast.success(isEdit ? "Project updated!" : "Project created!");
      router.push(isEdit ? `/projects/${item._id}` : `/projects/${result.data._id}`);
      router.refresh();
    } catch (err) {
      toast.error(err.message || "Failed to save project");
    } finally {
      setLoading(false);
    }
  }

  const backHref = isEdit ? `/projects/${item._id}` : "/projects";

  return (
    <div className="max-w-3xl mx-auto card-box p-6 md:p-8">
      <div className="flex items-center justify-between pb-4 mb-6 border-b border-ivory-border">
        <div>
          <h2 className="font-heading text-xl font-bold text-plum">
            {isEdit ? "Edit Project" : "Create New Project"}
          </h2>
          <p className="text-xs text-ink-muted mt-1">
            Set client, agreed payment, budget, and project timeline.
          </p>
        </div>
        <Link href={backHref} className="btn-outline">
          <ArrowLeft className="w-4 h-4" /> Back
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="project-title" className="label-text">
            Project Title <span className="text-crimson">*</span>
          </label>
          <input id="project-title" type="text" name="title" required value={formData.title} onChange={handleChange} placeholder="e.g. Brand Website Redesign" className="input-box" />
          {errors.title && <p className="text-xs text-crimson mt-1">{errors.title}</p>}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="project-client" className="label-text mb-0">
              Client <span className="text-crimson">*</span>
            </label>
            <Link href="/clients/new" className="text-xs font-semibold text-plum hover:underline">+ Create Client</Link>
          </div>
          <select id="project-client" name="client" required value={formData.client} onChange={handleChange} disabled={loadingClients} className="input-box">
            <option value="">-- Select Client --</option>
            {clients.map((c) => (
              <option key={c._id} value={c._id}>{c.fullName} {c.company ? `(${c.company})` : ""}</option>
            ))}
          </select>
          {errors.client && <p className="text-xs text-crimson mt-1">{errors.client}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="project-agreedAmount" className="label-text">
              Agreed Payment (INR) <span className="text-crimson">*</span>
            </label>
            <input id="project-agreedAmount" type="number" name="agreedAmount" required min="0" value={formData.agreedAmount} onChange={handleChange} placeholder="e.g. 20000" className="input-box" />
            {errors.agreedAmount && <p className="text-xs text-crimson mt-1">{errors.agreedAmount}</p>}
          </div>
          <div>
            <label htmlFor="project-budget" className="label-text">Estimated Budget (INR)</label>
            <input id="project-budget" type="number" name="budget" min="0" value={formData.budget} onChange={handleChange} placeholder="e.g. 25000" className="input-box" />
            {errors.budget && <p className="text-xs text-crimson mt-1">{errors.budget}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="project-startDate" className="label-text">Start Date</label>
            <input id="project-startDate" type="date" name="startDate" value={formData.startDate} onChange={handleChange} className="input-box" />
          </div>
          <div>
            <label htmlFor="project-deadline" className="label-text">
              Deadline <span className="text-crimson">*</span>
            </label>
            <input id="project-deadline" type="date" name="deadline" required value={formData.deadline} onChange={handleChange} className="input-box" />
            {errors.deadline && <p className="text-xs text-crimson mt-1">{errors.deadline}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="project-priority" className="label-text">Priority</label>
            <select id="project-priority" name="priority" value={formData.priority} onChange={handleChange} className="input-box">
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
            </select>
          </div>
          <div>
            <label htmlFor="project-status" className="label-text">Status</label>
            <select id="project-status" name="status" value={formData.status} onChange={handleChange} className="input-box">
              <option value="Planning">Planning</option>
              <option value="In Progress">In Progress</option>
              <option value="On Hold">On Hold</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="project-description" className="label-text">Description &amp; Scope</label>
          <textarea id="project-description" name="description" rows={4} value={formData.description} onChange={handleChange} placeholder="Project goals, milestones, and deliverables..." className="input-box" />
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-ivory-border">
          <Link href={backHref} className="btn-outline">Cancel</Link>
          <button type="submit" disabled={loading} className="btn-plum">
            <Save className="w-4 h-4 text-clay" />
            {loading ? "Saving..." : isEdit ? "Update Project" : "Create Project"}
          </button>
        </div>
      </form>
    </div>
  );
}
