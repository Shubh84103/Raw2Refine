"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Plus, Presentation } from "lucide-react";
import { Card, CardHeader, StatusPill } from "@/components/ui/Primitives";
import { formatDate } from "@/lib/utils";
import { apiFetch } from "@/lib/apiClient";

interface SkillOpt {
  id: string;
  name: string;
}

interface WorkshopItem {
  id: string;
  title: string;
  type: string;
  description: string;
  category: string;
  hostName: string;
  scheduledAt: string;
  durationHours: number;
  venueOrLink: string;
  targetSkill?: { name: string } | null;
  registrations: Array<{
    id: string;
    status: string;
    user: {
      id: string;
      name: string;
      email: string;
      role: string;
      studentProfile?: { department: { name: string } } | null;
    };
  }>;
}

export default function FacultyWorkshopsPage() {
  const [events, setEvents] = useState<WorkshopItem[]>([]);
  const [skills, setSkills] = useState<SkillOpt[]>([]);
  const [showCreate, setShowCreate] = useState(false);
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState("");
  const [type, setType] = useState<
    "WORKSHOP" | "INDUSTRIAL_TRAINING" | "SEMINAR" | "HACKATHON"
  >("WORKSHOP");
  const [category, setCategory] = useState("Artificial Intelligence");
  const [targetSkillId, setTargetSkillId] = useState("");
  const [hostName, setHostName] = useState("Faculty & Industry Mentors");
  const [scheduledAt, setScheduledAt] = useState(
    new Date(Date.now() + 86400000 * 5).toISOString().slice(0, 10)
  );
  const [durationHours, setDurationHours] = useState(6);
  const [venueOrLink, setVenueOrLink] = useState("AI Innovation Lab / Hybrid");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const [wRes, sRes] = await Promise.all([
      apiFetch("/api/faculty/workshops"),
      apiFetch("/api/skills"),
    ]);
    if (wRes.ok) {
      const wd = await wRes.json();
      setEvents(wd.events ?? []);
    }
    if (sRes.ok) {
      const sd = await sRes.json();
      setSkills(sd.skills ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function createWorkshop(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch("/api/faculty/workshops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          type,
          category,
          targetSkillId: targetSkillId || null,
          hostName,
          scheduledAt,
          durationHours,
          venueOrLink,
          description,
        }),
      });
      if (res.ok) {
        setTitle("");
        setDescription("");
        setShowCreate(false);
        setNotice(
          "Workshop published! Students have been notified and can now register."
        );
        await load();
      }
    } finally {
      setSaving(false);
    }
  }

  async function verifyAttendance(
    registrationId: string,
    status: "ATTENDED" | "COMPLETED"
  ) {
    const res = await apiFetch("/api/faculty/workshops", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ registrationId, status }),
    });
    if (res.ok) {
      setNotice(
        "Attendance verified! Student portfolio and participation badges updated automatically."
      );
      await load();
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Workshops, Events & Attendance Verification
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Schedule workshops addressing industry skill gaps and verify student
            completion to award badges & update portfolios.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Schedule Workshop / Event
        </button>
      </div>

      {notice ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          {notice}
        </div>
      ) : null}

      {showCreate ? (
        <Card>
          <CardHeader title="Create New Workshop / Training Event" />
          <form
            onSubmit={createWorkshop}
            className="grid gap-4 p-5 sm:grid-cols-2"
          >
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Title
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Applied ML & Model Deployment Workshop"
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Event Type
              </label>
              <select
                value={type}
                onChange={(e) =>
                  setType(
                    e.target.value as
                      | "WORKSHOP"
                      | "INDUSTRIAL_TRAINING"
                      | "SEMINAR"
                      | "HACKATHON"
                  )
                }
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs"
              >
                <option value="WORKSHOP">Workshop</option>
                <option value="INDUSTRIAL_TRAINING">Industrial Training</option>
                <option value="SEMINAR">Seminar</option>
                <option value="HACKATHON">Hackathon</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Target Industry Skill
              </label>
              <select
                value={targetSkillId}
                onChange={(e) => setTargetSkillId(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs"
              >
                <option value="">General / Multi-Skill</option>
                {skills.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Category
              </label>
              <input
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Host / Speakers
              </label>
              <input
                required
                value={hostName}
                onChange={(e) => setHostName(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Date & Duration (hrs)
              </label>
              <div className="mt-1 grid grid-cols-2 gap-2">
                <input
                  type="date"
                  required
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  className="h-9 rounded-lg border border-slate-200 px-3 text-xs"
                />
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={durationHours}
                  onChange={(e) => setDurationHours(Number(e.target.value))}
                  className="h-9 rounded-lg border border-slate-200 px-3 text-xs"
                />
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                Venue / Meeting Link
              </label>
              <input
                required
                value={venueOrLink}
                onChange={(e) => setVenueOrLink(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                Description
              </label>
              <textarea
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 p-3 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                {saving ? "Publishing..." : "Publish Workshop"}
              </button>
            </div>
          </form>
        </Card>
      ) : null}

      {loading ? (
        <p className="text-xs text-slate-500">Loading workshops...</p>
      ) : (
        <div className="space-y-5">
          {events.map((ev) => (
            <Card key={ev.id}>
              <CardHeader
                title={ev.title}
                description={`${ev.type.replace("_", " ")} · ${ev.hostName} · ${formatDate(ev.scheduledAt)} · ${ev.venueOrLink}`}
                action={
                  ev.targetSkill ? (
                    <span className="rounded-md bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
                      Target: {ev.targetSkill.name}
                    </span>
                  ) : (
                    <Presentation className="h-4 w-4 text-slate-400" />
                  )
                }
              />
              <div className="p-5">
                <p className="text-xs text-slate-600">{ev.description}</p>
                <div className="mt-4">
                  <p className="text-xs font-semibold text-slate-800">
                    Registered Participants ({ev.registrations.length})
                  </p>
                  {ev.registrations.length === 0 ? (
                    <p className="mt-1 text-xs text-slate-500">
                      No registrations yet.
                    </p>
                  ) : (
                    <div className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200">
                      {ev.registrations.map((reg) => {
                        const verified = ["ATTENDED", "COMPLETED"].includes(
                          reg.status
                        );
                        return (
                          <div
                            key={reg.id}
                            className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs"
                          >
                            <div>
                              <span className="font-medium text-slate-900">
                                {reg.user.name}
                              </span>
                              <span className="ml-2 text-slate-500">
                                ({reg.user.role}
                                {reg.user.studentProfile?.department?.name
                                  ? ` · ${reg.user.studentProfile.department.name}`
                                  : ""}
                                )
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <StatusPill status={reg.status} />
                              {!verified ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    verifyAttendance(reg.id, "COMPLETED")
                                  }
                                  className="inline-flex items-center gap-1 rounded-md bg-teal-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-teal-700"
                                >
                                  <CheckCircle2 className="h-3 w-3" />
                                  Verify Completion
                                </button>
                              ) : null}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
