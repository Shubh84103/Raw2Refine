"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, Calendar, CheckCircle2, ClipboardCheck } from "lucide-react";
import { Card, CardHeader, StatusPill } from "@/components/ui/Primitives";
import { formatDate } from "@/lib/utils";
import { apiFetch } from "@/lib/apiClient";

interface CourseItem {
  id: string;
  title: string;
  provider: string;
  difficulty: string;
  durationHours: number;
  description: string;
  targetSkill: { id: string; name: string };
  enrollments: Array<{ status: string; progressPercent: number }>;
}

interface EventItem {
  id: string;
  title: string;
  type: string;
  description: string;
  hostName: string;
  scheduledAt: string;
  durationHours: number;
  venueOrLink: string;
  targetSkill?: { name: string } | null;
  registrations: Array<{ status: string }>;
}

export default function StudentRecommendationsPage() {
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState("");

  const loadAll = useCallback(async () => {
    const [cRes, eRes] = await Promise.all([
      apiFetch("/api/student/courses"),
      apiFetch("/api/student/events"),
    ]);
    if (cRes.ok) {
      const cd = await cRes.json();
      setCourses(cd.courses ?? []);
    }
    if (eRes.ok) {
      const ed = await eRes.json();
      setEvents(ed.events ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  async function handleCourseAction(
    courseId: string,
    action: "ENROLL" | "COMPLETE"
  ) {
    const res = await apiFetch("/api/student/courses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ courseId, action }),
    });
    if (res.ok) {
      setFeedback(
        action === "COMPLETE"
          ? "Course marked complete and synced to your portfolio! Take the platform skill assessment to verify proficiency."
          : "Enrolled in course."
      );
      await loadAll();
    }
  }

  async function registerForEvent(eventId: string) {
    const res = await apiFetch("/api/student/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ eventId }),
    });
    const data = await res.json();
    if (res.ok) {
      setFeedback(
        "Registered for workshop! Once faculty verifies attendance, your portfolio and participation badge will update."
      );
      await loadAll();
    } else {
      setFeedback(data.error ?? "Unable to register");
    }
  }

  if (loading) {
    return <p className="text-xs text-slate-500">Loading recommendations...</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Learning Recommendations, Courses & Workshops
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Close skill gaps identified in company comparisons via courses,
            institution/faculty workshops, and verified assessments.
          </p>
        </div>
        <Link
          href="/student/assessments"
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          <ClipboardCheck className="h-4 w-4" />
          Go to Assessments
        </Link>
      </div>

      {feedback ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          {feedback}
        </div>
      ) : null}

      {/* Workshops & Events */}
      <Card>
        <CardHeader
          title="Workshops, Hackathons & Industrial Training"
          description="Hosted by faculty & institution partners in response to industry demand."
        />
        <div className="grid gap-4 p-5 md:grid-cols-2">
          {events.map((ev) => {
            const reg = ev.registrations[0];
            return (
              <div
                key={ev.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded bg-white px-2 py-0.5 text-[11px] font-semibold text-teal-700 ring-1 ring-teal-200">
                      {ev.type.replace("_", " ")}
                    </span>
                    {ev.targetSkill ? (
                      <span className="text-[11px] font-medium text-blue-700">
                        Target: {ev.targetSkill.name}
                      </span>
                    ) : null}
                  </div>
                  <h3 className="mt-2.5 text-sm font-semibold text-slate-900">
                    {ev.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">{ev.description}</p>
                  <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-slate-500">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDate(ev.scheduledAt)} · {ev.durationHours}h ·{" "}
                    {ev.venueOrLink}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-200/70 pt-3">
                  <span className="text-[11px] text-slate-500">
                    {ev.hostName}
                  </span>
                  {reg ? (
                    <StatusPill status={reg.status} />
                  ) : (
                    <button
                      type="button"
                      onClick={() => registerForEvent(ev.id)}
                      className="rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                    >
                      Register Now
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Recommended Courses */}
      <Card>
        <CardHeader
          title="Recommended Skill-Building Courses"
          description="Completing a course updates your portfolio; verify proficiency afterward via assessments."
        />
        <div className="grid gap-4 p-5 md:grid-cols-2 lg:grid-cols-3">
          {courses.map((c) => {
            const enrollment = c.enrollments[0];
            const isCompleted = enrollment?.status === "COMPLETED";
            return (
              <div
                key={c.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4"
              >
                <div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-blue-600">
                      {c.targetSkill.name}
                    </span>
                    <span className="text-slate-500">
                      {c.durationHours}h · {c.difficulty}
                    </span>
                  </div>
                  <h3 className="mt-2 flex items-start gap-1.5 text-sm font-semibold text-slate-900">
                    <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                    {c.title}
                  </h3>
                  <p className="mt-1 text-xs text-slate-600">{c.description}</p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                  <span className="text-[11px] text-slate-500">
                    {c.provider}
                  </span>
                  {isCompleted ? (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Completed
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleCourseAction(c.id, "COMPLETE")}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                    >
                      Mark Completed
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
