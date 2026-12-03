"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { Clock, Filter } from "lucide-react";
import Loading from "@/components/Loading";
import ErrorState from "@/components/ErrorState";
import EmptyState from "@/components/EmptyState";
import { formatDate } from "@/lib/utils";

export default function ActivitiesPage() {
  const [activities, setActivities] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apiError, setApiError] = useState("");
  const [selectedProject, setSelectedProject] = useState("");
  const [selectedType, setSelectedType] = useState("");

  const getActivities = useCallback(async () => {
    try {
      setLoading(true);
      setApiError("");
      const params = new URLSearchParams();
      if (selectedProject) params.set("project", selectedProject);
      if (selectedType) params.set("type", selectedType);

      const res = await fetch(`/api/activities?${params.toString()}`);
      const result = await res.json();

      if (!res.ok || !result.success) {
        throw new Error(result.message || "Failed to load activity history");
      }

      setActivities(result.data || []);
    } catch (err) {
      console.error("Fetch activities error:", err);
      const message = err.message || "Could not connect to database";
      setApiError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [selectedProject, selectedType]);

  useEffect(() => {
    async function loadProjects() {
      try {
        const res = await fetch("/api/projects");
        const result = await res.json();
        if (result.success) setProjects(result.data || []);
      } catch (err) {
        console.error("Error loading projects:", err);
      }
    }
    loadProjects();
  }, []);

  useEffect(() => {
    getActivities();
  }, [getActivities]);

  return (
    <div className="space-y-6">
      <div className="pb-4 border-b border-ivory-border">
        <h1 className="font-heading text-2xl sm:text-[30px] font-bold text-plum tracking-tight">
          Activity History
        </h1>
        <p className="text-xs sm:text-sm text-ink-muted mt-1">
          Chronological log of client updates, project status changes, tasks, deliverables, and payments.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white p-4 rounded-xl border border-ivory-border card-shadow flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-ink">
          <Filter className="w-4 h-4 text-plum" />
          <span>Filter:</span>
        </div>

        <select
          value={selectedProject}
          onChange={(e) => setSelectedProject(e.target.value)}
          aria-label="Filter activities by project"
          className="px-3 py-2 text-xs rounded-lg border border-ivory-border bg-ivory/40 text-ink focus:outline-none focus:ring-2 focus:ring-plum/20"
        >
          <option value="">All Projects</option>
          {projects.map((p) => (
            <option key={p._id} value={p._id}>
              {p.title}
            </option>
          ))}
        </select>

        <select
          value={selectedType}
          onChange={(e) => setSelectedType(e.target.value)}
          aria-label="Filter activities by event type"
          className="px-3 py-2 text-xs rounded-lg border border-ivory-border bg-ivory/40 text-ink focus:outline-none focus:ring-2 focus:ring-plum/20"
        >
          <option value="">All Events</option>
          <option value="CLIENT_CREATED">Client Created</option>
          <option value="CLIENT_UPDATED">Client Updated</option>
          <option value="PROJECT_CREATED">Project Created</option>
          <option value="PROJECT_UPDATED">Project Updated</option>
          <option value="PROJECT_STATUS_CHANGED">Project Status Changed</option>
          <option value="TASK_COMPLETED">Task Completed</option>
          <option value="MILESTONE_COMPLETED">Milestone Completed</option>
          <option value="DELIVERABLE_SUBMITTED">Deliverable Submitted</option>
          <option value="DELIVERABLE_APPROVED">Deliverable Approved</option>
          <option value="REVISION_REQUESTED">Revision Requested</option>
          <option value="PAYMENT_RECORDED">Payment Recorded</option>
        </select>
      </div>

      {loading ? (
        <Loading message="Loading activity history..." />
      ) : apiError ? (
        <ErrorState
          title="Unable to Load Activity History"
          message={apiError}
          onRetry={getActivities}
        />
      ) : activities.length === 0 ? (
        <EmptyState
          icon={Clock}
          title="No activity available."
          description="Actions such as creating clients, updating projects, completing tasks, or recording payments appear here."
          actionText="Go to Dashboard"
          actionHref="/"
        />
      ) : (
        <div className="bg-white rounded-xl border border-ivory-border card-shadow divide-y divide-ivory-border">
          {activities.map((act) => (
            <div key={act._id} className="p-4 flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-full bg-ivory text-plum border border-ivory-border mt-0.5">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="font-heading text-sm font-bold text-ink">
                      {act.title}
                    </h4>
                    {act.project && (
                      <Link
                        href={`/projects/${act.project._id}`}
                        className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-ivory border border-ivory-border text-plum hover:text-clay"
                      >
                        {act.project.title}
                      </Link>
                    )}
                  </div>
                  <p className="text-xs text-ink-muted mt-1">{act.description}</p>
                </div>
              </div>

              <span className="text-[11px] font-mono text-ink-muted whitespace-nowrap">
                {formatDate(act.createdAt)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
