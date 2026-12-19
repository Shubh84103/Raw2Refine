"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { FileCheck2 } from "lucide-react";
import { Card, EmptyState, StatusPill } from "@/components/ui/Primitives";
import { formatDate } from "@/lib/utils";
import { apiFetch } from "@/lib/apiClient";

interface ApplicationRow {
  id: string;
  status: string;
  matchScoreSnapshot: number;
  coverNote?: string | null;
  employerNotes?: string | null;
  appliedAt: string;
  updatedAt: string;
  job: {
    id: string;
    title: string;
    jobType: string;
    location: string;
    employer: { companyName: string; industry: string };
  };
}

const PIPELINE = [
  "APPLIED",
  "UNDER_REVIEW",
  "SHORTLISTED",
  "INTERVIEW",
  "SELECTED",
];

export default function StudentApplicationsPage() {
  const [applications, setApplications] = useState<ApplicationRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch("/api/student/applications")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        setApplications(data?.applications ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="text-xs text-slate-500">Loading applications...</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            My Applications
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Real-time hiring status synchronized directly with employer
            decisions.
          </p>
        </div>
        <Link
          href="/student/opportunities"
          className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          Browse Opportunities
        </Link>
      </div>

      {applications.length === 0 ? (
        <EmptyState
          icon={<FileCheck2 className="h-5 w-5" />}
          title="No applications yet"
          description="Compare your verified skills against open company roles and apply directly."
        />
      ) : (
        <div className="space-y-4">
          {applications.map((app) => {
            const currentIndex = PIPELINE.indexOf(app.status);
            const isRejected = app.status === "REJECTED";

            return (
              <Card key={app.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-semibold text-slate-900">
                        {app.job.title}
                      </h3>
                      <StatusPill status={app.status} />
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600">
                      {app.job.employer.companyName} · {app.job.location} ·
                      Applied {formatDate(app.appliedAt)}
                    </p>
                  </div>
                  <span className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                    {app.matchScoreSnapshot}% Skill Match
                  </span>
                </div>

                {/* Pipeline Stepper */}
                {!isRejected ? (
                  <div className="mt-4 grid grid-cols-5 gap-2">
                    {PIPELINE.map((step, idx) => {
                      const reached = currentIndex >= idx;
                      return (
                        <div key={step} className="space-y-1">
                          <div
                            className={`h-1.5 rounded-full ${
                              reached ? "bg-blue-600" : "bg-slate-200"
                            }`}
                          />
                          <p
                            className={`text-[10px] font-medium ${
                              reached ? "text-blue-700" : "text-slate-400"
                            }`}
                          >
                            {step.replace("_", " ")}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                ) : null}

                {app.employerNotes ? (
                  <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
                    <span className="font-semibold">Employer Note: </span>
                    {app.employerNotes}
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
