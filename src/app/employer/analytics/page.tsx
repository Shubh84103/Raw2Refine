"use client";

import React, { useEffect, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardHeader } from "@/components/ui/Primitives";
import { apiFetch } from "@/lib/apiClient";

interface EmployerAnalytics {
  requiredSkillsDemand: Array<{
    skillName: string;
    jobCount: number;
    avgRequired: number;
  }>;
  applicantSkillDistribution: Array<{
    skillName: string;
    avgProficiency: number;
    applicantCount: number;
  }>;
  jobAvailability: Array<{
    jobId: string;
    title: string;
    applications: number;
    shortlisted: number;
    readyCandidates: number;
  }>;
}

export default function EmployerAnalyticsPage() {
  const [data, setData] = useState<EmployerAnalytics | null>(null);

  useEffect(() => {
    apiFetch("/api/employer/analytics")
      .then((r) => (r.ok ? r.json() : null))
      .then(setData)
      .catch(() => {});
  }, []);

  if (!data) {
    return <p className="text-xs text-slate-500">Loading demand analytics...</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          Industry Demand & Pipeline Analytics
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          Analyze skill demand across your open roles, applicant proficiency,
          and verified candidate readiness.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Most Frequently Required Skills"
            description="Number of open roles requiring each skill."
          />
          <div className="h-72 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.requiredSkillsDemand}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="skillName" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar
                  dataKey="jobCount"
                  name="Jobs Requiring Skill"
                  fill="#2563eb"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Skill Distribution Among Applicants"
            description="Average verified proficiency (0–5) across candidates who applied."
          />
          <div className="h-72 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.applicantSkillDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="skillName" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 5]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar
                  dataKey="avgProficiency"
                  name="Applicant Avg Proficiency"
                  fill="#0d9488"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader title="Job-Wise Talent Availability & Funnel" />
        <div className="h-72 p-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.jobAvailability}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="title" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar
                dataKey="readyCandidates"
                name="Ready Candidates (>=65% Match)"
                fill="#0d9488"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="applications"
                name="Applications"
                fill="#2563eb"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="shortlisted"
                name="Shortlisted"
                fill="#f59e0b"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
