"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Briefcase,
  Building2,
  CheckCircle2,
  FileCheck2,
  PlusCircle,
  UserCheck,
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
import { apiFetch } from "@/lib/apiClient";

interface EmployerAnalyticsPayload {
  employer: {
    companyName: string;
    industry: string;
    location: string;
    verified: boolean;
  };
  summary: {
    totalJobs: number;
    openJobs: number;
    totalApplications: number;
    shortlistedCount: number;
    selectedCount: number;
  };
  requiredSkillsDemand: Array<{
    skillName: string;
    jobCount: number;
    avgRequired: number;
  }>;
  jobAvailability: Array<{
    jobId: string;
    title: string;
    status: string;
    applications: number;
    shortlisted: number;
    readyCandidates: number;
  }>;
}

export default function EmployerOverviewPage() {
  const [data, setData] = useState<EmployerAnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch("/api/employer/analytics")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        setData(json);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="text-xs text-slate-500">Loading employer dashboard...</p>;
  }
  if (!data) {
    return <p className="text-xs text-rose-600">Employer dashboard unavailable.</p>;
  }

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-600 text-white">
              <Building2 className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-semibold text-slate-900">
                  {data.employer.companyName}
                </h1>
                {data.employer.verified ? <StatusPill status="VERIFIED" /> : null}
              </div>
              <p className="mt-0.5 text-xs text-slate-600">
                {data.employer.industry} · {data.employer.location}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/employer/post-job"
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <PlusCircle className="h-4 w-4" />
              Post Opportunity
            </Link>
            <Link
              href="/employer/candidates"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Users className="h-4 w-4 text-teal-600" />
              Discover Verified Talent
            </Link>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Open Roles"
          value={data.summary.openJobs}
          subtext={`${data.summary.totalJobs} total listings`}
          icon={<Briefcase className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          label="Applications"
          value={data.summary.totalApplications}
          subtext="Across all job postings"
          icon={<FileCheck2 className="h-5 w-5" />}
          accent="teal"
        />
        <StatCard
          label="Shortlisted"
          value={data.summary.shortlistedCount}
          subtext="Shortlisted & interview stage"
          icon={<UserCheck className="h-5 w-5" />}
          accent="amber"
        />
        <StatCard
          label="Selected Hires"
          value={data.summary.selectedCount}
          subtext="Verified skill-matched hires"
          icon={<CheckCircle2 className="h-5 w-5" />}
          accent="emerald"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader
            title="Required Skill Demand Across Your Roles"
            description="Average benchmark proficiency (0–5) required per skill."
          />
          <div className="h-72 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.requiredSkillsDemand}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="skillName" tick={{ fontSize: 11 }} />
                <YAxis domain={[0, 5]} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar
                  dataKey="avgRequired"
                  name="Avg Required Level"
                  fill="#0d9488"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader
            title="Job-Wise Verified Candidate Availability"
            description="Students achieving >= 65% verified skill match."
            action={
              <Link
                href="/employer/applications"
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                Manage pipeline →
              </Link>
            }
          />
          <div className="divide-y divide-slate-100">
            {data.jobAvailability.map((j) => (
              <div
                key={j.jobId}
                className="flex items-center justify-between gap-3 px-5 py-3.5 text-xs"
              >
                <div>
                  <p className="font-semibold text-slate-900">{j.title}</p>
                  <p className="text-[11px] text-slate-500">
                    {j.applications} applicants · {j.shortlisted} shortlisted
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
                    {j.readyCandidates} ready matches
                  </span>
                  <StatusPill status={j.status} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
