"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { Save, ArrowLeft, Building2, User, Mail, Phone, MapPin, FileText } from "lucide-react";
import Link from "next/link";
import { isValidEmail, isValidPhone } from "@/lib/utils";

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
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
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
      toast.error("Please correct the form errors");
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
        throw new Error(result.message || "Something went wrong");
      }

      toast.success(isEdit ? "Client updated successfully!" : "Client added successfully!");
      router.push(isEdit ? `/clients/${initialData._id}` : "/clients");
      router.refresh();
    } catch (err) {
      console.error("Client form error:", err);
      toast.error(err.message || "Failed to save client");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto bg-white rounded-xl border border-ivory-border card-shadow p-6 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-5 mb-6 border-b border-ivory-border">
        <div>
          <h2 className="font-heading text-xl font-bold text-plum">
            {isEdit ? "Edit Client Profile" : "Add New Client"}
          </h2>
          <p className="text-xs text-ink-muted mt-1">
            {isEdit
              ? "Update client contact details and business information."
              : "Register a new client to associate with freelance projects."}
          </p>
        </div>

        <Link
          href={isEdit ? `/clients/${initialData._id}` : "/clients"}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg text-ink-muted hover:text-ink hover:bg-ivory-hover transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back</span>
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Full Name */}
        <div>
          <label
            htmlFor="client-fullName"
            className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1.5"
          >
            Full Name <span className="text-crimson">*</span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
              <User className="w-4 h-4" />
            </div>
            <input
              id="client-fullName"
              type="text"
              name="fullName"
              required
              value={formData.fullName}
              onChange={handleChange}
              placeholder="e.g. Aarav Sharma"
              className={`w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/30 focus:border-plum ${
                errors.fullName ? "border-crimson" : "border-ivory-border"
              }`}
            />
          </div>
          {errors.fullName && (
            <p className="text-xs text-crimson mt-1">{errors.fullName}</p>
          )}
        </div>

        {/* Email */}
        <div>
          <label
            htmlFor="client-email"
            className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1.5"
          >
            Email Address <span className="text-crimson">*</span>
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
              <Mail className="w-4 h-4" />
            </div>
            <input
              id="client-email"
              type="email"
              name="email"
              required
              value={formData.email}
              onChange={handleChange}
              placeholder="aarav@company.com"
              className={`w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/30 focus:border-plum ${
                errors.email ? "border-crimson" : "border-ivory-border"
              }`}
            />
          </div>
          {errors.email && (
            <p className="text-xs text-crimson mt-1">{errors.email}</p>
          )}
        </div>

        {/* Phone & Company */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="client-phone"
              className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1.5"
            >
              Phone Number
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
                <Phone className="w-4 h-4" />
              </div>
              <input
                id="client-phone"
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="+91 98765 43210"
                className={`w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/30 focus:border-plum ${
                  errors.phone ? "border-crimson" : "border-ivory-border"
                }`}
              />
            </div>
            {errors.phone && (
              <p className="text-xs text-crimson mt-1">{errors.phone}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="client-company"
              className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1.5"
            >
              Company Name
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
                <Building2 className="w-4 h-4" />
              </div>
              <input
                id="client-company"
                type="text"
                name="company"
                value={formData.company}
                onChange={handleChange}
                placeholder="Studio / Company Name"
                className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-ivory-border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/30 focus:border-plum"
              />
            </div>
          </div>
        </div>

        {/* Address */}
        <div>
          <label
            htmlFor="client-address"
            className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1.5"
          >
            Billing Address
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 pt-3 pointer-events-none text-ink-muted">
              <MapPin className="w-4 h-4" />
            </div>
            <textarea
              id="client-address"
              name="address"
              rows={2}
              value={formData.address}
              onChange={handleChange}
              placeholder="Full mailing or invoice address..."
              className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-ivory-border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/30 focus:border-plum"
            />
          </div>
        </div>

        {/* Notes */}
        <div>
          <label
            htmlFor="client-notes"
            className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1.5"
          >
            Client Notes
          </label>
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 pt-3 pointer-events-none text-ink-muted">
              <FileText className="w-4 h-4" />
            </div>
            <textarea
              id="client-notes"
              name="notes"
              rows={3}
              value={formData.notes}
              onChange={handleChange}
              placeholder="Communication preferences, scope notes, retainer details..."
              className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border border-ivory-border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/30 focus:border-plum"
            />
          </div>
        </div>

        {/* Buttons */}
        <div className="flex items-center justify-end gap-3 pt-4 border-t border-ivory-border">
          <Link
            href={isEdit ? `/clients/${initialData._id}` : "/clients"}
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
            <span>{isEdit ? "Update Client" : "Save Client"}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
