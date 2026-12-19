"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, SlidersHorizontal, Target } from "lucide-react";
import { Card, CardHeader, StatCard, StatusPill } from "@/components/ui/Primitives";
import { useInstitutionAnalytics } from "@/hooks/useInstitutionAnalytics";
import { apiFetch } from "@/lib/apiClient";

export default function InstitutionPlacementPage() {
  const { data, loading, reload } = useInstitutionAnalytics();
  const [minCgpa, setMinCgpa] = useState(7.2);
  const [minSkills, setMinSkills] = useState(3);
  const [minAvgProf, setMinAvgProf] = useState(2.8);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (data?.institution) {
      setMinCgpa(data.institution.placementMinCgpa);
      setMinSkills(data.institution.placementMinSkills);
      setMinAvgProf(data.institution.placementMinAvgProficiency);
    }
  }, [data]);

  async function updateCriteria(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    const res = await apiFetch("/api/institution/overview", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        placementMinCgpa: minCgpa,
        placementMinSkills: minSkills,
        placementMinAvgProficiency: minAvgProf,
      }),
    });
    if (res.ok) {
      setSaved(true);
      await reload();
    }
    setSaving(false);
  }

  if (loading || !data) {
    return <p className="text-xs text-slate-500">Loading placement readiness...</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          Placement Readiness & Benchmark Configuration
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          Configure institutional readiness criteria aligned with employer
          skill benchmarks.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Placement Ready"
          value={data.summary.placementReadyCount}
          subtext="Meets configured criteria"
          icon={<Target className="h-5 w-5" />}
          accent="emerald"
        />
        <StatCard
          label="Requires Improvement"
          value={data.summary.requiresImprovementCount}
          icon={<SlidersHorizontal className="h-5 w-5" />}
          accent="amber"
        />
        <StatCard
          label="Students Applied"
          value={data.summary.appliedStudentsCount}
          subtext={`${data.summary.shortlistedStudentsCount} shortlisted`}
          icon={<CheckCircle2 className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          label="Selected / Placed"
          value={data.summary.selectedStudentsCount}
          icon={<CheckCircle2 className="h-5 w-5" />}
          accent="teal"
        />
      </div>

      <Card>
        <CardHeader
          title="Configurable Placement-Ready Criteria"
          action={
            saved ? (
              <span className="text-xs font-medium text-emerald-700">
                Criteria updated & cohort recalculated
              </span>
            ) : null
          }
        />
        <form
          onSubmit={updateCriteria}
          className="grid gap-4 p-5 sm:grid-cols-4 sm:items-end"
        >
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
              Min Verified Skills
            </label>
            <input
              type="number"
              min={1}
              max={15}
              value={minSkills}
              onChange={(e) => setMinSkills(Number(e.target.value))}
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Min Avg Proficiency (1–5)
            </label>
            <input
              type="number"
              step="0.1"
              min={1}
              max={5}
              value={minAvgProf}
              onChange={(e) => setMinAvgProf(Number(e.target.value))}
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="h-9 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white hover:bg-blue-700"
          >
            {saving ? "Recalculating..." : "Apply Criteria"}
          </button>
        </form>
      </Card>

      <Card>
        <CardHeader title="Department-Wise Placement Statistics" />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50 text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Department</th>
                <th className="px-5 py-3">Students</th>
                <th className="px-5 py-3">Placement Ready</th>
                <th className="px-5 py-3">Applications</th>
                <th className="px-5 py-3">Shortlisted</th>
                <th className="px-5 py-3">Selected</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.departmentBreakdown.map((d) => (
                <tr key={d.departmentId}>
                  <td className="px-5 py-3 font-semibold text-slate-900">
                    {d.departmentName}
                  </td>
                  <td className="px-5 py-3">{d.studentCount}</td>
                  <td className="px-5 py-3">
                    <StatusPill status={`${d.readyCount} / ${d.studentCount}`} />
                  </td>
                  <td className="px-5 py-3">{d.appliedCount}</td>
                  <td className="px-5 py-3">{d.shortlistedCount}</td>
                  <td className="px-5 py-3 font-semibold text-emerald-700">
                    {d.selectedCount}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
