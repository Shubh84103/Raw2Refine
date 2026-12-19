"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Calendar, CheckCircle2, GraduationCap } from "lucide-react";
import { Card, StatusPill } from "@/components/ui/Primitives";
import { formatDate } from "@/lib/utils";
import { apiFetch } from "@/lib/apiClient";

interface FdpRow {
  id: string;
  title: string;
  organizer: string;
  domain: string;
  mode: string;
  startDate: string;
  endDate: string;
  durationHours: number;
  description: string;
  status: string;
  targetSkill?: { name: string } | null;
  participations: Array<{
    id: string;
    status: string;
    verifiedByInstitution: boolean;
    completionDate?: string | null;
  }>;
}

export default function FacultyFdpsPage() {
  const [fdps, setFdps] = useState<FdpRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    const res = await apiFetch("/api/faculty/fdps");
    if (res.ok) {
      const data = await res.json();
      setFdps(data.fdps ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function handleAction(fdpId: string, action: "REGISTER" | "COMPLETE") {
    const res = await apiFetch("/api/faculty/fdps", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fdpId, action }),
    });
    if (res.ok) {
      setNotice(
        action === "COMPLETE"
          ? "FDP marked completed! Your faculty portfolio and achievement badges updated automatically."
          : "Registered for FDP."
      );
      await load();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          Faculty Development Programs (FDPs)
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          Register for industry-aligned FDPs, track completion, and sync
          verified credentials to your faculty portfolio.
        </p>
      </div>

      {notice ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          {notice}
        </div>
      ) : null}

      {loading ? (
        <p className="text-xs text-slate-500">Loading FDPs...</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {fdps.map((f) => {
            const p = f.participations[0];
            return (
              <Card key={f.id} className="flex flex-col justify-between p-5">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                      {f.domain} · {f.mode}
                    </span>
                    <StatusPill status={p ? p.status : f.status} />
                  </div>
                  <h3 className="mt-3 flex items-start gap-2 text-base font-semibold text-slate-900">
                    <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                    {f.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">{f.description}</p>
                  <p className="mt-2.5 inline-flex items-center gap-1.5 text-[11px] text-slate-500">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDate(f.startDate)} – {formatDate(f.endDate)} ·{" "}
                    {f.durationHours}h · {f.organizer}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  {p?.verifiedByInstitution ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Institution Verified
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-400">
                      {f.targetSkill ? `Skill: ${f.targetSkill.name}` : "FDP"}
                    </span>
                  )}

                  {!p ? (
                    <button
                      type="button"
                      onClick={() => handleAction(f.id, "REGISTER")}
                      className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                    >
                      Register for FDP
                    </button>
                  ) : p.status !== "COMPLETED" ? (
                    <button
                      type="button"
                      onClick={() => handleAction(f.id, "COMPLETE")}
                      className="rounded-lg bg-teal-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                    >
                      Mark Completed
                    </button>
                  ) : (
                    <span className="text-xs font-semibold text-emerald-700">
                      Completed
                    </span>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
