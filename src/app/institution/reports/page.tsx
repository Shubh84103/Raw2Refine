"use client";

import React from "react";
import { Download } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Primitives";
import { useInstitutionAnalytics } from "@/hooks/useInstitutionAnalytics";

export default function InstitutionReportsPage() {
  const { data, loading } = useInstitutionAnalytics();

  function exportCsv() {
    if (!data) return;
    const rows = [
      ["Student", "Department", "CGPA", "Verified Skills", "Avg Proficiency", "Badges", "Placement Ready"],
      ...data.studentReadinessList.map((s) => [
        s.name,
        s.department,
        String(s.cgpa),
        String(s.verifiedSkillCount),
        String(s.avgProficiency),
        String(s.badgeCount),
        s.isPlacementReady ? "Yes" : "No",
      ]),
    ];
    const csv = rows.map((r) => r.map((v) => `"${v}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${data.institution.code}-placement-readiness-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading || !data) {
    return <p className="text-xs text-slate-500">Generating report preview...</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Institutional Reports & Exports
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Download live cohort readiness and industry alignment reports.
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          <Download className="h-4 w-4" />
          Export Readiness CSV
        </button>
      </div>

      <Card>
        <CardHeader title={`${data.institution.name} — Executive Summary`} />
        <div className="grid gap-4 p-5 sm:grid-cols-3 text-xs">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="text-slate-500">Cohort Assessment Participation</p>
            <p className="mt-1 text-xl font-semibold text-slate-900">
              {data.summary.assessmentParticipationRate}%
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="text-slate-500">Placement Ready Students</p>
            <p className="mt-1 text-xl font-semibold text-emerald-700">
              {data.summary.placementReadyCount} / {data.summary.totalStudents}
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="text-slate-500">Faculty FDPs & Research</p>
            <p className="mt-1 text-xl font-semibold text-blue-700">
              {data.summary.fdpCompletedCount} FDPs ·{" "}
              {data.summary.researchProjectsCount} Research
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
