"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Radar,
  Sparkles,
} from "lucide-react";
import {
  Card,
  CardHeader,
  ProgressBar,
  StatusPill,
} from "@/components/ui/Primitives";
import { DynamicSkillRadar } from "@/components/charts/DynamicSkillRadar";
import type { JobComparisonResult } from "@/types/portal";
import { apiFetch } from "@/lib/apiClient";

interface EmployerOption {
  id: string;
  companyName: string;
  industry: string;
  jobs: Array<{ id: string; title: string; jobType: string; location: string }>;
}

interface CompareResponse {
  employers: EmployerOption[];
  selectedJobId: string | null;
  comparison: JobComparisonResult | null;
  recommendations: {
    courses: Array<{
      id: string;
      title: string;
      provider: string;
      durationHours: number;
      targetSkill: { name: string };
    }>;
    assessments: Array<{
      id: string;
      title: string;
      difficulty: string;
      targetSkill: { name: string };
    }>;
    workshops: Array<{
      id: string;
      title: string;
      hostName: string;
      targetSkill?: { name: string } | null;
    }>;
  } | null;
}

function CompareSkillsContent() {
  const searchParams = useSearchParams();
  const initialJobId = searchParams.get("jobId");

  const [data, setData] = useState<CompareResponse | null>(null);
  const [selectedEmployerId, setSelectedEmployerId] = useState<string>("");
  const [selectedJobId, setSelectedJobId] = useState<string>(initialJobId ?? "");
  const [loading, setLoading] = useState(true);
  const [comparing, setComparing] = useState(false);

  const loadComparison = useCallback(async (jobId?: string) => {
    setComparing(true);
    const url = jobId
      ? `/api/student/compare?jobId=${encodeURIComponent(jobId)}`
      : "/api/student/compare";
    const res = await apiFetch(url);
    if (res.ok) {
      const json: CompareResponse = await res.json();
      setData(json);
      if (json.selectedJobId) {
        setSelectedJobId(json.selectedJobId);
        const owner = json.employers.find((emp) =>
          emp.jobs.some((j) => j.id === json.selectedJobId)
        );
        if (owner) setSelectedEmployerId(owner.id);
      }
    }
    setLoading(false);
    setComparing(false);
  }, []);

  useEffect(() => {
    loadComparison(initialJobId ?? undefined);
  }, [initialJobId, loadComparison]);

  const currentEmployer = data?.employers.find(
    (e) => e.id === selectedEmployerId
  );

  function handleEmployerChange(empId: string) {
    setSelectedEmployerId(empId);
    const emp = data?.employers.find((e) => e.id === empId);
    const firstJob = emp?.jobs[0]?.id;
    if (firstJob) {
      setSelectedJobId(firstJob);
      loadComparison(firstJob);
    }
  }

  function handleJobChange(jobId: string) {
    setSelectedJobId(jobId);
    loadComparison(jobId);
  }

  if (loading) {
    return (
      <p className="text-xs text-slate-500">
        Loading company skill benchmarks...
      </p>
    );
  }

  const comparison = data?.comparison;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
            <Radar className="h-3 w-3" />
            Dynamic Benchmark Engine
          </span>
          <h1 className="mt-1.5 text-xl font-semibold text-slate-900">
            Compare My Skills vs. Company Requirements
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Select any company and role to dynamically regenerate radar chart
            axes from that job&apos;s live skill benchmarks.
          </p>
        </div>
      </div>

      {/* Company & Role Selector */}
      <Card className="p-5">
        <div className="grid gap-4 md:grid-cols-12 md:items-end">
          <div className="md:col-span-5">
            <label className="block text-xs font-medium text-slate-700">
              1. Select Company
            </label>
            <div className="relative mt-1.5">
              <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <select
                value={selectedEmployerId}
                onChange={(e) => handleEmployerChange(e.target.value)}
                className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
              >
                {(data?.employers ?? []).map((emp) => (
                  <option key={emp.id} value={emp.id}>
                    {emp.companyName} ({emp.industry})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="md:col-span-5">
            <label className="block text-xs font-medium text-slate-700">
              2. Select Job Role
            </label>
            <select
              value={selectedJobId}
              onChange={(e) => handleJobChange(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-800 focus:border-blue-500 focus:outline-none"
            >
              {(currentEmployer?.jobs ?? []).map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title} ({j.jobType.replace("_", " ")} · {j.location})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="button"
              disabled={!selectedJobId || comparing}
              onClick={() => loadComparison(selectedJobId)}
              className="flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {comparing ? "Updating..." : "Compare My Skills"}
            </button>
          </div>
        </div>
      </Card>

      {comparison ? (
        <>
          {/* Radar + Match Summary */}
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="p-5 lg:col-span-7">
              <CardHeader
                className="px-0 pt-0"
                title="Dynamic Role Skill Radar"
                description="Blue polygon: your verified assessment levels · Orange polygon: company required benchmarks."
              />
              <div className="pt-4">
                <DynamicSkillRadar
                  axes={comparison.axes}
                  companyName={comparison.companyName}
                  jobTitle={comparison.jobTitle}
                />
              </div>
            </Card>

            <div className="space-y-4 lg:col-span-5">
              <Card className="p-5">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                  Weighted Role Skill Match
                </p>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-3xl font-semibold text-slate-900">
                    {comparison.overallMatchPercentage}%
                  </span>
                  <span className="text-xs text-slate-500">
                    for {comparison.jobTitle}
                  </span>
                </div>
                <div className="mt-3">
                  <ProgressBar
                    value={comparison.overallMatchPercentage}
                    color={
                      comparison.overallMatchPercentage >= 75
                        ? "emerald"
                        : comparison.overallMatchPercentage >= 50
                          ? "blue"
                          : "amber"
                    }
                  />
                </div>
                <div className="mt-4 flex gap-2">
                  <Link
                    href="/student/opportunities"
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    Apply to Role <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  <Link
                    href="/student/assessments"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Verify Missing Skills
                  </Link>
                </div>
              </Card>

              <Card className="p-5 space-y-4">
                <div>
                  <h4 className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    Strongest Matching Skills ({comparison.strongestSkills.length})
                  </h4>
                  <p className="mt-1 text-xs text-slate-600">
                    {comparison.strongestSkills.length > 0
                      ? comparison.strongestSkills
                          .map((s) => `${s.skillName} (${s.studentLevel}/5)`)
                          .join(", ")
                      : "No benchmarks met yet — complete assessments to build verified strengths."}
                  </p>
                </div>

                <div className="border-t border-slate-100 pt-3">
                  <h4 className="flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                    <AlertCircle className="h-4 w-4" />
                    Areas Requiring Improvement (
                    {comparison.improvementAreas.length})
                  </h4>
                  <p className="mt-1 text-xs text-slate-600">
                    {comparison.improvementAreas.length > 0
                      ? comparison.improvementAreas
                          .map(
                            (s) =>
                              `${s.skillName} (${s.studentLevel} vs ${s.requiredLevel})`
                          )
                          .join(", ")
                      : "All assessed skills meet or exceed benchmark."}
                  </p>
                </div>

                <div className="border-t border-slate-100 pt-3">
                  <h4 className="flex items-center gap-1.5 text-xs font-semibold text-rose-700">
                    <ClipboardCheck className="h-4 w-4" />
                    Unassessed / Missing Skills (
                    {comparison.missingSkills.length})
                  </h4>
                  <p className="mt-1 text-xs text-slate-600">
                    {comparison.missingSkills.length > 0
                      ? comparison.missingSkills
                          .map((s) => s.skillName)
                          .join(", ")
                      : "All required skills have been assessed!"}
                  </p>
                </div>
              </Card>
            </div>
          </div>

          {/* Skill Comparison Table */}
          <Card>
            <CardHeader
              title="Detailed Skill Gap Breakdown"
              description="Unassessed skills remain at 0.0 until verified through platform assessments."
            />
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-100 bg-slate-50 text-[11px] uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Skill Name</th>
                    <th className="px-5 py-3">Your Proficiency</th>
                    <th className="px-5 py-3">Required Benchmark</th>
                    <th className="px-5 py-3">Gap</th>
                    <th className="px-5 py-3">Weight</th>
                    <th className="px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {comparison.axes.map((ax) => (
                    <tr key={ax.skillId} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3 font-semibold text-slate-900">
                        {ax.skillName}
                      </td>
                      <td className="px-5 py-3 font-medium text-blue-700">
                        {ax.studentLevel} / 5
                      </td>
                      <td className="px-5 py-3 font-medium text-orange-600">
                        {ax.requiredLevel} / 5
                      </td>
                      <td className="px-5 py-3 text-slate-700">
                        {ax.gap > 0 ? `-${ax.gap}` : "0"}
                      </td>
                      <td className="px-5 py-3 text-slate-500">
                        {ax.weight}×
                      </td>
                      <td className="px-5 py-3">
                        <StatusPill status={ax.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Targeted Gap-Closing Recommendations */}
          {data?.recommendations ? (
            <Card>
              <CardHeader
                title="Recommended Assessments, Courses & Workshops for Your Skill Gaps"
                description="Actionable next steps to close the gaps above and boost your match percentage."
              />
              <div className="grid gap-4 p-5 md:grid-cols-3">
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-slate-800">
                    Recommended Assessments
                  </p>
                  {data.recommendations.assessments.map((a) => (
                    <Link
                      key={a.id}
                      href="/student/assessments"
                      className="block rounded-lg border border-slate-200 p-3 text-xs hover:border-blue-300 hover:bg-blue-50/40"
                    >
                      <p className="font-semibold text-slate-900">{a.title}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        Verifies {a.targetSkill.name} · {a.difficulty}
                      </p>
                    </Link>
                  ))}
                </div>

                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-slate-800">
                    Recommended Courses
                  </p>
                  {data.recommendations.courses.map((c) => (
                    <Link
                      key={c.id}
                      href="/student/recommendations"
                      className="block rounded-lg border border-slate-200 p-3 text-xs hover:border-teal-300 hover:bg-teal-50/40"
                    >
                      <p className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                        <BookOpen className="h-3.5 w-3.5 text-teal-600" />
                        {c.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {c.provider} · {c.durationHours}h · {c.targetSkill.name}
                      </p>
                    </Link>
                  ))}
                </div>

                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-slate-800">
                    Upcoming Workshops
                  </p>
                  {data.recommendations.workshops.map((w) => (
                    <Link
                      key={w.id}
                      href="/student/recommendations"
                      className="block rounded-lg border border-slate-200 p-3 text-xs hover:border-indigo-300 hover:bg-indigo-50/40"
                    >
                      <p className="font-semibold text-slate-900">{w.title}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {w.hostName}
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            </Card>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

export default function CompareSkillsPage() {
  return (
    <Suspense fallback={<p className="text-xs text-slate-500">Loading comparison...</p>}>
      <CompareSkillsContent />
    </Suspense>
  );
}
