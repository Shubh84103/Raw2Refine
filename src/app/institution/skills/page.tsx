"use client";

import React from "react";
import { Award, ClipboardCheck, FolderGit2, Trophy } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardHeader, StatCard } from "@/components/ui/Primitives";
import { useInstitutionAnalytics } from "@/hooks/useInstitutionAnalytics";

export default function InstitutionSkillsAnalyticsPage() {
  const { data, loading } = useInstitutionAnalytics();

  if (loading || !data) {
    return <p className="text-xs text-slate-500">Loading skill analytics...</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          Student Skill Analytics
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          Cohort-wide verified skill proficiency, assessment participation, and
          badge distribution.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Assessment Participation"
          value={`${data.summary.assessmentParticipationRate}%`}
          subtext={`${data.summary.studentsWithAssessments} of ${data.summary.totalStudents} students`}
          icon={<ClipboardCheck className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          label="Avg Verified Proficiency"
          value={`${data.summary.avgSkillProficiency} / 5`}
          icon={<Award className="h-5 w-5" />}
          accent="teal"
        />
        <StatCard
          label="Avg Portfolio Completion"
          value={`${data.summary.avgPortfolioCompletion}%`}
          icon={<FolderGit2 className="h-5 w-5" />}
          accent="amber"
        />
        <StatCard
          label="Earned Student Badges"
          value={data.summary.totalStudentBadges}
          icon={<Trophy className="h-5 w-5" />}
          accent="emerald"
        />
      </div>

      <Card>
        <CardHeader
          title="Cohort Skill Distribution (Verified Proficiency 0–5)"
          description="Average verified proficiency per skill across assessed students."
        />
        <div className="h-80 p-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.skillDistribution}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="skillName" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 5]} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar
                dataKey="avgProficiency"
                name="Avg Verified Level"
                fill="#2563eb"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
