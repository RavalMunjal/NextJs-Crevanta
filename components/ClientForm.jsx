"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import toast from "react-hot-toast";
import { Save, ArrowLeft } from "lucide-react";
import { isValidEmail, isValidPhone } from "@/lib/utils";

export default function ClientForm({ initialData = null, isEdit = false }) {
  const router = useRouter();
  const item = initialData || {};

  const [formData, setFormData] = useState({
    fullName: item.fullName || "",
    email: item.email || "",
    phone: item.phone || "",
    company: item.company || "",
    address: item.address || "",
    notes: item.notes || "",
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  function handleChange(e) {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    if (errors[name]) setErrors({ ...errors, [name]: "" });
  }

  function validateForm() {
    const newErrors = {};
    if (!formData.fullName.trim()) newErrors.fullName = "Full name is required";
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
      const url = isEdit ? `/api/clients/${item._id}` : "/api/clients";
      const method = isEdit ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const result = await res.json();
      if (!res.ok || !result.success) throw new Error(result.message || "Failed to save client");

      toast.success(isEdit ? "Client updated!" : "Client added!");
      router.push(isEdit ? `/clients/${item._id}` : "/clients");
      router.refresh();
    } catch (err) {
      toast.error(err.message || "Failed to save client");
    } finally {
      setLoading(false);
    }
  }

  const backHref = isEdit ? `/clients/${item._id}` : "/clients";

  return (
    <div className="max-w-2xl mx-auto card-box p-6 md:p-8">
      <div className="flex items-center justify-between pb-4 mb-6 border-b border-ivory-border">
        <div>
          <h2 className="font-heading text-xl font-bold text-plum">
            {isEdit ? "Edit Client Profile" : "Add New Client"}
          </h2>
          <p className="text-xs text-ink-muted mt-1">
            {isEdit ? "Update client details." : "Create a new client record in MongoDB."}
          </p>
        </div>
        <Link href={backHref} className="btn-outline">
          <ArrowLeft className="w-4 h-4" /> Back
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="client-fullName" className="label-text">
            Full Name <span className="text-crimson">*</span>
          </label>
          <input id="client-fullName" type="text" name="fullName" required value={formData.fullName} onChange={handleChange} placeholder="e.g. Aarav Sharma" className="input-box" />
          {errors.fullName && <p className="text-xs text-crimson mt-1">{errors.fullName}</p>}
        </div>

        <div>
          <label htmlFor="client-email" className="label-text">
            Email Address <span className="text-crimson">*</span>
          </label>
          <input id="client-email" type="email" name="email" required value={formData.email} onChange={handleChange} placeholder="aarav@company.com" className="input-box" />
          {errors.email && <p className="text-xs text-crimson mt-1">{errors.email}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="client-phone" className="label-text">Phone Number</label>
            <input id="client-phone" type="tel" name="phone" value={formData.phone} onChange={handleChange} placeholder="+91 98765 43210" className="input-box" />
            {errors.phone && <p className="text-xs text-crimson mt-1">{errors.phone}</p>}
          </div>
          <div>
            <label htmlFor="client-company" className="label-text">Company Name</label>
            <input id="client-company" type="text" name="company" value={formData.company} onChange={handleChange} placeholder="Studio / Company Name" className="input-box" />
          </div>
        </div>

        <div>
          <label htmlFor="client-address" className="label-text">Address</label>
          <textarea id="client-address" name="address" rows={2} value={formData.address} onChange={handleChange} placeholder="Billing address..." className="input-box" />
        </div>

        <div>
          <label htmlFor="client-notes" className="label-text">Notes</label>
          <textarea id="client-notes" name="notes" rows={3} value={formData.notes} onChange={handleChange} placeholder="Communication preferences or project notes..." className="input-box" />
        </div>

        <div className="flex justify-end gap-3 pt-4 border-t border-ivory-border">
          <Link href={backHref} className="btn-outline">Cancel</Link>
          <button type="submit" disabled={loading} className="btn-plum">
            <Save className="w-4 h-4 text-clay" />
            {loading ? "Saving..." : isEdit ? "Update Client" : "Save Client"}
          </button>
        </div>
      </form>
    </div>
  );
}
