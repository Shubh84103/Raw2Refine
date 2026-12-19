"use client";

import React from "react";
import Link from "next/link";
import {
  Building2,
  GraduationCap,
  Target,
  TrendingUp,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardHeader, StatCard, StatusPill } from "@/components/ui/Primitives";
import { useInstitutionAnalytics } from "@/hooks/useInstitutionAnalytics";

export default function InstitutionOverviewPage() {
  const { data, loading } = useInstitutionAnalytics();

  if (loading) {
    return <p className="text-xs text-slate-500">Loading institutional analytics...</p>;
  }
  if (!data) {
    return <p className="text-xs text-rose-600">Institution data unavailable.</p>;
  }

  const { institution, summary, departmentBreakdown, industryDemandAndGaps } = data;

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900 text-white">
              <Building2 className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-semibold text-slate-900">
                {institution.name}
              </h1>
              <p className="mt-0.5 text-xs text-slate-600">
                {institution.code} · {institution.location} ·{" "}
                {institution.departments.length} Departments
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/institution/demand"
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <TrendingUp className="h-4 w-4" />
              Industry Skill Gaps
            </Link>
            <Link
              href="/institution/placement"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Target className="h-4 w-4 text-teal-600" />
              Placement Readiness
            </Link>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Students"
          value={summary.totalStudents}
          subtext={`${summary.assessmentParticipationRate}% assessment participation`}
          icon={<GraduationCap className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          label="Placement Ready"
          value={summary.placementReadyCount}
          subtext={`${summary.shortlistedStudentsCount} shortlisted · ${summary.selectedStudentsCount} selected`}
          icon={<Target className="h-5 w-5" />}
          accent="emerald"
        />
        <StatCard
          label="Active Faculty"
          value={summary.totalFaculty}
          subtext={`${summary.fdpCompletedCount} FDPs completed · ${summary.researchProjectsCount} research`}
          icon={<Users className="h-5 w-5" />}
          accent="teal"
        />
        <StatCard
          label="Open Employer Roles"
          value={summary.openJobsCount}
          subtext="Live industry demand benchmarks"
          icon={<TrendingUp className="h-5 w-5" />}
          accent="amber"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Industry Skill Demand vs. Student Average Proficiency"
            description="Highlights critical curriculum gaps from real employer job listings."
            action={
              <Link
                href="/institution/demand"
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                Launch workshop →
              </Link>
            }
          />
          <div className="h-72 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={industryDemandAndGaps.slice(0, 8)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="skillName" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 5]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar
                  dataKey="avgRequiredLevel"
                  name="Industry Required"
                  fill="#ea580c"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="studentAvgLevel"
                  name="Student Cohort Avg"
                  fill="#2563eb"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader
            title="Department Placement & Skill Summary"
            action={
              <Link
                href="/institution/departments"
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                Manage →
              </Link>
            }
          />
          <div className="divide-y divide-slate-100">
            {departmentBreakdown.map((d) => (
              <div
                key={d.departmentId}
                className="flex items-center justify-between gap-3 px-5 py-3.5 text-xs"
              >
                <div>
                  <p className="font-semibold text-slate-900">
                    {d.departmentName} ({d.code})
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {d.studentCount} students · {d.facultyCount} faculty · Avg{" "}
                    {d.avgProficiency}/5
                  </p>
                </div>
                <StatusPill status={`${d.readyCount} Ready`} />
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
