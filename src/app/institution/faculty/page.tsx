"use client";

import React from "react";
import { GraduationCap, Microscope, Trophy, Users } from "lucide-react";
import { Card, CardHeader, StatCard } from "@/components/ui/Primitives";
import { useInstitutionAnalytics } from "@/hooks/useInstitutionAnalytics";

export default function InstitutionFacultyPage() {
  const { data, loading } = useInstitutionAnalytics();

  if (loading || !data) {
    return <p className="text-xs text-slate-500">Loading faculty records...</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          Faculty Development & Research Directory
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          Monitor faculty FDP completions, industrial training, sponsored
          research, and consultancy activity.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Active Faculty"
          value={data.summary.totalFaculty}
          icon={<Users className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          label="FDP Completions"
          value={data.summary.fdpCompletedCount}
          subtext={`${data.summary.fdpTotalRegistrations} registrations`}
          icon={<GraduationCap className="h-5 w-5" />}
          accent="teal"
        />
        <StatCard
          label="Research & Consultancy"
          value={
            data.summary.researchProjectsCount +
            data.summary.consultancyProjectsCount
          }
          icon={<Microscope className="h-5 w-5" />}
          accent="amber"
        />
        <StatCard
          label="Faculty Badges"
          value={data.summary.facultyBadgeCount}
          icon={<Trophy className="h-5 w-5" />}
          accent="emerald"
        />
      </div>

      <Card>
        <CardHeader title="Faculty Members" />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50 text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Faculty</th>
                <th className="px-5 py-3">Department</th>
                <th className="px-5 py-3">Designation</th>
                <th className="px-5 py-3">FDPs Completed</th>
                <th className="px-5 py-3">Research</th>
                <th className="px-5 py-3">Consultancy</th>
                <th className="px-5 py-3">Badges</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.facultyList.map((f) => (
                <tr key={f.id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3 font-semibold text-slate-900">
                    {f.name}
                  </td>
                  <td className="px-5 py-3 text-slate-600">{f.department}</td>
                  <td className="px-5 py-3 text-slate-600">{f.designation}</td>
                  <td className="px-5 py-3 font-medium">
                    {f.fdpCompleted} / {f.fdpCount}
                  </td>
                  <td className="px-5 py-3">{f.researchCount}</td>
                  <td className="px-5 py-3">{f.consultancyCount}</td>
                  <td className="px-5 py-3 font-semibold text-indigo-700">
                    {f.badgeCount}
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
