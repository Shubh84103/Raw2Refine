"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Edit3, PlusCircle, Trash2 } from "lucide-react";
import { Card, StatusPill } from "@/components/ui/Primitives";
import {
  EmployerJobEditor,
  type EditableJob,
} from "@/components/dashboards/EmployerJobEditor";
import { formatDate } from "@/lib/utils";
import { apiFetch } from "@/lib/apiClient";

interface EmployerJobRow {
  id: string;
  title: string;
  description: string;
  qualifications: string;
  jobType: "INTERNSHIP" | "FULL_TIME" | "PLACEMENT";
  location: string;
  salaryRange?: string | null;
  experienceReq: string;
  minCgpa: number;
  deadline: string;
  status: "OPEN" | "CLOSED" | "DRAFT";
  requiredSkills: Array<{
    skillId: string;
    requiredLevel: number;
    weight: number;
    skill: { name: string };
  }>;
  _count: { applications: number };
}

export default function EmployerJobsPage() {
  const [jobs, setJobs] = useState<EmployerJobRow[]>([]);
  const [editing, setEditing] = useState<EditableJob | null>(null);
  const [loading, setLoading] = useState(true);

  const loadJobs = useCallback(async () => {
    const res = await apiFetch("/api/employer/jobs");
    if (res.ok) {
      const data = await res.json();
      setJobs(data.jobs ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  async function handleDelete(id: string) {
    const res = await apiFetch(`/api/employer/jobs/${id}`, { method: "DELETE" });
    if (res.ok) await loadJobs();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Job Management
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Create, edit, or retire job postings and their dynamic skill
            benchmarks.
          </p>
        </div>
        <Link
          href="/employer/post-job"
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          <PlusCircle className="h-4 w-4" />
          Post New Opportunity
        </Link>
      </div>

      {editing ? (
        <EmployerJobEditor
          initialJob={editing}
          onCancel={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await loadJobs();
          }}
        />
      ) : null}

      {loading ? (
        <p className="text-xs text-slate-500">Loading job listings...</p>
      ) : (
        <div className="space-y-4">
          {jobs.map((job) => (
            <Card key={job.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-1.5 max-w-2xl">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-semibold text-slate-900">
                      {job.title}
                    </h3>
                    <StatusPill status={job.status} />
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                      {job.jobType.replace("_", " ")}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600">{job.description}</p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {job.requiredSkills.map((rs) => (
                      <span
                        key={rs.skillId}
                        className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-700"
                      >
                        {rs.skill.name} · Lvl {rs.requiredLevel} ({rs.weight}×)
                      </span>
                    ))}
                  </div>
                  <p className="text-[11px] text-slate-500">
                    {job.location} · Min CGPA {job.minCgpa} ·{" "}
                    {job._count.applications} application(s) · Deadline{" "}
                    {formatDate(job.deadline)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        id: job.id,
                        title: job.title,
                        description: job.description,
                        qualifications: job.qualifications,
                        jobType: job.jobType,
                        location: job.location,
                        salaryRange: job.salaryRange ?? "",
                        experienceReq: job.experienceReq,
                        minCgpa: job.minCgpa,
                        deadline: job.deadline,
                        status: job.status,
                        requiredSkills: job.requiredSkills.map((rs) => ({
                          skillId: rs.skillId,
                          requiredLevel: rs.requiredLevel,
                          weight: rs.weight,
                        })),
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(job.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
