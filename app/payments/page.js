"use client";

import { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { CreditCard, Plus, Search, Download, Edit, Trash2 } from "lucide-react";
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
  const [reloadCount, setReloadCount] = useState(0);

  const [search, setSearch] = useState("");
  const [selectedProject, setSelectedProject] = useState("");
  const [selectedClient, setSelectedClient] = useState("");
  const [selectedMethod, setSelectedMethod] = useState("");
  const [selectedType, setSelectedType] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    async function loadOptions() {
      try {
        const projRes = await fetch("/api/projects");
        const projData = await projRes.json();
        if (projData.success) setProjects(projData.data || []);

        const clientRes = await fetch("/api/clients");
        const clientData = await clientRes.json();
        if (clientData.success) setClients(clientData.data || []);
      } catch (err) {
        console.error("Failed to load filter options:", err);
      }
    }
    loadOptions();
  }, []);

  useEffect(() => {
    async function loadPayments() {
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
        if (!res.ok || !result.success) throw new Error(result.message);
        setPayments(result.data || []);
      } catch (err) {
        const message = err.message || "Could not connect to database";
        setApiError(message);
        toast.error(message);
      } finally {
        setLoading(false);
      }
    }
    loadPayments();
  }, [search, selectedProject, selectedClient, selectedMethod, selectedType, startDate, endDate, reloadCount]);

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    try {
      setIsDeleting(true);
      const res = await fetch(`/api/payments/${deleteTarget._id}`, { method: "DELETE" });
      const result = await res.json();
      if (!res.ok || !result.success) throw new Error(result.message);
      toast.success("Payment deleted and balance updated");
      setDeleteTarget(null);
      setReloadCount((c) => c + 1);
    } catch (err) {
      toast.error(err.message || "Could not delete payment");
    } finally {
      setIsDeleting(false);
    }
  }

  let totalCollectedPaise = 0;
  for (const pmt of payments) {
    totalCollectedPaise += Number(pmt.amount) || 0;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-ivory-border">
        <div>
          <h1 className="font-heading text-2xl sm:text-[30px] font-bold text-plum">Payments &amp; Ledger</h1>
          <p className="text-xs sm:text-sm text-ink-muted mt-1">Record manual payments, monitor balances, and download receipt PDFs.</p>
        </div>
        <button type="button" onClick={() => { setEditingPayment(null); setIsModalOpen(true); }} className="btn-plum">
          <Plus className="w-4 h-4 text-clay" /> Record Payment
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="card-box p-4">
          <p className="text-xs font-semibold uppercase text-ink-muted">Total Collected (Filtered)</p>
          <p className="font-heading text-2xl font-bold text-sage">{formatINR(totalCollectedPaise)}</p>
        </div>
        <div className="card-box p-4">
          <p className="text-xs font-semibold uppercase text-ink-muted">Transactions Recorded</p>
          <p className="font-heading text-2xl font-bold text-ink">{payments.length}</p>
        </div>
      </div>

      <div className="card-box p-4 space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input type="text" placeholder="Search by reference, project, client, or notes..." value={search} onChange={(e) => setSearch(e.target.value)} className="input-box pl-9" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-2 border-t border-ivory-border">
          <select value={selectedProject} onChange={(e) => setSelectedProject(e.target.value)} className="input-box text-xs">
            <option value="">All Projects</option>
            {projects.map((p) => <option key={p._id} value={p._id}>{p.title}</option>)}
          </select>
          <select value={selectedClient} onChange={(e) => setSelectedClient(e.target.value)} className="input-box text-xs">
            <option value="">All Clients</option>
            {clients.map((c) => <option key={c._id} value={c._id}>{c.fullName}</option>)}
          </select>
          <select value={selectedMethod} onChange={(e) => setSelectedMethod(e.target.value)} className="input-box text-xs">
            <option value="">All Methods</option>
            <option value="UPI">UPI</option>
            <option value="Bank Transfer">Bank Transfer</option>
            <option value="Cash">Cash</option>
            <option value="Card">Card</option>
            <option value="Other">Other</option>
          </select>
          <select value={selectedType} onChange={(e) => setSelectedType(e.target.value)} className="input-box text-xs">
            <option value="">All Types</option>
            <option value="Advance">Advance</option>
            <option value="Partial">Partial</option>
            <option value="Final">Final</option>
          </select>
          <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="input-box text-xs" />
          <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="input-box text-xs" />
        </div>
      </div>

      {loading ? (
        <Loading message="Loading payments..." />
      ) : apiError ? (
        <ErrorState title="Unable to Load Payments" message={apiError} onRetry={() => setReloadCount((c) => c + 1)} />
      ) : payments.length === 0 ? (
        <EmptyState icon={CreditCard} title="No payments recorded yet." description="Record a payment manually to update project balances and download receipts." actionText="Record Payment" onAction={() => { setEditingPayment(null); setIsModalOpen(true); }} />
      ) : (
        <div className="table-box">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="table-head">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Project &amp; Client</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Method</th>
                <th className="py-3 px-4">Ref No.</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-border">
              {payments.map((pmt) => {
                const proj = pmt.project || {};
                const clientName = proj.client && proj.client.fullName ? proj.client.fullName : "Client";
                return (
                  <tr key={pmt._id} className="hover:bg-ivory-hover/60">
                    <td className="py-3.5 px-4 text-xs text-ink-muted whitespace-nowrap">{formatDate(pmt.paymentDate)}</td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-ink">{proj.title || "Project"}</p>
                      <p className="text-xs text-ink-muted">{clientName}</p>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-sage">{formatINR(pmt.amount)}</td>
                    <td className="py-3.5 px-4 text-xs">{pmt.paymentType}</td>
                    <td className="py-3.5 px-4 text-xs">{pmt.paymentMethod}</td>
                    <td className="py-3.5 px-4 text-xs font-mono text-ink-muted">{pmt.referenceNumber || "-"}</td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <button type="button" onClick={() => generatePaymentReceiptPDF(pmt)} title="Download Receipt PDF" className="p-1.5 rounded text-plum hover:bg-plum/10"><Download className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => { setEditingPayment(pmt); setIsModalOpen(true); }} title="Edit" className="p-1.5 rounded text-ink-muted hover:bg-ivory-hover"><Edit className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => setDeleteTarget(pmt)} title="Delete" className="p-1.5 rounded text-crimson hover:bg-crimson-light"><Trash2 className="w-3.5 h-3.5" /></button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <PaymentForm isOpen={isModalOpen} onClose={() => { setIsModalOpen(false); setEditingPayment(null); }} onSuccess={() => setReloadCount((c) => c + 1)} initialData={editingPayment} />
      <ConfirmDialog isOpen={Boolean(deleteTarget)} title="Delete Payment?" message={`Delete payment of ${formatINR(deleteTarget ? deleteTarget.amount : 0)}?`} confirmText="Delete" isLoading={isDeleting} onConfirm={handleDeleteConfirm} onCancel={() => setDeleteTarget(null)} />
    </div>
  );
}
