"use client";

import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { Save, X, CreditCard, Briefcase, IndianRupee, Hash } from "lucide-react";
import { formatDateForInput } from "@/lib/utils";
import { paiseToRupees, formatINR } from "@/lib/calculations";

export default function PaymentForm({
  isOpen,
  onClose,
  onSuccess,
  initialData = null,
  preselectedProjectId = "",
}) {
  const isEdit = Boolean(initialData);

  const [projects, setProjects] = useState([]);
  const [selectedProjectInfo, setSelectedProjectInfo] = useState(null);
  const [loadingProjects, setLoadingProjects] = useState(true);

  const [formData, setFormData] = useState({
    project: initialData?.project?._id || initialData?.project || preselectedProjectId || "",
    amount: initialData?.amount ? paiseToRupees(initialData.amount) : "",
    paymentDate: initialData?.paymentDate
      ? formatDateForInput(initialData.paymentDate)
      : formatDateForInput(new Date()),
    paymentType: initialData?.paymentType || "Partial",
    paymentMethod: initialData?.paymentMethod || "UPI",
    referenceNumber: initialData?.referenceNumber || "",
    notes: initialData?.notes || "",
  });

  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (isOpen) {
      setFormData({
        project: initialData?.project?._id || initialData?.project || preselectedProjectId || "",
        amount: initialData?.amount ? paiseToRupees(initialData.amount) : "",
        paymentDate: initialData?.paymentDate
          ? formatDateForInput(initialData.paymentDate)
          : formatDateForInput(new Date()),
        paymentType: initialData?.paymentType || "Partial",
        paymentMethod: initialData?.paymentMethod || "UPI",
        referenceNumber: initialData?.referenceNumber || "",
        notes: initialData?.notes || "",
      });
      setErrors({});
    }
  }, [isOpen, initialData, preselectedProjectId]);

  useEffect(() => {
    async function loadProjects() {
      try {
        const res = await fetch("/api/projects");
        const result = await res.json();
        if (result.success) setProjects(result.data || []);
      } catch (err) {
        console.error("Failed to load projects for payment:", err);
      } finally {
        setLoadingProjects(false);
      }
    }
    if (isOpen) {
      loadProjects();
    }
  }, [isOpen]);

  useEffect(() => {
    async function fetchProjectBalance(projId) {
      if (!projId) {
        setSelectedProjectInfo(null);
        return;
      }
      try {
        const res = await fetch(`/api/projects/${projId}`);
        const result = await res.json();
        if (result.success) {
          setSelectedProjectInfo(result.data);
        }
      } catch (err) {
        console.error("Error fetching project balance:", err);
      }
    }

    if (isOpen && formData.project) {
      fetchProjectBalance(formData.project);
    } else if (!formData.project) {
      setSelectedProjectInfo(null);
    }
  }, [isOpen, formData.project]);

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
    if (!formData.project) {
      newErrors.project = "Please select a project";
    }

    const amt = Number(formData.amount);
    if (!formData.amount || isNaN(amt) || amt <= 0) {
      newErrors.amount = "Enter a valid positive payment amount";
    } else if (selectedProjectInfo && !isEdit) {
      const outstandingRupees = paiseToRupees(
        selectedProjectInfo.financialSummary?.outstanding || 0
      );
      if (amt > outstandingRupees) {
        newErrors.amount = `Amount cannot exceed outstanding balance (${formatINR(
          selectedProjectInfo.financialSummary?.outstanding || 0
        )})`;
      }
    }

    if (!formData.paymentDate) {
      newErrors.paymentDate = "Payment date is required";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (loading) return;

    if (!validateForm()) {
      toast.error("Please correct the payment errors");
      return;
    }

    setLoading(true);

    try {
      const url = isEdit ? `/api/payments/${initialData._id}` : "/api/payments";
      const method = isEdit ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          amount: Number(formData.amount),
        }),
      });

      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || "Failed to record payment");
      }

      toast.success(isEdit ? "Payment updated!" : "Payment recorded successfully!");
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      console.error("Payment submit error:", err);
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
          aria-label="Close payment form"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-ivory-hover transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-ivory-border">
          <div className="p-2 rounded-lg bg-sage-light text-sage">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-heading text-lg font-bold text-plum">
              {isEdit ? "Edit Payment Record" : "Record Client Payment"}
            </h3>
            <p className="text-xs text-ink-muted">
              Record manual payments for advance, partial, or final settlements.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Associated Project */}
          <div>
            <label
              htmlFor="payment-project"
              className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1"
            >
              Project <span className="text-crimson">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
                <Briefcase className="w-4 h-4" />
              </div>
              <select
                id="payment-project"
                name="project"
                required
                value={formData.project}
                onChange={handleChange}
                disabled={loadingProjects || isEdit || Boolean(preselectedProjectId)}
                className={`w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20 ${
                  errors.project ? "border-crimson" : "border-ivory-border"
                }`}
              >
                <option value="">-- Select Project --</option>
                {projects.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.title} {p.client ? `(${p.client.fullName})` : ""}
                  </option>
                ))}
              </select>
            </div>
            {errors.project && <p className="text-xs text-crimson mt-1">{errors.project}</p>}

            {selectedProjectInfo && (
              <div className="mt-2 p-2.5 bg-ivory rounded-lg border border-ivory-border text-xs flex flex-wrap items-center justify-between gap-2">
                <span>
                  Agreed:{" "}
                  <strong>
                    {formatINR(selectedProjectInfo.project?.agreedAmount || 0)}
                  </strong>
                </span>
                <span>
                  Paid:{" "}
                  <strong className="text-sage">
                    {formatINR(selectedProjectInfo.financialSummary?.totalPaid || 0)}
                  </strong>
                </span>
                <span>
                  Due:{" "}
                  <strong className="text-crimson">
                    {formatINR(selectedProjectInfo.financialSummary?.outstanding || 0)}
                  </strong>
                </span>
              </div>
            )}
          </div>

          {/* Amount & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="payment-amount"
                className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1"
              >
                Amount (INR ₹) <span className="text-crimson">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
                  <IndianRupee className="w-4 h-4" />
                </div>
                <input
                  id="payment-amount"
                  type="number"
                  name="amount"
                  required
                  value={formData.amount}
                  onChange={handleChange}
                  min="1"
                  step="1"
                  placeholder="e.g. 5000"
                  className={`w-full pl-9 pr-3 py-2.5 text-sm rounded-lg border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20 ${
                    errors.amount ? "border-crimson" : "border-ivory-border"
                  }`}
                />
              </div>
              {errors.amount && <p className="text-xs text-crimson mt-1">{errors.amount}</p>}
            </div>

            <div>
              <label
                htmlFor="payment-date"
                className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1"
              >
                Payment Date <span className="text-crimson">*</span>
              </label>
              <input
                id="payment-date"
                type="date"
                name="paymentDate"
                required
                value={formData.paymentDate}
                onChange={handleChange}
                className="w-full px-3 py-2.5 text-sm rounded-lg border border-ivory-border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20"
              />
              {errors.paymentDate && (
                <p className="text-xs text-crimson mt-1">{errors.paymentDate}</p>
              )}
            </div>
          </div>

          {/* Type & Method */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="payment-type"
                className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1"
              >
                Payment Type
              </label>
              <select
                id="payment-type"
                name="paymentType"
                value={formData.paymentType}
                onChange={handleChange}
                className="w-full px-3 py-2.5 text-sm rounded-lg border border-ivory-border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20"
              >
                <option value="Advance">Advance Payment</option>
                <option value="Partial">Partial Payment</option>
                <option value="Final">Final Settlement</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="payment-method"
                className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1"
              >
                Payment Method
              </label>
              <select
                id="payment-method"
                name="paymentMethod"
                value={formData.paymentMethod}
                onChange={handleChange}
                className="w-full px-3 py-2.5 text-sm rounded-lg border border-ivory-border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20"
              >
                <option value="UPI">UPI</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cash">Cash</option>
                <option value="Card">Card</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          {/* Reference Number */}
          <div>
            <label
              htmlFor="payment-ref"
              className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1"
            >
              Reference Number (UTR / Receipt ID)
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-ink-muted">
                <Hash className="w-4 h-4" />
              </div>
              <input
                id="payment-ref"
                type="text"
                name="referenceNumber"
                value={formData.referenceNumber}
                onChange={handleChange}
                placeholder="e.g. UPI/123456789"
                className="w-full pl-9 pr-3 py-2.5 text-sm font-mono rounded-lg border border-ivory-border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label
              htmlFor="payment-notes"
              className="block text-xs font-semibold uppercase tracking-wider text-ink mb-1"
            >
              Notes
            </label>
            <textarea
              id="payment-notes"
              name="notes"
              rows={2}
              value={formData.notes}
              onChange={handleChange}
              placeholder="Payment milestone or clearance remarks..."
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
              <span>{isEdit ? "Update Payment" : "Record Payment"}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
