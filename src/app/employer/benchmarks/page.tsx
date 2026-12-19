"use client";

import React, { useCallback, useEffect, useState } from "react";
import { EmployerJobEditor } from "@/components/dashboards/EmployerJobEditor";
import { Card } from "@/components/ui/Primitives";
import { apiFetch } from "@/lib/apiClient";

interface EmployerJobItem {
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
  }>;
}

export default function EmployerSkillBenchmarksPage() {
  const [jobs, setJobs] = useState<EmployerJobItem[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);

  const loadJobs = useCallback(async () => {
    const res = await apiFetch("/api/employer/jobs");
    if (res.ok) {
      const data = await res.json();
      const list: EmployerJobItem[] = data.jobs ?? [];
      setJobs(list);
      if (!selectedId && list[0]) setSelectedId(list[0].id);
    }
  }, [selectedId]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const currentJob = jobs.find((j) => j.id === selectedId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          Skill Requirements & Benchmark Editor
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          Adjusting skill benchmarks immediately updates student radar charts
          and candidate match percentages.
        </p>
      </div>

      <Card className="p-4">
        <label className="block text-xs font-medium text-slate-700">
          Select Job Role to Configure Skill Benchmarks
        </label>
        <select
          value={selectedId}
          onChange={(e) => {
            setSelectedId(e.target.value);
            setSavedNotice(false);
          }}
          className="mt-1.5 h-9 w-full max-w-md rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium"
        >
          {jobs.map((j) => (
            <option key={j.id} value={j.id}>
              {j.title} ({j.status})
            </option>
          ))}
        </select>
      </Card>

      {savedNotice ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          Skill benchmarks updated! Student radar comparisons now reflect these
          requirements.
        </div>
      ) : null}

      {currentJob ? (
        <EmployerJobEditor
          key={currentJob.id}
          initialJob={{
            id: currentJob.id,
            title: currentJob.title,
            description: currentJob.description,
            qualifications: currentJob.qualifications,
            jobType: currentJob.jobType,
            location: currentJob.location,
            salaryRange: currentJob.salaryRange ?? "",
            experienceReq: currentJob.experienceReq,
            minCgpa: currentJob.minCgpa,
            deadline: currentJob.deadline,
            status: currentJob.status,
            requiredSkills: currentJob.requiredSkills,
          }}
          onSaved={async () => {
            setSavedNotice(true);
            await loadJobs();
          }}
        />
      ) : null}
    </div>
  );
}
