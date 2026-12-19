"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  Briefcase,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  Radar,
  TrendingUp,
  Trophy,
} from "lucide-react";
import {
  Card,
  CardHeader,
  ProgressBar,
  StatCard,
  StatusPill,
} from "@/components/ui/Primitives";
import { formatDate } from "@/lib/utils";
import { apiFetch } from "@/lib/apiClient";

interface StudentOverviewData {
  user: {
    id: string;
    name: string;
    email: string;
    studentProfile?: {
      yearOfStudy: number;
      institution: { name: string; location: string };
      department: { name: string; code: string };
      academicRecord?: { currentCgpa: number } | null;
    } | null;
  };
  stats: {
    cgpa: number;
    completedAssessments: number;
    verifiedSkills: number;
    earnedBadges: number;
    activeApplications: number;
    portfolioCompleteness: number;
  };
  verifiedSkills: Array<{
    id: string;
    proficiencyLevel: number;
    latestScore: number;
    skill: { name: string; category: string };
  }>;
  upcomingEvents: Array<{
    id: string;
    title: string;
    type: string;
    hostName: string;
    scheduledAt: string;
    venueOrLink: string;
    targetSkill?: { name: string } | null;
    registrations: Array<{ status: string }>;
  }>;
  recentActivities: Array<{
    id: string;
    activityType: string;
    title: string;
    organization?: string | null;
    date: string;
  }>;
  applications: Array<{
    id: string;
    status: string;
    matchScoreSnapshot: number;
    job: {
      title: string;
      employer: { companyName: string };
    };
  }>;
}

export default function StudentOverviewPage() {
  const [data, setData] = useState<StudentOverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch("/api/student/overview")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        setData(json);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="text-xs text-slate-500">Loading student overview...</p>;
  }

  if (!data?.user) {
    return (
      <p className="text-xs text-rose-600">Unable to load student overview.</p>
    );
  }

  const sp = data.user.studentProfile;

  return (
    <div className="space-y-6">
      {/* Identity Banner */}
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-teal-600 text-lg font-semibold text-white">
              {data.user.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h1 className="text-xl font-semibold text-slate-900">
                {data.user.name}
              </h1>
              <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <GraduationCap className="h-3.5 w-3.5 text-blue-600" />
                  {sp?.institution.name}
                </span>
                <span>·</span>
                <span>{sp?.department.name}</span>
                <span>·</span>
                <span>Year {sp?.yearOfStudy}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              href="/student/compare"
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
            >
              <Radar className="h-4 w-4" />
              Compare Skills vs Companies
            </Link>
            <Link
              href="/student/assessments"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <ClipboardCheck className="h-4 w-4 text-teal-600" />
              Take Assessment
            </Link>
          </div>
        </div>
      </Card>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          label="Academic CGPA"
          value={data.stats.cgpa.toFixed(1)}
          subtext="Separate from skill score"
          icon={<GraduationCap className="h-5 w-5" />}
          accent="slate"
        />
        <StatCard
          label="Assessments"
          value={data.stats.completedAssessments}
          subtext="Server-verified attempts"
          icon={<ClipboardCheck className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          label="Verified Skills"
          value={data.stats.verifiedSkills}
          subtext="Evidence-based 0–5"
          icon={<Award className="h-5 w-5" />}
          accent="teal"
        />
        <StatCard
          label="Earned Badges"
          value={data.stats.earnedBadges}
          subtext="Mastery & participation"
          icon={<Trophy className="h-5 w-5" />}
          accent="amber"
        />
        <StatCard
          label="Active Applications"
          value={data.stats.activeApplications}
          subtext={`Portfolio ${data.stats.portfolioCompleteness}% complete`}
          icon={<Briefcase className="h-5 w-5" />}
          accent="emerald"
        />
      </div>

      {/* Main Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Verified Skills Snapshot */}
        <Card className="lg:col-span-7">
          <CardHeader
            title="Verified Skill Proficiency"
            description="Calculated strictly from platform assessments."
            action={
              <Link
                href="/student/skills"
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                View methodology →
              </Link>
            }
          />
          <div className="space-y-3.5 p-5">
            {data.verifiedSkills.slice(0, 6).map((vs) => (
              <div key={vs.id} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-800">
                    {vs.skill.name}
                  </span>
                  <span className="font-semibold text-slate-700">
                    {vs.proficiencyLevel} / 5.0{" "}
                    <span className="font-normal text-slate-400">
                      (Latest {vs.latestScore}%)
                    </span>
                  </span>
                </div>
                <ProgressBar
                  value={vs.proficiencyLevel}
                  max={5}
                  color="blue"
                />
              </div>
            ))}
          </div>
        </Card>

        {/* Active Applications */}
        <Card className="lg:col-span-5">
          <CardHeader
            title="Application Pipeline"
            description="Live status synced with employer hiring updates."
            action={
              <Link
                href="/student/applications"
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                All applications →
              </Link>
            }
          />
          <div className="divide-y divide-slate-100">
            {data.applications.length === 0 ? (
              <p className="p-5 text-xs text-slate-500">
                No job applications yet. Explore Opportunities to apply!
              </p>
            ) : (
              data.applications.slice(0, 5).map((app) => (
                <div
                  key={app.id}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {app.job.title}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {app.job.employer.companyName} · {app.matchScoreSnapshot}%
                      match
                    </p>
                  </div>
                  <StatusPill status={app.status} />
                </div>
              ))
            )}
          </div>
        </Card>
      </div>

      {/* Upcoming Workshops & Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Upcoming Workshops & Events"
            description="Faculty & industry-led training programs."
            action={
              <Link
                href="/student/recommendations"
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                Browse & register →
              </Link>
            }
          />
          <div className="divide-y divide-slate-100">
            {data.upcomingEvents.map((ev) => (
              <div
                key={ev.id}
                className="flex items-start justify-between gap-3 px-5 py-3.5 text-xs"
              >
                <div>
                  <p className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                    <Calendar className="h-3.5 w-3.5 text-teal-600" />
                    {ev.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {ev.hostName} · {formatDate(ev.scheduledAt)}
                  </p>
                </div>
                {ev.registrations[0] ? (
                  <StatusPill status={ev.registrations[0].status} />
                ) : (
                  <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600">
                    Open
                  </span>
                )}
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Recent Verified Portfolio Activity"
            description="Automatically logged on assessment & workshop completion."
            action={
              <Link
                href="/student/portfolio"
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                Full portfolio →
              </Link>
            }
          />
          <div className="divide-y divide-slate-100">
            {data.recentActivities.map((act) => (
              <div
                key={act.id}
                className="flex items-start justify-between gap-3 px-5 py-3.5 text-xs"
              >
                <div>
                  <p className="inline-flex items-center gap-1.5 font-medium text-slate-900">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    {act.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {act.organization} · {formatDate(act.date)}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                  <TrendingUp className="h-3 w-3" />
                  {act.activityType}
                </span>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
