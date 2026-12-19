"use client";

import React from "react";
import { Calendar, GraduationCap, Presentation } from "lucide-react";
import { Card, CardHeader, StatCard } from "@/components/ui/Primitives";
import { useInstitutionAnalytics } from "@/hooks/useInstitutionAnalytics";
import { formatDate } from "@/lib/utils";

export default function InstitutionFdpPage() {
  const { data, loading } = useInstitutionAnalytics();

  if (loading || !data) {
    return <p className="text-xs text-slate-500">Loading FDP & training data...</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          FDP & Training Programs Monitoring
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          Track faculty upskilling programs and student-facing technical
          workshops.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Available FDPs"
          value={data.summary.totalFdpsAvailable}
          icon={<GraduationCap className="h-5 w-5" />}
          accent="blue"
        />
        <StatCard
          label="Faculty FDP Completions"
          value={data.summary.fdpCompletedCount}
          subtext={`${data.summary.fdpTotalRegistrations} total registrations`}
          icon={<GraduationCap className="h-5 w-5" />}
          accent="teal"
        />
        <StatCard
          label="Workshops & Events"
          value={data.summary.eventsCount}
          icon={<Presentation className="h-5 w-5" />}
          accent="amber"
        />
      </div>

      <Card>
        <CardHeader title="Scheduled Workshops & Industrial Training" />
        <div className="divide-y divide-slate-100">
          {data.events.map((ev) => (
            <div
              key={ev.id}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 text-xs"
            >
              <div>
                <p className="font-semibold text-slate-900">{ev.title}</p>
                <p className="mt-0.5 inline-flex items-center gap-1.5 text-[11px] text-slate-500">
                  <Calendar className="h-3.5 w-3.5" />
                  {ev.hostName} · {formatDate(ev.scheduledAt)}
                  {ev.targetSkill ? ` · Skill: ${ev.targetSkill.name}` : ""}
                </p>
              </div>
              <span className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                {ev.registrations.length} participant(s)
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
