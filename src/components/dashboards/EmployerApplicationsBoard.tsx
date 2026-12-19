"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Eye, X } from "lucide-react";
import { Card, StatusPill } from "@/components/ui/Primitives";
import {
  PortfolioView,
  type PortfolioUserPayload,
} from "@/components/portfolio/PortfolioView";
import { formatDate } from "@/lib/utils";
import { apiFetch } from "@/lib/apiClient";

interface EmployerApplicationRow {
  id: string;
  status: string;
  matchScoreSnapshot: number;
  liveMatchPercentage: number;
  coverNote?: string | null;
  employerNotes?: string | null;
  appliedAt: string;
  job: { id: string; title: string };
  student: {
    id: string;
    userId: string;
    user: {
      name: string;
      email: string;
      verifiedSkills: Array<{
        skillId: string;
        proficiencyLevel: number;
        skill: { name: string };
      }>;
    };
    institution: { name: string };
    department: { name: string };
    academicRecord?: { currentCgpa: number } | null;
  };
}

const STATUSES = [
  "APPLIED",
  "UNDER_REVIEW",
  "SHORTLISTED",
  "INTERVIEW",
  "SELECTED",
  "REJECTED",
];

export function EmployerApplicationsBoard({
  onlyShortlisted = false,
}: {
  onlyShortlisted?: boolean;
}) {
  const [applications, setApplications] = useState<EmployerApplicationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewingPortfolio, setViewingPortfolio] =
    useState<PortfolioUserPayload | null>(null);
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const res = await apiFetch("/api/employer/applications");
    if (res.ok) {
      const data = await res.json();
      setApplications(data.applications ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function updateStatus(applicationId: string, status: string) {
    const res = await apiFetch("/api/employer/applications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        applicationId,
        status,
        employerNotes: noteDrafts[applicationId],
      }),
    });
    if (res.ok) await load();
  }

  async function openPortfolio(userId: string) {
    const res = await apiFetch(`/api/student/portfolio?userId=${userId}`);
    if (res.ok) {
      const data = await res.json();
      setViewingPortfolio(data.portfolioUser);
    }
  }

  const displayed = onlyShortlisted
    ? applications.filter((a) =>
        ["SHORTLISTED", "INTERVIEW", "SELECTED"].includes(a.status)
      )
    : applications;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          {onlyShortlisted
            ? "Shortlisted & Interview Candidates"
            : "Applications Management"}
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          Status updates immediately propagate to the student&apos;s application
          tracker and notifications.
        </p>
      </div>

      {viewingPortfolio ? (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 p-4 sm:p-8">
          <div className="mx-auto max-w-5xl rounded-2xl bg-slate-50 p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Candidate Verified Portfolio
              </h2>
              <button
                type="button"
                onClick={() => setViewingPortfolio(null)}
                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <PortfolioView data={viewingPortfolio} />
          </div>
        </div>
      ) : null}

      {loading ? (
        <p className="text-xs text-slate-500">Loading applications...</p>
      ) : (
        <div className="space-y-4">
          {displayed.map((app) => (
            <Card key={app.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-slate-900">
                      {app.student.user.name}
                    </h3>
                    <StatusPill status={app.status} />
                    <span className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                      {app.liveMatchPercentage}% Live Match
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">
                    Applied for <strong>{app.job.title}</strong> ·{" "}
                    {app.student.institution.name} ·{" "}
                    {app.student.department.name} · CGPA{" "}
                    {app.student.academicRecord?.currentCgpa ?? "N/A"} ·{" "}
                    {formatDate(app.appliedAt)}
                  </p>
                  {app.coverNote ? (
                    <p className="mt-2 rounded bg-slate-50 px-3 py-2 text-xs text-slate-700">
                      &ldquo;{app.coverNote}&rdquo;
                    </p>
                  ) : null}
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {app.student.user.verifiedSkills.map((vs) => (
                      <span
                        key={vs.skillId}
                        className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-700"
                      >
                        {vs.skill.name}: {vs.proficiencyLevel}/5
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <button
                    type="button"
                    onClick={() => openPortfolio(app.student.userId)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View Portfolio
                  </button>
                  <select
                    value={app.status}
                    onChange={(e) => updateStatus(app.id, e.target.value)}
                    className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800"
                  >
                    {STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st.replace("_", " ")}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                <input
                  value={noteDrafts[app.id] ?? app.employerNotes ?? ""}
                  onChange={(e) =>
                    setNoteDrafts((prev) => ({
                      ...prev,
                      [app.id]: e.target.value,
                    }))
                  }
                  placeholder="Add hiring evaluation note for candidate..."
                  className="h-8 flex-1 rounded-lg border border-slate-200 px-3 text-xs"
                />
                <button
                  type="button"
                  onClick={() => updateStatus(app.id, app.status)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Save Note
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
