"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { Users, Search, Plus, Eye, Edit, Trash2, Briefcase } from "lucide-react";
import EmptyState from "@/components/EmptyState";
import Loading from "@/components/Loading";
import ErrorState from "@/components/ErrorState";
import ConfirmDialog from "@/components/ConfirmDialog";
import { formatINR } from "@/lib/calculations";

export default function ClientsPage() {
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [reloadCount, setReloadCount] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    async function loadClients() {
      try {
        setLoading(true);
        setApiError("");
        const params = new URLSearchParams();
        if (search.trim()) params.set("search", search.trim());
        if (filter !== "all") params.set("filter", filter);

        const res = await fetch(`/api/clients?${params.toString()}`);
        const result = await res.json();
        if (!res.ok || !result.success) throw new Error(result.message || "Failed to load clients");
        setClients(result.data || []);
      } catch (err) {
        const message = err.message || "Could not connect to server";
        setApiError(message);
        toast.error(message);
      } finally {
        setLoading(false);
      }
    }
    loadClients();
  }, [search, filter, reloadCount]);

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    try {
      setIsDeleting(true);
      const res = await fetch(`/api/clients/${deleteTarget._id}`, { method: "DELETE" });
      const result = await res.json();
      if (!res.ok || !result.success) throw new Error(result.message || "Failed to delete client");

      toast.success("Client deleted successfully");
      setDeleteTarget(null);
      setReloadCount((c) => c + 1);
    } catch (err) {
      toast.error(err.message || "Could not delete client");
    } finally {
      setIsDeleting(false);
    }
  }

  const hasFilters = Boolean(search || filter !== "all");

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-ivory-border">
        <div>
          <h1 className="font-heading text-2xl sm:text-[30px] font-bold text-plum">Client Directory</h1>
          <p className="text-xs sm:text-sm text-ink-muted mt-1">Manage client profiles, projects, total earnings, and pending balances.</p>
        </div>
        <Link href="/clients/new" className="btn-plum"><Plus className="w-4 h-4 text-clay" /> Add New Client</Link>
      </div>

      <div className="card-box p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input type="text" placeholder="Search by name, company, or email..." value={search} onChange={(e) => setSearch(e.target.value)} className="input-box pl-9" />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select value={filter} onChange={(e) => setFilter(e.target.value)} className="input-box w-auto text-xs font-medium">
            <option value="all">All Clients</option>
            <option value="withProjects">With Projects</option>
            <option value="withOutstanding">With Pending Balance</option>
            <option value="company">Company Accounts</option>
            <option value="individual">Individual Clients</option>
          </select>
          <span className="text-xs text-ink-muted font-medium">Showing <strong className="font-mono text-ink">{clients.length}</strong> clients</span>
        </div>
      </div>

      {loading ? (
        <Loading message="Loading clients..." />
      ) : apiError ? (
        <ErrorState title="Unable to Load Clients" message={apiError} onRetry={() => setReloadCount((c) => c + 1)} />
      ) : clients.length === 0 ? (
        <EmptyState
          icon={Users}
          title={hasFilters ? "No matching clients found" : "No clients added yet."}
          description="Add a client manually to create projects and track payments."
          actionText={hasFilters ? "Reset Filters" : "Add Client"}
          onAction={hasFilters ? () => { setSearch(""); setFilter("all"); } : null}
          actionHref={hasFilters ? null : "/clients/new"}
        />
      ) : (
        <div className="table-box">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="table-head">
                <th className="py-3 px-4">Client</th>
                <th className="py-3 px-4">Company</th>
                <th className="py-3 px-4">Email &amp; Phone</th>
                <th className="py-3 px-4">Projects</th>
                <th className="py-3 px-4">Earned</th>
                <th className="py-3 px-4">Pending</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ivory-border">
              {clients.map((client) => (
                <tr key={client._id} className="hover:bg-ivory-hover/60">
                  <td className="py-3.5 px-4 font-semibold text-ink">
                    <Link href={`/clients/${client._id}`} className="hover:text-plum">{client.fullName}</Link>
                  </td>
                  <td className="py-3.5 px-4 text-ink-muted">{client.company || "Individual"}</td>
                  <td className="py-3.5 px-4 text-xs text-ink-muted">
                    <p>{client.email}</p>
                    {client.phone && <p>{client.phone}</p>}
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs">{client.projectCount || 0}</td>
                  <td className="py-3.5 px-4 font-semibold text-sage">{formatINR(client.totalPaidPaise || 0)}</td>
                  <td className="py-3.5 px-4 font-semibold text-crimson">{formatINR(client.outstandingPaise || 0)}</td>
                  <td className="py-3.5 px-4 text-right whitespace-nowrap">
                    <Link href={`/projects/new?clientId=${client._id}`} title="Create Project" className="p-1.5 inline-block rounded hover:bg-plum/10 text-plum"><Briefcase className="w-4 h-4" /></Link>
                    <Link href={`/clients/${client._id}`} title="View Profile" className="p-1.5 inline-block rounded hover:bg-ivory-hover text-ink-muted"><Eye className="w-4 h-4" /></Link>
                    <Link href={`/clients/${client._id}/edit`} title="Edit Client" className="p-1.5 inline-block rounded hover:bg-ivory-hover text-ink-muted"><Edit className="w-4 h-4" /></Link>
                    <button type="button" onClick={() => setDeleteTarget(client)} title="Delete Client" className="p-1.5 rounded hover:bg-crimson-light text-crimson"><Trash2 className="w-4 h-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Client?"
        message={`Delete "${deleteTarget ? deleteTarget.fullName : ""}"? Deletion is blocked if projects exist for this client.`}
        confirmText="Delete Client"
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
