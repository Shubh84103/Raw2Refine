"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  Building2,
  CheckCircle2,
  MapPin,
  Radar,
  Search,
} from "lucide-react";
import { Card, StatusPill } from "@/components/ui/Primitives";
import { formatDate } from "@/lib/utils";
import { apiFetch } from "@/lib/apiClient";

interface JobRow {
  id: string;
  title: string;
  description: string;
  qualifications: string;
  jobType: string;
  location: string;
  salaryRange?: string | null;
  minCgpa: number;
  deadline: string;
  matchPercentage: number;
  employer: { companyName: string; industry: string; location: string };
  requiredSkills: Array<{
    requiredLevel: number;
    skill: { id: string; name: string };
  }>;
  application: { id: string; status: string } | null;
}

export default function StudentOpportunitiesPage() {
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [q, setQ] = useState("");
  const [jobType, setJobType] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [applyingJobId, setApplyingJobId] = useState<string | null>(null);
  const [coverNote, setCoverNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState("");

  const loadJobs = useCallback(async () => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (jobType !== "ALL") params.set("jobType", jobType);
    const res = await apiFetch(`/api/student/jobs?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setJobs(data.jobs ?? []);
    }
    setLoading(false);
  }, [q, jobType]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  async function submitApplication(jobId: string) {
    setSubmitting(true);
    setMessage("");
    try {
      const res = await apiFetch("/api/student/applications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId, coverNote }),
      });
      const data = await res.json();
      if (res.ok) {
        setApplyingJobId(null);
        setCoverNote("");
        setMessage("Application submitted and sent to employer!");
        await loadJobs();
      } else {
        setMessage(data.error ?? "Unable to apply");
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          Internships, Placements & Full-Time Opportunities
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          Every listing computes your live skill match from verified assessments.
        </p>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search role, company, location, or skill..."
              className="h-9 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-xs focus:border-blue-500 focus:outline-none"
            />
          </div>
          <select
            value={jobType}
            onChange={(e) => setJobType(e.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs"
          >
            <option value="ALL">All Job Types</option>
            <option value="INTERNSHIP">Internships</option>
            <option value="PLACEMENT">Campus Placements</option>
            <option value="FULL_TIME">Full-Time Roles</option>
          </select>
        </div>
      </Card>

      {message ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          {message}
        </div>
      ) : null}

      {loading ? (
        <p className="text-xs text-slate-500">Loading opportunities...</p>
      ) : (
        <div className="space-y-4">
          {jobs.map((job) => (
            <Card key={job.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                      {job.jobType.replace("_", " ")}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
                      <Building2 className="h-3.5 w-3.5 text-teal-600" />
                      {job.employer.companyName}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="h-3.5 w-3.5" />
                      {job.location}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">
                    {job.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-600">
                    {job.description}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {job.requiredSkills.map((rs) => (
                      <span
                        key={rs.skill.id}
                        className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        {rs.skill.name} (Lvl {rs.requiredLevel})
                      </span>
                    ))}
                  </div>
                  <p className="pt-1 text-[11px] text-slate-500">
                    Min CGPA: {job.minCgpa} · Compensation:{" "}
                    {job.salaryRange || "Competitive"} · Deadline:{" "}
                    {formatDate(job.deadline)}
                  </p>
                </div>

                <div className="flex flex-col items-end gap-2.5">
                  <div className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-right">
                    <p className="text-[10px] font-semibold uppercase text-blue-600">
                      Verified Skill Match
                    </p>
                    <p className="text-lg font-semibold text-blue-800">
                      {job.matchPercentage}%
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      href={`/student/compare?jobId=${job.id}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Radar className="h-3.5 w-3.5 text-blue-600" />
                      Compare Skills
                    </Link>

                    {job.application ? (
                      <StatusPill status={job.application.status} />
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setApplyingJobId(
                            applyingJobId === job.id ? null : job.id
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                      >
                        <Briefcase className="h-3.5 w-3.5" />
                        Apply Now
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {applyingJobId === job.id ? (
                <div className="mt-4 border-t border-slate-100 pt-4">
                  <label className="block text-xs font-medium text-slate-700">
                    Optional Cover Note (your verified skills & portfolio are
                    attached automatically)
                  </label>
                  <textarea
                    rows={2}
                    value={coverNote}
                    onChange={(e) => setCoverNote(e.target.value)}
                    placeholder="Highlight relevant projects, verified assessments, or availability..."
                    className="mt-1.5 w-full rounded-lg border border-slate-200 p-2.5 text-xs"
                  />
                  <div className="mt-2.5 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setApplyingJobId(null)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => submitApplication(job.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {submitting ? "Submitting..." : "Confirm Application"}
                    </button>
                  </div>
                </div>
              ) : null}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
