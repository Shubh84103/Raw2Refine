"use client";

import React, { useEffect, useState } from "react";
import { Award, CheckCircle2, GraduationCap, Microscope, Trophy } from "lucide-react";
import { Card, CardHeader, ProgressBar, StatusPill } from "@/components/ui/Primitives";
import { formatDate } from "@/lib/utils";
import { apiFetch } from "@/lib/apiClient";

interface FacultyPortfolioResponse {
  faculty: {
    designation: string;
    qualifications: string;
    teachingSubjects: string[];
    areasOfExpertise: string[];
    yearsExperience: number;
    user: { name: string; email: string };
    institution: { name: string; location: string };
    department: { name: string };
    fdpParticipations: Array<{
      id: string;
      status: string;
      verifiedByInstitution: boolean;
      fdp: { title: string; organizer: string; durationHours: number };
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
  verifiedSkills: Array<{
    id: string;
    proficiencyLevel: number;
    skill: { name: string };
  }>;
  badges: Array<{
    id: string;
    issuedAt: string;
    evidenceSummary?: string | null;
    badge: { name: string; description: string };
  }>;
  eventsOrganized: Array<{
    id: string;
    title: string;
    type: string;
    scheduledAt: string;
  }>;
  portfolio?: {
    completenessScore: number;
    activities: Array<{
      id: string;
      activityType: string;
      title: string;
      organization?: string | null;
      date: string;
    }>;
  } | null;
}

export default function FacultyPortfolioPage() {
  const [data, setData] = useState<FacultyPortfolioResponse | null>(null);

  useEffect(() => {
    apiFetch("/api/faculty/portfolio")
      .then((r) => (r.ok ? r.json() : null))
      .then(setData)
      .catch(() => {});
  }, []);

  if (!data?.faculty) {
    return <p className="text-xs text-slate-500">Loading faculty portfolio...</p>;
  }

  const f = data.faculty;

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-slate-900">
              {f.user.name} — Academician Portfolio
            </h1>
            <p className="mt-1 text-xs text-slate-600">
              {f.designation} · {f.department.name} · {f.institution.name}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {f.qualifications} · {f.yearsExperience} years experience
            </p>
          </div>
          <div className="w-56 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="flex justify-between text-xs font-medium">
              <span>Portfolio Score</span>
              <span>{data.portfolio?.completenessScore ?? 0}%</span>
            </div>
            <div className="mt-1.5">
              <ProgressBar value={data.portfolio?.completenessScore ?? 0} color="teal" />
            </div>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="FDPs & Industrial Training" />
          <div className="divide-y divide-slate-100">
            {f.fdpParticipations.map((fp) => (
              <div key={fp.id} className="flex items-center justify-between gap-3 px-5 py-3.5 text-xs">
                <div>
                  <p className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                    <GraduationCap className="h-3.5 w-3.5 text-blue-600" />
                    {fp.fdp.title}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {fp.fdp.organizer} · {fp.fdp.durationHours}h
                  </p>
                </div>
                <StatusPill status={fp.status} />
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Research, Consultancy & Workshops Conducted" />
          <div className="divide-y divide-slate-100">
            {f.researchProjects.map((r) => (
              <div key={r.id} className="flex items-center justify-between px-5 py-3 text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-slate-900">
                  <Microscope className="h-3.5 w-3.5 text-indigo-600" />
                  {r.title} ({r.sponsorName})
                </span>
                <StatusPill status={r.status} />
              </div>
            ))}
            {f.consultancyProjects.map((c) => (
              <div key={c.id} className="flex items-center justify-between px-5 py-3 text-xs">
                <span className="font-medium text-slate-900">
                  {c.title} ({c.clientOrganization})
                </span>
                <StatusPill status={c.status} />
              </div>
            ))}
            {data.eventsOrganized.map((ev) => (
              <div key={ev.id} className="flex items-center justify-between px-5 py-3 text-xs">
                <span className="font-medium text-slate-900">
                  Conducted: {ev.title}
                </span>
                <span className="text-slate-500">{formatDate(ev.scheduledAt)}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Verified Faculty Skills" />
          <div className="space-y-3 p-5">
            {data.verifiedSkills.length === 0 ? (
              <p className="text-xs text-slate-500">
                Take an assessment in Skill Assessment to verify technical skills.
              </p>
            ) : (
              data.verifiedSkills.map((vs) => (
                <div key={vs.id} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="inline-flex items-center gap-1 font-medium">
                      <Award className="h-3.5 w-3.5 text-blue-600" />
                      {vs.skill.name}
                    </span>
                    <span>{vs.proficiencyLevel} / 5</span>
                  </div>
                  <ProgressBar value={vs.proficiencyLevel} max={5} />
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Faculty Achievement Badges" />
          <div className="space-y-2.5 p-5">
            {data.badges.map((ub) => (
              <div key={ub.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                <p className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                  <Trophy className="h-3.5 w-3.5 text-amber-500" />
                  {ub.badge.name}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-600">
                  {ub.evidenceSummary || ub.badge.description}
                </p>
                <p className="mt-1 inline-flex items-center gap-1 text-[10px] text-emerald-700">
                  <CheckCircle2 className="h-3 w-3" />
                  Verified {formatDate(ub.issuedAt)}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
