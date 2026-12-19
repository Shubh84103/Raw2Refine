"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Award,
  CheckCircle2,
  ClipboardCheck,
  GraduationCap,
  Microscope,
  Presentation,
  Trophy,
} from "lucide-react";
import { Card, CardHeader, StatCard, StatusPill } from "@/components/ui/Primitives";
import { formatDate } from "@/lib/utils";
import { apiFetch } from "@/lib/apiClient";

interface FacultyPortfolioPayload {
  faculty: {
    designation: string;
    qualifications: string;
    areasOfExpertise: string[];
    user: { name: string; email: string };
    institution: { name: string };
    department: { name: string };
    fdpParticipations: Array<{
      id: string;
      status: string;
      fdp: { title: string; organizer: string };
    }>;
    researchProjects: Array<{
      id: string;
      title: string;
      sponsorName: string;
      status: string;
    }>;
    consultancyProjects: Array<{
      id: string;
      title: string;
      clientOrganization: string;
      status: string;
    }>;
  };
  verifiedSkills: Array<{ id: string; proficiencyLevel: number; skill: { name: string } }>;
  badges: Array<{ id: string; badge: { name: string } }>;
  eventsOrganized: Array<{
    id: string;
    title: string;
    type: string;
    scheduledAt: string;
    _count: { registrations: number };
  }>;
  portfolio?: {
    completenessScore: number;
    activities: Array<{
      id: string;
      activityType: string;
      title: string;
      date: string;
    }>;
  } | null;
}

export default function FacultyOverviewPage() {
  const [data, setData] = useState<FacultyPortfolioPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch("/api/faculty/portfolio")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        setData(json);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="text-xs text-slate-500">Loading faculty dashboard...</p>;
  }
  if (!data?.faculty) {
    return <p className="text-xs text-rose-600">Faculty dashboard unavailable.</p>;
  }

  const f = data.faculty;
  const completedFdps = f.fdpParticipations.filter(
    (p) => p.status === "COMPLETED"
  ).length;

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-indigo-600 text-lg font-semibold text-white">
              {f.user.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h1 className="text-xl font-semibold text-slate-900">
                {f.user.name}
              </h1>
              <p className="mt-0.5 text-xs text-slate-600">
                {f.designation} · {f.department.name} · {f.institution.name}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {f.qualifications}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/faculty/workshops"
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Presentation className="h-4 w-4" />
              Host / Verify Workshop
            </Link>
            <Link
              href="/faculty/assessments"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ClipboardCheck className="h-4 w-4 text-teal-600" />
              Skill Assessment
            </Link>
          </div>
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="FDPs Completed"
          value={completedFdps}
          subtext={`${f.fdpParticipations.length} total enrolled`}
          icon={<GraduationCap className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          label="Research & Consultancy"
          value={f.researchProjects.length + f.consultancyProjects.length}
          subtext="Industry & academic projects"
          icon={<Microscope className="h-5 w-5" />}
          accent="teal"
        />
        <StatCard
          label="Workshops Conducted"
          value={data.eventsOrganized.length}
          subtext="With student verification"
          icon={<Presentation className="h-5 w-5" />}
          accent="amber"
        />
        <StatCard
          label="Verified Badges"
          value={data.badges.length}
          subtext={`${data.verifiedSkills.length} verified skills`}
          icon={<Trophy className="h-5 w-5" />}
          accent="emerald"
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Workshops & Training Conducted"
            action={
              <Link
                href="/faculty/workshops"
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                Verify attendance →
              </Link>
            }
          />
          <div className="divide-y divide-slate-100">
            {data.eventsOrganized.length === 0 ? (
              <p className="p-5 text-xs text-slate-500">
                No workshops organized yet.
              </p>
            ) : (
              data.eventsOrganized.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{ev.title}</p>
                    <p className="text-[11px] text-slate-500">
                      {ev.type.replace("_", " ")} · {formatDate(ev.scheduledAt)}
                    </p>
                  </div>
                  <span className="rounded-md bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
                    {ev._count.registrations} registered
                  </span>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Research & Consultancy Pipeline"
            action={
              <Link
                href="/faculty/research"
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                Manage projects →
              </Link>
            }
          />
          <div className="divide-y divide-slate-100">
            {f.researchProjects.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between gap-3 px-5 py-3.5 text-xs"
              >
                <div>
                  <p className="font-semibold text-slate-900">{r.title}</p>
                  <p className="text-[11px] text-slate-500">
                    Research · Sponsor: {r.sponsorName}
                  </p>
                </div>
                <StatusPill status={r.status} />
              </div>
            ))}
            {f.consultancyProjects.map((c) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-3 px-5 py-3.5 text-xs"
              >
                <div>
                  <p className="font-semibold text-slate-900">{c.title}</p>
                  <p className="text-[11px] text-slate-500">
                    Consultancy · Client: {c.clientOrganization}
                  </p>
                </div>
                <StatusPill status={c.status} />
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Recent Auto-Synced Faculty Portfolio Activities"
          action={
            <Link
              href="/faculty/portfolio"
              className="text-xs font-semibold text-blue-600 hover:underline"
            >
              View full portfolio →
            </Link>
          }
        />
        <div className="divide-y divide-slate-100">
          {(data.portfolio?.activities ?? []).slice(0, 5).map((act) => (
            <div
              key={act.id}
              className="flex items-center justify-between px-5 py-3 text-xs"
            >
              <span className="inline-flex items-center gap-2 font-medium text-slate-900">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                {act.title}
              </span>
              <span className="text-slate-500">
                <Award className="mr-1 inline h-3.5 w-3.5 text-blue-600" />
                {act.activityType} · {formatDate(act.date)}
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
