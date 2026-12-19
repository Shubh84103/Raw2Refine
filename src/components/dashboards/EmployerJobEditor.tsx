"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Primitives";
import { apiFetch } from "@/lib/apiClient";

export interface SkillOption {
  id: string;
  name: string;
  category: string;
}

export interface JobSkillInput {
  skillId: string;
  requiredLevel: number;
  weight: number;
}

export interface EditableJob {
  id?: string;
  title: string;
  description: string;
  qualifications: string;
  jobType: "INTERNSHIP" | "FULL_TIME" | "PLACEMENT";
  location: string;
  salaryRange: string;
  experienceReq: string;
  minCgpa: number;
  deadline: string;
  status: "OPEN" | "CLOSED" | "DRAFT";
  requiredSkills: JobSkillInput[];
}

export function EmployerJobEditor({
  initialJob,
  onSaved,
  onCancel,
}: {
  initialJob?: EditableJob;
  onSaved: () => void;
  onCancel?: () => void;
}) {
  const [skills, setSkills] = useState<SkillOption[]>([]);
  const [title, setTitle] = useState(initialJob?.title ?? "");
  const [description, setDescription] = useState(initialJob?.description ?? "");
  const [qualifications, setQualifications] = useState(
    initialJob?.qualifications ?? "B.Tech / B.E. with verified platform skills"
  );
  const [jobType, setJobType] = useState<
    "INTERNSHIP" | "FULL_TIME" | "PLACEMENT"
  >(initialJob?.jobType ?? "FULL_TIME");
  const [location, setLocation] = useState(
    initialJob?.location ?? "Bengaluru (Hybrid)"
  );
  const [salaryRange, setSalaryRange] = useState(
    initialJob?.salaryRange ?? "12 – 16 LPA"
  );
  const [experienceReq, setExperienceReq] = useState(
    initialJob?.experienceReq ?? "0 – 1 Years"
  );
  const [minCgpa, setMinCgpa] = useState(initialJob?.minCgpa ?? 7.0);
  const [deadline, setDeadline] = useState(
    initialJob?.deadline
      ? initialJob.deadline.slice(0, 10)
      : new Date(Date.now() + 86400000 * 30).toISOString().slice(0, 10)
  );
  const [status, setStatus] = useState<"OPEN" | "CLOSED" | "DRAFT">(
    initialJob?.status ?? "OPEN"
  );
  const [requiredSkills, setRequiredSkills] = useState<JobSkillInput[]>(
    initialJob?.requiredSkills ?? []
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    apiFetch("/api/skills")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const list: SkillOption[] = data?.skills ?? [];
        setSkills(list);
        if (!initialJob && list.length >= 2 && requiredSkills.length === 0) {
          setRequiredSkills([
            { skillId: list[0].id, requiredLevel: 4, weight: 1.5 },
            { skillId: list[1].id, requiredLevel: 3.5, weight: 1.0 },
          ]);
        }
      })
      .catch(() => {});
  }, [initialJob, requiredSkills.length]);

  function addSkillRow() {
    const unused = skills.find(
      (s) => !requiredSkills.some((rs) => rs.skillId === s.id)
    );
    if (!unused) return;
    setRequiredSkills((prev) => [
      ...prev,
      { skillId: unused.id, requiredLevel: 3.5, weight: 1.0 },
    ]);
  }

  function removeSkillRow(index: number) {
    setRequiredSkills((prev) => prev.filter((_, idx) => idx !== index));
  }

  function updateSkillRow(
    index: number,
    patch: Partial<JobSkillInput>
  ) {
    setRequiredSkills((prev) =>
      prev.map((row, idx) => (idx === index ? { ...row, ...patch } : row))
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (requiredSkills.length === 0) {
      setError("Please add at least one required skill benchmark.");
      return;
    }
    setSaving(true);
    try {
      const endpoint = initialJob?.id
        ? `/api/employer/jobs/${initialJob.id}`
        : "/api/employer/jobs";
      const method = initialJob?.id ? "PUT" : "POST";

      const res = await apiFetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          qualifications,
          jobType,
          location,
          salaryRange,
          experienceReq,
          minCgpa,
          deadline,
          status,
          requiredSkills,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to save job");
        return;
      }
      onSaved();
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card>
      <CardHeader
        title={
          initialJob?.id
            ? `Edit Job: ${initialJob.title}`
            : "Publish New Job / Internship Opportunity"
        }
        description="Dynamic skill benchmarks immediately update student radar charts and institutional demand analytics."
      />
      <form onSubmit={handleSubmit} className="space-y-5 p-5">
        {error ? (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-700">
            {error}
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Job Title
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. AI/ML Engineer"
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Job Type
            </label>
            <select
              value={jobType}
              onChange={(e) =>
                setJobType(
                  e.target.value as "INTERNSHIP" | "FULL_TIME" | "PLACEMENT"
                )
              }
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs"
            >
              <option value="FULL_TIME">Full-Time</option>
              <option value="INTERNSHIP">Internship</option>
              <option value="PLACEMENT">Campus Placement</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Location
            </label>
            <input
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Compensation / Stipend
            </label>
            <input
              value={salaryRange}
              onChange={(e) => setSalaryRange(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Minimum CGPA
            </label>
            <input
              type="number"
              step="0.1"
              min={0}
              max={10}
              value={minCgpa}
              onChange={(e) => setMinCgpa(Number(e.target.value))}
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Application Deadline
            </label>
            <input
              type="date"
              required
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Experience Requirement
            </label>
            <input
              value={experienceReq}
              onChange={(e) => setExperienceReq(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Listing Status
            </label>
            <select
              value={status}
              onChange={(e) =>
                setStatus(e.target.value as "OPEN" | "CLOSED" | "DRAFT")
              }
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs"
            >
              <option value="OPEN">OPEN</option>
              <option value="DRAFT">DRAFT</option>
              <option value="CLOSED">CLOSED</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700">
              Role Description
            </label>
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 p-3 text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700">
              Required Qualifications
            </label>
            <input
              required
              value={qualifications}
              onChange={(e) => setQualifications(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
            />
          </div>
        </div>

        {/* Dynamic Skill Requirements */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h4 className="text-xs font-semibold text-slate-900">
                Dynamic Skill Benchmarks (Feeds Student Radar Chart)
              </h4>
              <p className="text-[11px] text-slate-500">
                Add/remove required skills and set proficiency levels (1.0 – 5.0)
                plus matching weight.
              </p>
            </div>
            <button
              type="button"
              onClick={addSkillRow}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-50"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Skill
            </button>
          </div>

          <div className="mt-3 space-y-2">
            {requiredSkills.map((row, idx) => (
              <div
                key={idx}
                className="grid items-center gap-2 rounded-lg border border-slate-200 bg-white p-2.5 sm:grid-cols-12"
              >
                <div className="sm:col-span-5">
                  <select
                    value={row.skillId}
                    onChange={(e) =>
                      updateSkillRow(idx, { skillId: e.target.value })
                    }
                    className="h-8 w-full rounded border border-slate-200 bg-white px-2 text-xs"
                  >
                    {skills.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.category})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-3">
                  <label className="text-[10px] text-slate-500">
                    Required Lvl (1–5)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min={1}
                    max={5}
                    value={row.requiredLevel}
                    onChange={(e) =>
                      updateSkillRow(idx, {
                        requiredLevel: Number(e.target.value),
                      })
                    }
                    className="h-8 w-full rounded border border-slate-200 px-2 text-xs"
                  />
                </div>
                <div className="sm:col-span-3">
                  <label className="text-[10px] text-slate-500">
                    Weight (0.5–5)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={0.5}
                    max={5}
                    value={row.weight}
                    onChange={(e) =>
                      updateSkillRow(idx, { weight: Number(e.target.value) })
                    }
                    className="h-8 w-full rounded border border-slate-200 px-2 text-xs"
                  />
                </div>
                <div className="flex justify-end sm:col-span-1">
                  <button
                    type="button"
                    onClick={() => removeSkillRow(idx)}
                    className="rounded p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2">
          {onCancel ? (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
          ) : null}
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {saving
              ? "Saving..."
              : initialJob?.id
                ? "Update Job & Benchmarks"
                : "Publish Opportunity"}
          </button>
        </div>
      </form>
    </Card>
  );
}
