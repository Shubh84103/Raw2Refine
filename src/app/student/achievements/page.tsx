"use client";

import React, { useEffect, useState } from "react";
import { Award, CheckCircle2, Lock, Trophy } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Primitives";
import { formatDate } from "@/lib/utils";
import { apiFetch } from "@/lib/apiClient";

interface BadgeDef {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: "MASTERY" | "PARTICIPATION";
  criteriaText: string;
}

interface EarnedBadge {
  id: string;
  badgeId: string;
  issuedAt: string;
  verificationStatus: string;
  evidenceSummary?: string | null;
  badge: BadgeDef;
}

export default function StudentAchievementsPage() {
  const [earned, setEarned] = useState<EarnedBadge[]>([]);
  const [allBadges, setAllBadges] = useState<BadgeDef[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiFetch("/api/student/overview")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) {
          setEarned(data.badges ?? []);
          setAllBadges(data.allBadges ?? []);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="text-xs text-slate-500">Loading achievements...</p>;
  }

  const earnedMap = new Map(earned.map((e) => [e.badgeId, e]));
  const masteryBadges = allBadges.filter((b) => b.category === "MASTERY");
  const participationBadges = allBadges.filter(
    (b) => b.category === "PARTICIPATION"
  );

  function renderSection(
    title: string,
    description: string,
    items: BadgeDef[]
  ) {
    return (
      <Card>
        <CardHeader title={title} description={description} />
        <div className="grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((b) => {
            const unlocked = earnedMap.get(b.id);
            return (
              <div
                key={b.id}
                className={`rounded-xl border p-4 transition ${
                  unlocked
                    ? "border-blue-200 bg-blue-50/40"
                    : "border-slate-200 bg-slate-50/60 opacity-80"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div
                    className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                      unlocked
                        ? "bg-blue-600 text-white"
                        : "bg-slate-200 text-slate-500"
                    }`}
                  >
                    {unlocked ? (
                      <Trophy className="h-4 w-4" />
                    ) : (
                      <Lock className="h-4 w-4" />
                    )}
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      unlocked
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {unlocked ? "VERIFIED" : "LOCKED"}
                  </span>
                </div>
                <h3 className="mt-3 text-sm font-semibold text-slate-900">
                  {b.name}
                </h3>
                <p className="mt-1 text-xs text-slate-600">{b.description}</p>
                <p className="mt-2 text-[11px] font-medium text-slate-500">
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
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          Achievements & Verified Badges
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          Skill-mastery badges require verified assessment evidence;
          participation badges reflect verified workshops, projects, and
          internships.
        </p>
      </div>

      {renderSection(
        "Skill Mastery Badges (Assessment-Evidence Required)",
        "Awarded automatically by the backend badge engine only after verified platform assessments.",
        masteryBadges
      )}

      {renderSection(
        "Participation & Milestone Badges",
        "Awarded for verified workshop completions, hackathons, projects, and internships.",
        participationBadges
      )}
    </div>
  );
}
