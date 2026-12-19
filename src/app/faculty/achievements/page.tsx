"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Lock, Trophy } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Primitives";
import { formatDate } from "@/lib/utils";
import { apiFetch } from "@/lib/apiClient";

export default function FacultyAchievementsPage() {
  const [badges, setBadges] = useState<
    Array<{
      id: string;
      badgeId: string;
      issuedAt: string;
      evidenceSummary?: string | null;
    }>
  >([]);
  const [allBadges, setAllBadges] = useState<
    Array<{
      id: string;
      name: string;
      description: string;
      criteriaText: string;
    }>
  >([]);

  useEffect(() => {
    apiFetch("/api/faculty/portfolio")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setBadges(d.badges ?? []);
          setAllBadges(d.allBadges ?? []);
        }
      })
      .catch(() => {});
  }, []);

  const earnedMap = new Map(badges.map((b) => [b.badgeId, b]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          Faculty Achievements & Badges
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          Awarded automatically upon FDP completion, verified workshops, and
          approved industry research.
        </p>
      </div>
      <Card>
        <CardHeader title="Faculty Recognition Credentials" />
        <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
          {allBadges.map((b) => {
            const unlocked = earnedMap.get(b.id);
            return (
              <div
                key={b.id}
                className={`rounded-xl border p-4 ${
                  unlocked
                    ? "border-indigo-200 bg-indigo-50/40"
                    : "border-slate-200 bg-slate-50 opacity-80"
                }`}
              >
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                      unlocked
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-200 text-slate-500"
                    }`}
                  >
                    {unlocked ? (
                      <Trophy className="h-4 w-4" />
                    ) : (
                      <Lock className="h-4 w-4" />
                    )}
                  </div>
                  <span className="text-[10px] font-semibold text-slate-600">
                    {unlocked ? "VERIFIED" : "LOCKED"}
                  </span>
                </div>
                <h3 className="mt-3 text-sm font-semibold text-slate-900">
                  {b.name}
                </h3>
                <p className="mt-1 text-xs text-slate-600">{b.description}</p>
                <p className="mt-2 text-[11px] text-slate-500">
                  Criteria: {b.criteriaText}
                </p>
                {unlocked ? (
                  <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Issued {formatDate(unlocked.issuedAt)}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
