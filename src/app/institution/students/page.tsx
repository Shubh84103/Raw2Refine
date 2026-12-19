"use client";

import React, { useState } from "react";
import { Eye, X } from "lucide-react";
import { Card, CardHeader, StatusPill } from "@/components/ui/Primitives";
import { useInstitutionAnalytics } from "@/hooks/useInstitutionAnalytics";
import {
  PortfolioView,
  type PortfolioUserPayload,
} from "@/components/portfolio/PortfolioView";
import { apiFetch } from "@/lib/apiClient";

export default function InstitutionStudentsPage() {
  const { data, loading } = useInstitutionAnalytics();
  const [deptFilter, setDeptFilter] = useState("ALL");
  const [portfolio, setPortfolio] = useState<PortfolioUserPayload | null>(null);

  if (loading || !data) {
    return <p className="text-xs text-slate-500">Loading students...</p>;
  }

  const filtered =
    deptFilter === "ALL"
      ? data.studentReadinessList
      : data.studentReadinessList.filter((s) => s.department === deptFilter);

  async function inspectStudent(userId: string) {
    const res = await apiFetch(`/api/student/portfolio?userId=${userId}`);
    if (res.ok) {
      const json = await res.json();
      setPortfolio(json.portfolioUser);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Student Cohort Directory
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Monitor student CGPA, verified skills, badges, and placement
            readiness.
          </p>
        </div>
        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs"
        >
          <option value="ALL">All Departments</option>
          {data.institution.departments.map((d) => (
            <option key={d.id} value={d.name}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      {portfolio ? (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 p-4 sm:p-8">
          <div className="mx-auto max-w-5xl rounded-2xl bg-slate-50 p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Institutional Student Portfolio Audit
              </h2>
              <button
                type="button"
                onClick={() => setPortfolio(null)}
                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <PortfolioView data={portfolio} />
          </div>
        </div>
      ) : null}

      <Card>
        <CardHeader title={`Enrolled Students (${filtered.length})`} />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50 text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Student</th>
                <th className="px-5 py-3">Department</th>
                <th className="px-5 py-3">CGPA</th>
                <th className="px-5 py-3">Verified Skills</th>
                <th className="px-5 py-3">Avg Proficiency</th>
                <th className="px-5 py-3">Badges</th>
                <th className="px-5 py-3">Readiness</th>
                <th className="px-5 py-3">Portfolio</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((s) => (
                <tr key={s.studentId} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3 font-semibold text-slate-900">
                    {s.name}
                  </td>
                  <td className="px-5 py-3 text-slate-600">{s.department}</td>
                  <td className="px-5 py-3 font-medium">{s.cgpa}</td>
                  <td className="px-5 py-3">{s.verifiedSkillCount}</td>
                  <td className="px-5 py-3 font-semibold text-blue-700">
                    {s.avgProficiency} / 5
                  </td>
                  <td className="px-5 py-3">{s.badgeCount}</td>
                  <td className="px-5 py-3">
                    <StatusPill
                      status={s.isPlacementReady ? "READY" : "NEEDS IMPROVEMENT"}
                    />
                  </td>
                  <td className="px-5 py-3">
                    <button
                      type="button"
                      onClick={() => inspectStudent(s.userId)}
                      className="inline-flex items-center gap-1 rounded border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-blue-600 hover:bg-blue-50"
                    >
                      <Eye className="h-3 w-3" /> Inspect
                    </button>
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
