"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { Save, ArrowLeft } from "lucide-react";
import { isValidEmail, isValidPhone } from "@/lib/utils";

const inputClass =
  "w-full px-3 py-2 text-sm rounded-lg border border-ivory-border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20 focus:border-plum";
const labelClass =
  "block text-xs font-semibold uppercase tracking-wider text-ink mb-1";

export default function ClientForm({ initialData = null, isEdit = false }) {
  const router = useRouter();

  const [formData, setFormData] = useState({
    fullName: initialData?.fullName || "",
    email: initialData?.email || "",
    phone: initialData?.phone || "",
    company: initialData?.company || "",
    address: initialData?.address || "",
    notes: initialData?.notes || "",
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  function handleChange(e) {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    if (errors[name]) {
      setErrors({ ...errors, [name]: "" });
    }
  }

  function validateForm() {
    const newErrors = {};
    if (!formData.fullName.trim()) {
      newErrors.fullName = "Full name is required";
    }
    if (!formData.email.trim()) {
      newErrors.email = "Email is required";
    } else if (!isValidEmail(formData.email)) {
      newErrors.email = "Please enter a valid email address";
    }
    if (!isValidPhone(formData.phone)) {
      newErrors.phone = "Phone number must contain 7 to 15 digits";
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
      const url = isEdit ? `/api/clients/${initialData._id}` : "/api/clients";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || "Failed to save client");
      }

      toast.success(isEdit ? "Client updated!" : "Client added!");
      router.push(isEdit ? `/clients/${initialData._id}` : "/clients");
      router.refresh();
    } catch (err) {
      toast.error(err.message || "Failed to save client");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-xl border border-ivory-border card-shadow p-6 md:p-8">
      <div className="flex items-center justify-between pb-4 mb-6 border-b border-ivory-border">
        <div>
          <h2 className="font-heading text-xl font-bold text-plum">
            {isEdit ? "Edit Client Profile" : "Add New Client"}
          </h2>
          <p className="text-xs text-ink-muted mt-1">
            {isEdit ? "Update client details." : "Create a new client record in MongoDB."}
          </p>
        </div>

        <Link
          href={isEdit ? `/clients/${initialData._id}` : "/clients"}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg text-ink-muted hover:text-ink hover:bg-ivory-hover"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="client-fullName" className={labelClass}>
            Full Name <span className="text-crimson">*</span>
          </label>
          <input
            id="client-fullName"
            type="text"
            name="fullName"
            required
            value={formData.fullName}
            onChange={handleChange}
            placeholder="e.g. Aarav Sharma"
            className={inputClass}
          />
          {errors.fullName && <p className="text-xs text-crimson mt-1">{errors.fullName}</p>}
        </div>

        <div>
          <label htmlFor="client-email" className={labelClass}>
            Email Address <span className="text-crimson">*</span>
          </label>
          <input
            id="client-email"
            type="email"
            name="email"
            required
            value={formData.email}
            onChange={handleChange}
            placeholder="aarav@company.com"
            className={inputClass}
          />
          {errors.email && <p className="text-xs text-crimson mt-1">{errors.email}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="client-phone" className={labelClass}>
              Phone Number
            </label>
            <input
              id="client-phone"
              type="tel"
              name="phone"
              value={formData.phone}
              onChange={handleChange}
              placeholder="+91 98765 43210"
              className={inputClass}
            />
            {errors.phone && <p className="text-xs text-crimson mt-1">{errors.phone}</p>}
          </div>

          <div>
            <label htmlFor="client-company" className={labelClass}>
              Company Name
            </label>
            <input
              id="client-company"
              type="text"
              name="company"
              value={formData.company}
              onChange={handleChange}
              placeholder="Studio / Company Name"
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="client-address" className={labelClass}>
            Address
          </label>
          <textarea
            id="client-address"
            name="address"
            rows={2}
            value={formData.address}
            onChange={handleChange}
            placeholder="Billing address..."
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="client-notes" className={labelClass}>
            Notes
          </label>
          <textarea
            id="client-notes"
            name="notes"
            rows={3}
            value={formData.notes}
            onChange={handleChange}
            placeholder="Communication preferences or project notes..."
            className={inputClass}
          />
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-ivory-border">
          <Link
            href={isEdit ? `/clients/${initialData._id}` : "/clients"}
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
            <span>{loading ? "Saving..." : isEdit ? "Update Client" : "Save Client"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
