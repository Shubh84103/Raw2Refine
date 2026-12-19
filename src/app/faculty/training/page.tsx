"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Calendar, Factory } from "lucide-react";
import { Card, StatusPill } from "@/components/ui/Primitives";
import { formatDate } from "@/lib/utils";
import { apiFetch } from "@/lib/apiClient";

interface EventRow {
  id: string;
  title: string;
  type: string;
  description: string;
  hostName: string;
  scheduledAt: string;
  durationHours: number;
  venueOrLink: string;
  registrations: Array<{ status: string }>;
}

export default function FacultyIndustrialTrainingPage() {
  const [programs, setPrograms] = useState<EventRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const res = await apiFetch("/api/student/events");
    if (res.ok) {
      const data = await res.json();
      setPrograms(
        (data.events ?? []).filter(
          (e: EventRow) => e.type === "INDUSTRIAL_TRAINING"
        )
      );
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function joinTraining(eventId: string) {
    const res = await apiFetch("/api/student/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId }),
    });
    if (res.ok) {
      setMsg("Registered for industrial training program!");
      await load();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          Faculty Industrial Training Programs
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          Participate in industry immersion and hands-on engineering training
          with partner employers.
        </p>
      </div>

      {msg ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          {msg}
        </div>
      ) : null}

      {loading ? (
        <p className="text-xs text-slate-500">Loading training programs...</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {programs.map((p) => {
            const reg = p.registrations[0];
            return (
              <Card key={p.id} className="p-5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700">
                    <Factory className="h-4 w-4" />
                    Industrial Training
                  </span>
                  {reg ? <StatusPill status={reg.status} /> : null}
                </div>
                <h3 className="mt-2.5 text-base font-semibold text-slate-900">
                  {p.title}
                </h3>
                <p className="mt-1 text-xs text-slate-600">{p.description}</p>
                <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-slate-500">
                  <Calendar className="h-3.5 w-3.5" />
                  {formatDate(p.scheduledAt)} · {p.durationHours}h ·{" "}
                  {p.venueOrLink}
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-[11px] text-slate-500">{p.hostName}</span>
                  {!reg ? (
                    <button
                      type="button"
                      onClick={() => joinTraining(p.id)}
                      className="rounded-lg bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                    >
                      Enroll in Training
                    </button>
                  ) : null}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
