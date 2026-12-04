"use client";

import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { Save, X } from "lucide-react";
import { formatDateForInput } from "@/lib/utils";
import { paiseToRupees, formatINR } from "@/lib/calculations";

export default function PaymentForm({ isOpen, onClose, onSuccess, initialData = null, preselectedProjectId = "" }) {
  const isEdit = Boolean(initialData);
  const [projects, setProjects] = useState([]);
  const [projectBalance, setProjectBalance] = useState(null);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const [formData, setFormData] = useState({
    project: "",
    amount: "",
    paymentDate: formatDateForInput(new Date()),
    paymentType: "Partial",
    paymentMethod: "UPI",
    referenceNumber: "",
    notes: "",
  });

  useEffect(() => {
    if (!isOpen) return;

    const item = initialData || {};
    const projectId = item.project && item.project._id ? item.project._id : item.project || preselectedProjectId || "";

    setFormData({
      project: projectId,
      amount: item.amount ? paiseToRupees(item.amount) : "",
      paymentDate: item.paymentDate ? formatDateForInput(item.paymentDate) : formatDateForInput(new Date()),
      paymentType: item.paymentType || "Partial",
      paymentMethod: item.paymentMethod || "UPI",
      referenceNumber: item.referenceNumber || "",
      notes: item.notes || "",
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

  useEffect(() => {
    if (!isOpen || !formData.project) {
      setProjectBalance(null);
      return;
    }

    async function loadBalance() {
      try {
        const res = await fetch(`/api/projects/${formData.project}`);
        const result = await res.json();
        if (result.success) setProjectBalance(result.data.financialSummary);
      } catch (err) {
        console.error("Failed to load project balance:", err);
      }
    }
    loadBalance();
  }, [isOpen, formData.project]);

  if (!isOpen) return null;

  function handleChange(e) {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    if (errors[name]) setErrors({ ...errors, [name]: "" });
  }

  function validateForm() {
    const newErrors = {};
    if (!formData.project) newErrors.project = "Please select a project";

    const amountNum = Number(formData.amount);
    if (!formData.amount || isNaN(amountNum) || amountNum <= 0) {
      newErrors.amount = "Enter a positive payment amount";
    } else if (projectBalance && !isEdit && amountNum > paiseToRupees(projectBalance.outstanding)) {
      newErrors.amount = `Exceeds remaining balance (${formatINR(projectBalance.outstanding)})`;
    }

    if (!formData.paymentDate) newErrors.paymentDate = "Payment date is required";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (loading) return;
    if (!validateForm()) {
      toast.error("Please fix the payment errors");
      return;
    }

    setLoading(true);
    try {
      const url = isEdit ? `/api/payments/${initialData._id}` : "/api/payments";
      const method = isEdit ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, amount: Number(formData.amount) }),
      });
      const result = await res.json();
      if (!res.ok || !result.success) throw new Error(result.message || "Failed to save payment");

      toast.success(isEdit ? "Payment updated!" : "Payment recorded!");
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      toast.error(err.message || "Failed to save payment");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50">
      <div className="relative w-full max-w-lg card-box p-6 max-h-[92vh] overflow-y-auto shadow-xl">
        <button type="button" onClick={onClose} aria-label="Close modal" className="absolute top-4 right-4 p-1.5 rounded-lg text-ink-muted hover:bg-ivory-hover">
          <X className="w-5 h-5" />
        </button>

        <h3 className="font-heading text-lg font-bold text-plum mb-4">
          {isEdit ? "Edit Payment" : "Record Client Payment"}
        </h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="pay-project" className="label-text">Project <span className="text-crimson">*</span></label>
            <select id="pay-project" name="project" required value={formData.project} onChange={handleChange} disabled={isEdit || Boolean(preselectedProjectId)} className="input-box">
              <option value="">-- Select Project --</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>{p.title} {p.client ? `(${p.client.fullName})` : ""}</option>
              ))}
            </select>
            {errors.project && <p className="text-xs text-crimson mt-1">{errors.project}</p>}

            {projectBalance && (
              <div className="mt-2 p-2.5 bg-ivory rounded-lg border border-ivory-border text-xs flex flex-wrap justify-between gap-2">
                <span>Agreed: <strong>{formatINR(projectBalance.agreedAmount)}</strong></span>
                <span>Paid: <strong className="text-sage">{formatINR(projectBalance.totalPaid)}</strong></span>
                <span>Due: <strong className="text-crimson">{formatINR(projectBalance.outstanding)}</strong></span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="pay-amount" className="label-text">Amount (INR) <span className="text-crimson">*</span></label>
              <input id="pay-amount" type="number" name="amount" required min="1" value={formData.amount} onChange={handleChange} placeholder="e.g. 5000" className="input-box" />
              {errors.amount && <p className="text-xs text-crimson mt-1">{errors.amount}</p>}
            </div>
            <div>
              <label htmlFor="pay-date" className="label-text">Payment Date <span className="text-crimson">*</span></label>
              <input id="pay-date" type="date" name="paymentDate" required value={formData.paymentDate} onChange={handleChange} className="input-box" />
              {errors.paymentDate && <p className="text-xs text-crimson mt-1">{errors.paymentDate}</p>}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="pay-type" className="label-text">Payment Type</label>
              <select id="pay-type" name="paymentType" value={formData.paymentType} onChange={handleChange} className="input-box">
                <option value="Advance">Advance</option>
                <option value="Partial">Partial</option>
                <option value="Final">Final</option>
              </select>
            </div>
            <div>
              <label htmlFor="pay-method" className="label-text">Payment Method</label>
              <select id="pay-method" name="paymentMethod" value={formData.paymentMethod} onChange={handleChange} className="input-box">
                <option value="UPI">UPI</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cash">Cash</option>
                <option value="Card">Card</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="pay-ref" className="label-text">Reference Number</label>
            <input id="pay-ref" type="text" name="referenceNumber" value={formData.referenceNumber} onChange={handleChange} placeholder="e.g. UPI/123456" className="input-box font-mono" />
          </div>

          <div>
            <label htmlFor="pay-notes" className="label-text">Notes</label>
            <textarea id="pay-notes" name="notes" rows={2} value={formData.notes} onChange={handleChange} placeholder="Optional payment note..." className="input-box" />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-ivory-border">
            <button type="button" onClick={onClose} className="btn-outline">Cancel</button>
            <button type="submit" disabled={loading} className="btn-plum">
              <Save className="w-4 h-4 text-clay" />
              {loading ? "Saving..." : isEdit ? "Update Payment" : "Record Payment"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
