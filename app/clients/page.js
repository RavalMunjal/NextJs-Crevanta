"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  Users,
  Search,
  Plus,
  Eye,
  Edit,
  Trash2,
  Building2,
  Mail,
  Phone,
  Briefcase,
} from "lucide-react";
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
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const getClients = useCallback(async (searchTerm = "", filterType = "all") => {
    try {
      setLoading(true);
      setApiError("");
      const params = new URLSearchParams();
      if (searchTerm.trim()) params.set("search", searchTerm.trim());
      if (filterType && filterType !== "all") params.set("filter", filterType);

      const res = await fetch(`/api/clients?${params.toString()}`);
      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || "Failed to load clients");
      }

      setClients(result.data || []);
    } catch (err) {
      console.error("Fetch clients error:", err);
      const message = err.message || "Failed to connect to the server";
      setApiError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    getClients(search, filter);
  }, [getClients, search, filter]);

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;

    try {
      setIsDeleting(true);
      const res = await fetch(`/api/clients/${deleteTarget._id}`, {
        method: "DELETE",
      });
      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || "Failed to delete client");
      }

      toast.success("Client deleted successfully");
      setClients((prev) => prev.filter((c) => c._id !== deleteTarget._id));
      setDeleteTarget(null);
    } catch (err) {
      console.error("Delete client error:", err);
      toast.error(err.message || "Could not delete client");
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-ivory-border">
        <div>
          <h1 className="font-heading text-2xl sm:text-[30px] font-bold text-plum tracking-tight">
            Client Directory
          </h1>
          <p className="text-xs sm:text-sm text-ink-muted mt-1">
            Manage client profiles, associated contracts, total earnings, and outstanding balances.
          </p>
        </div>

        <Link
          href="/clients/new"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-plum text-white hover:bg-plum-light transition-colors shadow-sm"
        >
          <Plus className="w-4 h-4 text-clay" />
          <span>Add New Client</span>
        </Link>
      </div>

      {/* Search & Filter Bar */}
      <div className="bg-white p-4 rounded-xl border border-ivory-border card-shadow flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by client name, company, or email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-ivory-border bg-ivory/40 focus:outline-none focus:ring-2 focus:ring-plum/20 focus:border-plum"
          />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            aria-label="Filter clients"
            className="px-3 py-2 text-xs font-medium rounded-lg border border-ivory-border bg-ivory/40 text-ink focus:outline-none focus:ring-2 focus:ring-plum/20"
          >
            <option value="all">All Clients</option>
            <option value="withProjects">With Projects</option>
            <option value="withOutstanding">With Pending Balance</option>
            <option value="company">Company Accounts</option>
            <option value="individual">Individual Clients</option>
          </select>

          <div className="text-xs text-ink-muted font-medium">
            Showing <span className="font-mono font-bold text-ink">{clients.length}</span>{" "}
            {clients.length === 1 ? "client" : "clients"}
          </div>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <Loading message="Loading client directory..." />
      ) : apiError ? (
        <ErrorState
          title="Unable to Load Clients"
          message={apiError}
          onRetry={() => getClients(search, filter)}
        />
      ) : clients.length === 0 ? (
        <EmptyState
          icon={Users}
          title={search || filter !== "all" ? "No matching clients found" : "No clients added yet."}
          description={
            search || filter !== "all"
              ? "Try clearing your search or changing the client filter."
              : "Add your first freelance client to start creating projects and recording payments."
          }
          actionText={search || filter !== "all" ? "Reset Filters" : "Add Client"}
          onAction={
            search || filter !== "all"
              ? () => {
                  setSearch("");
                  setFilter("all");
                }
              : null
          }
          actionHref={search || filter !== "all" ? null : "/clients/new"}
        />
      ) : (
        <div className="bg-white rounded-xl border border-ivory-border card-shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-ivory border-b border-ivory-border text-xs uppercase font-semibold text-ink-muted">
                  <th className="py-3 px-4">Client</th>
                  <th className="py-3 px-4">Company</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Projects</th>
                  <th className="py-3 px-4">Earned</th>
                  <th className="py-3 px-4">Pending Due</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ivory-border">
                {clients.map((client) => (
                  <tr key={client._id} className="hover:bg-ivory-hover/60 transition-colors">
                    <td className="py-3.5 px-4">
                      <Link
                        href={`/clients/${client._id}`}
                        className="font-semibold text-ink hover:text-plum flex items-center gap-2.5"
                      >
                        <div className="w-8 h-8 rounded-full bg-plum text-white flex items-center justify-center text-xs font-bold flex-shrink-0">
                          {client.fullName.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate">{client.fullName}</p>
                          <span className="text-xs text-ink-muted font-normal md:hidden">
                            {client.company || "Individual"}
                          </span>
                        </div>
                      </Link>
                    </td>

                    <td className="py-3.5 px-4 text-ink-muted">
                      <div className="flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-mauve" />
                        <span>{client.company || "Individual"}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-ink-muted">
                      <div className="space-y-0.5 text-xs">
                        <div className="flex items-center gap-1.5">
                          <Mail className="w-3 h-3 text-mauve" />
                          <span>{client.email}</span>
                        </div>
                        {client.phone && (
                          <div className="flex items-center gap-1.5">
                            <Phone className="w-3 h-3 text-mauve" />
                            <span>{client.phone}</span>
                          </div>
                        )}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded bg-ivory border border-ivory-border text-ink">
                        {client.projectCount || 0}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 font-semibold text-sage whitespace-nowrap">
                      {formatINR(client.totalPaidPaise || 0)}
                    </td>

                    <td className="py-3.5 px-4 font-semibold whitespace-nowrap">
                      <span
                        className={
                          (client.outstandingPaise || 0) > 0
                            ? "text-crimson"
                            : "text-ink-muted"
                        }
                      >
                        {formatINR(client.outstandingPaise || 0)}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          href={`/projects/new?clientId=${client._id}`}
                          title="Create Project for Client"
                          className="p-1.5 rounded-lg text-plum hover:bg-plum/10 transition-colors"
                        >
                          <Briefcase className="w-4 h-4" />
                        </Link>
                        <Link
                          href={`/clients/${client._id}`}
                          title="View Client Profile"
                          className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-ivory-hover transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </Link>
                        <Link
                          href={`/clients/${client._id}/edit`}
                          title="Edit Client"
                          className="p-1.5 rounded-lg text-ink-muted hover:text-ink hover:bg-ivory-hover transition-colors"
                        >
                          <Edit className="w-4 h-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(client)}
                          title="Delete Client"
                          className="p-1.5 rounded-lg text-crimson hover:bg-crimson-light transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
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

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Delete Client Record?"
        message={`Are you sure you want to delete "${deleteTarget?.fullName}"? Deletion is blocked if this client has associated projects or payment records.`}
        confirmText="Delete Client"
        isLoading={isDeleting}
        onConfirm={handleDeleteConfirm}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
