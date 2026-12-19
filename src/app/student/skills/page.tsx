"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Award, Info, ShieldCheck } from "lucide-react";
import {
  Card,
  CardHeader,
  ProgressBar,
  StatusPill,
} from "@/components/ui/Primitives";
import { getProficiencyLabel } from "@/types/portal";
import { formatDate } from "@/lib/utils";
import { apiFetch } from "@/lib/apiClient";

interface VerifiedSkillRow {
  id: string;
  proficiencyLevel: number;
  latestScore: number;
  averageScore: number;
  assessmentCount: number;
  verificationStatus: string;
  lastAssessedAt?: string | null;
  progressHistory?: Array<{
    assessmentTitle: string;
    score: number;
    difficulty: string;
    date: string;
  }> | null;
  skill: { id: string; name: string; category: string; description: string };
}

export default function StudentVerifiedSkillsPage() {
  const [skills, setSkills] = useState<VerifiedSkillRow[]>([]);
  const [methodology, setMethodology] = useState<{
    title: string;
    summary: string;
    formula: string;
    rules: string[];
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch("/api/student/overview")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setSkills(data.verifiedSkills ?? []);
          setMethodology(data.scoringMethodology ?? null);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="text-xs text-slate-500">Loading verified skills...</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Verified Skills Matrix
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            0–5 proficiency levels derived strictly from platform assessments.
          </p>
        </div>
        <Link
          href="/student/assessments"
          className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          Take New Assessment
        </Link>
      </div>

      {/* Transparent Scoring Methodology */}
      {methodology ? (
        <Card className="border-blue-200 bg-blue-50/40 p-5">
          <div className="flex items-start gap-3">
            <Info className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                {methodology.title}
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                {methodology.summary}
              </p>
              <p className="mt-2 rounded-md border border-blue-200 bg-white px-3 py-2 font-mono text-[11px] text-blue-900">
                {methodology.formula}
              </p>
              <ul className="mt-2 space-y-1 text-xs text-slate-600">
                {methodology.rules.map((r) => (
                  <li key={r} className="flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-teal-600" />
                    {r}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Card>
      ) : null}

      <div className="grid gap-4 md:grid-cols-2">
        {skills.map((vs) => (
          <Card key={vs.id} className="p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-medium text-slate-500">
                  {vs.skill.category}
                </span>
                <h3 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                  <Award className="h-4 w-4 text-blue-600" />
                  {vs.skill.name}
                </h3>
              </div>
              <StatusPill status={vs.verificationStatus} />
            </div>

            <div className="mt-4 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-700">
                  Proficiency: {vs.proficiencyLevel} / 5.0 (
                  {getProficiencyLabel(vs.proficiencyLevel)})
                </span>
                <span className="text-slate-500">
                  Latest: {vs.latestScore}%
                </span>
              </div>
              <ProgressBar value={vs.proficiencyLevel} max={5} color="blue" />
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg border border-slate-100 bg-slate-50 p-3 text-center text-[11px]">
              <div>
                <p className="text-slate-500">Assessments</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {vs.assessmentCount}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Mean Score</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {vs.averageScore}%
                </p>
              </div>
              <div>
                <p className="text-slate-500">Last Verified</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {formatDate(vs.lastAssessedAt)}
                </p>
              </div>
            </div>

            {Array.isArray(vs.progressHistory) &&
            vs.progressHistory.length > 0 ? (
              <div className="mt-3 border-t border-slate-100 pt-2.5">
                <p className="text-[11px] font-medium text-slate-500">
                  Evidence History
                </p>
                <div className="mt-1 space-y-1">
                  {vs.progressHistory.map((h, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between text-[11px] text-slate-600"
                    >
                      <span className="truncate">{h.assessmentTitle}</span>
                      <span className="font-semibold text-slate-800">
                        {h.score}% ({h.difficulty})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </Card>
        ))}
      </div>
    </div>
  );
}
