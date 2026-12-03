"use client";

import { useState, useEffect, useCallback } from "react";
import toast from "react-hot-toast";
import {
  CreditCard,
  Plus,
  Search,
  Download,
  Edit,
  Trash2,
} from "lucide-react";
import Loading from "@/components/Loading";
import ErrorState from "@/components/ErrorState";
import EmptyState from "@/components/EmptyState";
import ConfirmDialog from "@/components/ConfirmDialog";
import PaymentForm from "@/components/PaymentForm";
import { formatDate } from "@/lib/utils";
import { formatINR } from "@/lib/calculations";
import { generatePaymentReceiptPDF } from "@/lib/pdfReceipt";

export default function PaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [projects, setProjects] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");

  // Search & Filters
  const [search, setSearch] = useState("");
  const [selectedProject, setSelectedProject] = useState("");
  const [selectedClient, setSelectedClient] = useState("");
  const [selectedMethod, setSelectedMethod] = useState("");
  const [selectedType, setSelectedType] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const getPayments = useCallback(async () => {
    try {
      setLoading(true);
      setApiError("");
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (selectedProject) params.set("project", selectedProject);
      if (selectedClient) params.set("client", selectedClient);
      if (selectedMethod) params.set("method", selectedMethod);
      if (selectedType) params.set("type", selectedType);
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);

      const res = await fetch(`/api/payments?${params.toString()}`);
      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || "Failed to load payments");
      }

      setPayments(result.data || []);
    } catch (err) {
      console.error("Fetch payments error:", err);
      const message = err.message || "Could not connect to database";
      setApiError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [
    search,
    selectedProject,
    selectedClient,
    selectedMethod,
    selectedType,
    startDate,
    endDate,
  ]);

  useEffect(() => {
    async function loadFilterData() {
      try {
        const [projRes, clientRes] = await Promise.all([
          fetch("/api/projects"),
          fetch("/api/clients"),
        ]);
        const projData = await projRes.json();
        const clientData = await clientRes.json();

        if (projData.success) setProjects(projData.data || []);
        if (clientData.success) setClients(clientData.data || []);
      } catch (err) {
        console.error("Filter loading error:", err);
      }
    }
    loadFilterData();
  }, []);

  useEffect(() => {
    getPayments();
  }, [getPayments]);

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;

    try {
      setIsDeleting(true);
      const res = await fetch(`/api/payments/${deleteTarget._id}`, {
        method: "DELETE",
      });
      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || "Failed to delete payment");
      }

      toast.success("Payment deleted and balance restored");
      setPayments((prev) => prev.filter((p) => p._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (err) {
      console.error("Delete payment error:", err);
      toast.error(err.message || "Could not delete payment");
    } finally {
      setIsDeleting(false);
    }
  }

  const totalCollectedPaise = payments.reduce(
    (sum, p) => sum + (Number(p.amount) || 0),
    0
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-ivory-border">
        <div>
          <h1 className="font-heading text-2xl sm:text-[30px] font-bold text-plum tracking-tight">
            Payments &amp; Ledger
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted mt-1">
            Record advance, partial, and final settlements with instant receipt PDFs.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingPayment(null);
            setIsModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-plum text-white hover:bg-plum-light transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4 text-clay" />
          <span>Record Payment</span>
        </button>
      </div>

      {/* Summary KPI Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="p-4 bg-white rounded-xl border border-ivory-border card-shadow">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1">
            Collected Revenue (Filtered)
          </p>
          <p className="font-heading text-2xl font-bold text-sage">
            {formatINR(totalCollectedPaise)}
          </p>
          <span className="text-[11px] text-ink-muted mt-1 block">
            Across {payments.length} recorded transaction(s)
          </span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-ivory-border card-shadow">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1">
            Projects With Payments
          </p>
          <p className="font-heading text-2xl font-bold text-ink">
            {new Set(payments.map((p) => p.project?._id || p.project)).size}
          </p>
          <span className="text-[11px] text-ink-muted mt-1 block">
            Active revenue contracts
          </span>
        </div>

        <div className="p-4 bg-white rounded-xl border border-ivory-border card-shadow">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1">
            Payment Methods Used
          </p>
          <p className="font-heading text-2xl font-bold text-ink">
            {new Set(payments.map((p) => p.paymentMethod)).size}
          </p>
          <span className="text-[11px] text-ink-muted mt-1 block">
            UPI, Bank Transfer, Cash, Card
          </span>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-ivory-border card-shadow space-y-3">
        <div className="relative w-full">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search payments by reference number, project, client, or notes..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-ivory-border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-2 border-t border-ivory-border">
          <select
            value={selectedProject}
            onChange={(e) => setSelectedProject(e.target.value)}
            aria-label="Filter by project"
            className="px-2.5 py-2 text-xs rounded-lg border border-ivory-border bg-ivory/40 text-ink focus:outline-none focus:ring-2 focus:ring-plum/20"
          >
            <option value="">All Projects</option>
            {projects.map((p) => (
              <option key={p._id} value={p._id}>
                {p.title}
              </option>
            ))}
          </select>

          <select
            value={selectedClient}
            onChange={(e) => setSelectedClient(e.target.value)}
            aria-label="Filter by client"
            className="px-2.5 py-2 text-xs rounded-lg border border-ivory-border bg-ivory/40 text-ink focus:outline-none focus:ring-2 focus:ring-plum/20"
          >
            <option value="">All Clients</option>
            {clients.map((c) => (
              <option key={c._id} value={c._id}>
                {c.fullName}
              </option>
            ))}
          </select>

          <select
            value={selectedMethod}
            onChange={(e) => setSelectedMethod(e.target.value)}
            aria-label="Filter by payment method"
            className="px-2.5 py-2 text-xs rounded-lg border border-ivory-border bg-ivory/40 text-ink focus:outline-none focus:ring-2 focus:ring-plum/20"
          >
            <option value="">All Methods</option>
            <option value="UPI">UPI</option>
            <option value="Bank Transfer">Bank Transfer</option>
            <option value="Cash">Cash</option>
            <option value="Card">Card</option>
            <option value="Other">Other</option>
          </select>

          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            aria-label="Filter by payment type"
            className="px-2.5 py-2 text-xs rounded-lg border border-ivory-border bg-ivory/40 text-ink focus:outline-none focus:ring-2 focus:ring-plum/20"
          >
            <option value="">All Types</option>
            <option value="Advance">Advance</option>
            <option value="Partial">Partial</option>
            <option value="Final">Final</option>
          </select>

          <input
            type="date"
            aria-label="Start date filter"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-ivory-border bg-ivory/40 text-ink focus:outline-none focus:ring-2 focus:ring-plum/20"
          />

          <input
            type="date"
            aria-label="End date filter"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-ivory-border bg-ivory/40 text-ink focus:outline-none focus:ring-2 focus:ring-plum/20"
          />
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <Loading message="Loading payment ledger..." />
      ) : apiError ? (
        <ErrorState
          title="Unable to Load Payments"
          message={apiError}
          onRetry={getPayments}
        />
      ) : payments.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No payments recorded yet."
          description="Record your first payment to track earnings, update balances, and download receipts."
          actionText="Record Payment"
          onAction={() => {
            setEditingPayment(null);
            setIsModalOpen(true);
          }}
        />
      ) : (
        <div className="bg-white rounded-xl border border-ivory-border card-shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-ivory border-b border-ivory-border text-xs uppercase font-semibold text-ink-muted">
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Project &amp; Client</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Type</th>
                  <th className="py-3 px-4">Method</th>
                  <th className="py-3 px-4">Ref Number</th>
                  <th className="py-3 px-4">Notes</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ivory-border">
                {payments.map((pmt) => (
                  <tr key={pmt._id} className="hover:bg-ivory-hover/60 transition-colors">
                    <td className="py-3.5 px-4 text-xs text-ink-muted whitespace-nowrap">
                      {formatDate(pmt.paymentDate)}
                    </td>

                    <td className="py-3.5 px-4">
                      <div>
                        <p className="font-semibold text-ink">
                          {pmt.project?.title || "Project"}
                        </p>
                        <p className="text-xs text-ink-muted">
                          {pmt.project?.client?.fullName || "Client"}
                        </p>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-bold text-sage whitespace-nowrap">
                      {formatINR(pmt.amount)}
                    </td>

                    <td className="py-3.5 px-4 text-xs">
                      <span className="px-2 py-0.5 rounded-full bg-ivory font-medium border border-ivory-border">
                        {pmt.paymentType}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-xs text-ink font-medium">
                      {pmt.paymentMethod}
                    </td>

                    <td className="py-3.5 px-4 text-xs font-mono text-ink-muted">
                      {pmt.referenceNumber || "-"}
                    </td>

                    <td className="py-3.5 px-4 text-xs text-ink-muted max-w-xs truncate">
                      {pmt.notes || "-"}
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => generatePaymentReceiptPDF(pmt)}
                          title="Download PDF Receipt"
                          className="p-1.5 rounded-lg text-plum hover:bg-plum/10 transition-colors"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingPayment(pmt);
                            setIsModalOpen(true);
                          }}
                          title="Edit Payment"
                          className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-ivory-hover"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeleteTarget(pmt)}
                          title="Delete Payment"
                          className="p-1.5 rounded-lg text-crimson hover:bg-crimson-light"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <PaymentForm
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingPayment(null);
        }}
        onSuccess={getPayments}
        initialData={editingPayment}
      />

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Payment Record?"
        message={`Are you sure you want to delete this payment of ${formatINR(
          deleteTarget?.amount || 0
        )}? The project's outstanding balance will recalculate automatically.`}
        confirmText="Confirm Delete"
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
