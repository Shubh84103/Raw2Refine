"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  Clock,
  Code2,
  Maximize2,
  Play,
  ShieldAlert,
  ShieldCheck,
  Terminal,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardHeader, StatusPill } from "@/components/ui/Primitives";
import { formatDate } from "@/lib/utils";
import { apiFetch } from "@/lib/apiClient";

interface AssessmentSummary {
  id: string;
  title: string;
  category: string;
  difficulty: string;
  description: string;
  durationMinutes: number;
  passingScore: number;
  isCodingPractical: boolean;
  targetSkill: { id: string; name: string; category: string };
  _count: { questions: number };
}

interface QuestionItem {
  id: string;
  prompt: string;
  type: "MCQ" | "CODING";
  options?: string[] | null;
  starterCode?: string | null;
  topic: string;
  weight: number;
}

interface AttemptRecord {
  id: string;
  score: number;
  maxScore: number;
  percentage: number;
  passed: boolean;
  status: string;
  warningCount: number;
  submittedAt?: string | null;
  topicBreakdown?: Array<{
    topic: string;
    earned: number;
    max: number;
    percentage: number;
  }> | null;
  assessment: {
    id: string;
    title: string;
    category: string;
    difficulty: string;
  };
  proctoringEvents?: Array<{
    id: string;
    eventType: string;
    severity: string;
    details?: string | null;
    timestamp: string;
  }>;
}

const CATEGORIES = [
  "All Categories",
  "Programming",
  "Data Structures and Algorithms",
  "DBMS and SQL",
  "Web Development",
  "Computer Networks",
  "Operating Systems",
  "Cloud Computing",
  "Artificial Intelligence",
  "Communication and Soft Skills",
];

export function AssessmentWorkspace({
  roleLabel = "Student",
}: {
  roleLabel?: "Student" | "Faculty";
}) {
  const [assessments, setAssessments] = useState<AssessmentSummary[]>([]);
  const [attempts, setAttempts] = useState<AttemptRecord[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("All Categories");
  const [loading, setLoading] = useState(true);

  // Active assessment session state
  const [activeAssessment, setActiveAssessment] = useState<
    (AssessmentSummary & { questions: QuestionItem[] }) | null
  >(null);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // Prototype browser monitoring state
  const [preStartAssessment, setPreStartAssessment] =
    useState<AssessmentSummary | null>(null);
  const [proctoringConsent, setProctoringConsent] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [warningCount, setWarningCount] = useState(0);
  const [sessionStatus, setSessionStatus] = useState<
    "ACTIVE" | "FLAGGED" | "SUSPENDED"
  >("ACTIVE");
  const [monitoringLogs, setMonitoringLogs] = useState<
    Array<{ eventType: string; details: string; time: string; severity: string }>
  >([]);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Submission result
  const [submissionResult, setSubmissionResult] = useState<{
    attempt: AttemptRecord;
    verifiedSkill: {
      proficiencyLevel: number;
      latestScore: number;
      verificationStatus: string;
    };
    newBadges: Array<{ badgeName: string }>;
    answers: Array<{
      questionId: string;
      isCorrect: boolean;
      earnedPoints: number;
      feedback: string;
    }>;
  } | null>(null);

  const loadData = useCallback(async () => {
    const res = await apiFetch("/api/student/assessments");
    if (res.ok) {
      const data = await res.json();
      setAssessments(data.assessments ?? []);
      setAttempts(data.attempts ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const logMonitoringEvent = useCallback(
    async (
      eventType:
        | "CAMERA_GRANTED"
        | "CAMERA_DENIED"
        | "FULLSCREEN_ENTERED"
        | "FULLSCREEN_EXIT"
        | "TAB_SWITCH"
        | "WINDOW_BLUR",
      details: string
    ) => {
      if (!attemptId) return;
      const severity = [
        "FULLSCREEN_EXIT",
        "TAB_SWITCH",
        "WINDOW_BLUR",
      ].includes(eventType)
        ? "WARNING"
        : "INFO";

      setMonitoringLogs((prev) => [
        {
          eventType,
          details,
          time: new Date().toLocaleTimeString(),
          severity,
        },
        ...prev.slice(0, 14),
      ]);

      const res = await apiFetch("/api/student/assessments/proctoring", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ attemptId, eventType, details }),
      });
      if (res.ok) {
        const data = await res.json();
        setWarningCount(data.warningCount);
        if (data.attemptStatus === "SUSPENDED") {
          setSessionStatus("SUSPENDED");
        } else if (data.attemptStatus === "FLAGGED") {
          setSessionStatus("FLAGGED");
        }
      }
    },
    [attemptId]
  );

  // Countdown timer
  useEffect(() => {
    if (!activeAssessment || !attemptId || sessionStatus === "SUSPENDED") return;
    if (secondsLeft <= 0) return;

    const timer = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [activeAssessment, attemptId, secondsLeft, sessionStatus]);

  // Basic browser visibility & fullscreen listeners (simulated monitoring only)
  useEffect(() => {
    if (!activeAssessment || !attemptId) return;

    const handleVisibility = () => {
      if (document.hidden) {
        logMonitoringEvent(
          "TAB_SWITCH",
          "Browser tab switched or minimized during active assessment."
        );
      }
    };
    const handleBlur = () => {
      logMonitoringEvent(
        "WINDOW_BLUR",
        "Assessment window lost focus."
      );
    };
    const handleFsChange = () => {
      const fs = Boolean(document.fullscreenElement);
      setIsFullscreen(fs);
      if (!fs) {
        logMonitoringEvent(
          "FULLSCREEN_EXIT",
          "Exited fullscreen mode during assessment."
        );
      } else {
        logMonitoringEvent("FULLSCREEN_ENTERED", "Fullscreen mode active.");
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("blur", handleBlur);
    document.addEventListener("fullscreenchange", handleFsChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("blur", handleBlur);
      document.removeEventListener("fullscreenchange", handleFsChange);
    };
  }, [activeAssessment, attemptId, logMonitoringEvent]);

  async function enableCameraPreview() {
    setCameraError("");
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera API unavailable in this browser context.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 320, height: 240 },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      setCameraActive(true);
      if (attemptId) {
        logMonitoringEvent(
          "CAMERA_GRANTED",
          "Explicit webcam preview consent granted."
        );
      }
    } catch {
      setCameraError(
        "Camera permission declined or no webcam device found. You may still proceed with basic browser monitoring."
      );
      if (attemptId) {
        logMonitoringEvent(
          "CAMERA_DENIED",
          "Webcam permission denied or unavailable."
        );
      }
    }
  }

  async function beginAssessment(item: AssessmentSummary) {
    setSubmissionResult(null);
    setMonitoringLogs([]);
    setWarningCount(0);
    setSessionStatus("ACTIVE");

    const [detailRes, startRes] = await Promise.all([
      apiFetch(`/api/student/assessments/${item.id}`),
      apiFetch(`/api/student/assessments/${item.id}/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ proctoringConsent }),
      }),
    ]);

    if (!detailRes.ok || !startRes.ok) return;

    const detailData = await detailRes.json();
    const startData = await startRes.json();

    const initialAnswers: Record<string, string> = {};
    for (const q of detailData.assessment.questions as QuestionItem[]) {
      if (q.type === "CODING" && q.starterCode) {
        initialAnswers[q.id] = q.starterCode;
      } else {
        initialAnswers[q.id] = "";
      }
    }

    setAnswers(initialAnswers);
    setAttemptId(startData.attempt.id);
    setActiveAssessment(detailData.assessment);
    setSecondsLeft(detailData.assessment.durationMinutes * 60);
    setPreStartAssessment(null);

    if (proctoringConsent) {
      await enableCameraPreview();
    }
  }

  async function enterFullscreen() {
    try {
      await document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } catch {
      // Browser may block fullscreen if not direct gesture
    }
  }

  async function handleSubmit() {
    if (!activeAssessment || !attemptId) return;
    setSubmitting(true);
    try {
      const payload = {
        attemptId,
        answers: activeAssessment.questions.map((q) => ({
          questionId: q.id,
          submittedAnswer: answers[q.id] ?? "",
        })),
      };
      const res = await apiFetch("/api/student/assessments/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok) {
        setSubmissionResult(data);
        setActiveAssessment(null);
        setAttemptId(null);
        stopCamera();
        if (document.fullscreenElement) {
          document.exitFullscreen().catch(() => {});
        }
        await loadData();
      }
    } finally {
      setSubmitting(false);
    }
  }

  const filteredAssessments =
    selectedCategory === "All Categories"
      ? assessments
      : assessments.filter((a) => a.category === selectedCategory);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  // Active Assessment Runner UI
  if (activeAssessment) {
    return (
      <div className="space-y-6">
        {/* Top Assessment Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-card">
          <div>
            <div className="flex items-center gap-2">
              <span className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                {activeAssessment.category}
              </span>
              <StatusPill status={sessionStatus} />
            </div>
            <h1 className="mt-1 text-lg font-semibold text-slate-900">
              {activeAssessment.title}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-semibold text-slate-800">
              <Clock className="h-4 w-4 text-blue-600" />
              {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
            </div>
            {!isFullscreen ? (
              <button
                type="button"
                onClick={enterFullscreen}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                Enter Fullscreen
              </button>
            ) : null}
            <button
              type="button"
              disabled={submitting || sessionStatus === "SUSPENDED"}
              onClick={handleSubmit}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
            >
              {submitting ? "Scoring..." : "Submit Assessment"}
            </button>
          </div>
        </div>

        {sessionStatus === "SUSPENDED" ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
            <div className="flex items-center gap-2 font-semibold">
              <ShieldAlert className="h-5 w-5" />
              Session Suspended After Repeated Monitoring Warnings
            </div>
            <p className="mt-1 text-xs">
              4+ tab switches or fullscreen exits were logged. Please cancel and
              restart a clean attempt under monitored conditions.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveAssessment(null);
                setAttemptId(null);
                stopCamera();
              }}
              className="mt-3 rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white"
            >
              Exit Assessment
            </button>
          </div>
        ) : null}

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Questions Column */}
          <div className="space-y-5 lg:col-span-8">
            {activeAssessment.questions.map((q, idx) => (
              <Card key={q.id} className="p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-blue-600">
                    Question {idx + 1} · {q.topic}
                  </span>
                  <span className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    {q.type === "CODING" ? "Practical / Coding" : "MCQ"} ·{" "}
                    {q.weight} pts
                  </span>
                </div>
                <p className="mt-2.5 text-sm font-medium text-slate-900">
                  {q.prompt}
                </p>

                {q.type === "MCQ" && Array.isArray(q.options) ? (
                  <div className="mt-4 space-y-2">
                    {q.options.map((opt) => {
                      const selected = answers[q.id] === opt;
                      return (
                        <label
                          key={opt}
                          className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 text-xs transition ${
                            selected
                              ? "border-blue-500 bg-blue-50/70 font-medium text-blue-900"
                              : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                          }`}
                        >
                          <input
                            type="radio"
                            name={`q-${q.id}`}
                            checked={selected}
                            onChange={() =>
                              setAnswers((prev) => ({ ...prev, [q.id]: opt }))
                            }
                            className="accent-blue-600"
                          />
                          <span>{opt}</span>
                        </label>
                      );
                    })}
                  </div>
                ) : (
                  <div className="mt-4 space-y-2">
                    <div className="flex items-center justify-between rounded-t-lg border border-b-0 border-slate-300 bg-slate-800 px-3 py-2 text-[11px] text-slate-200">
                      <span className="inline-flex items-center gap-1.5 font-mono">
                        <Terminal className="h-3.5 w-3.5 text-teal-400" />
                        Simulated Execution Environment (Evaluated Server-Side)
                      </span>
                      <span className="text-slate-400">
                        Write & verify solution below
                      </span>
                    </div>
                    <textarea
                      rows={8}
                      value={answers[q.id] ?? ""}
                      onChange={(e) =>
                        setAnswers((prev) => ({
                          ...prev,
                          [q.id]: e.target.value,
                        }))
                      }
                      className="w-full rounded-b-lg border border-slate-300 bg-slate-950 p-3 font-mono text-xs text-slate-100 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                )}
              </Card>
            ))}
          </div>

          {/* Prototype Browser Monitoring Panel */}
          <div className="space-y-4 lg:col-span-4">
            <Card className="p-4">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                  <ShieldCheck className="h-4 w-4 text-blue-600" />
                  Simulated Browser Monitoring
                </h3>
                <StatusPill status={sessionStatus} />
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                Prototype integrity interface: tracks explicit-consent camera
                preview, fullscreen, and tab/window focus. Production OS-level
                lockdown requires a dedicated secure browser integration.
              </p>

              {/* Camera Preview */}
              <div className="mt-3 overflow-hidden rounded-lg border border-slate-200 bg-slate-900">
                {cameraActive ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    muted
                    playsInline
                    className="h-36 w-full object-cover"
                  />
                ) : (
                  <div className="flex h-32 flex-col items-center justify-center gap-2 text-slate-400">
                    <CameraOff className="h-5 w-5" />
                    <span className="text-[11px]">Camera preview inactive</span>
                    <button
                      type="button"
                      onClick={enableCameraPreview}
                      className="inline-flex items-center gap-1 rounded bg-slate-800 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-slate-700"
                    >
                      <Camera className="h-3 w-3" /> Enable with Consent
                    </button>
                  </div>
                )}
              </div>
              {cameraError ? (
                <p className="mt-1.5 text-[11px] text-amber-600">
                  {cameraError}
                </p>
              ) : null}

              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                  <p className="text-[10px] uppercase text-slate-500">
                    Fullscreen
                  </p>
                  <p className="mt-0.5 font-semibold text-slate-800">
                    {isFullscreen ? "Active" : "Windowed"}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                  <p className="text-[10px] uppercase text-slate-500">
                    Warnings
                  </p>
                  <p
                    className={`mt-0.5 font-semibold ${
                      warningCount >= 2 ? "text-amber-600" : "text-slate-800"
                    }`}
                  >
                    {warningCount} / 4
                  </p>
                </div>
              </div>

              <div className="mt-3">
                <p className="text-[11px] font-semibold text-slate-700">
                  Monitoring Event Log
                </p>
                <div className="mt-1.5 max-h-44 space-y-1.5 overflow-y-auto">
                  {monitoringLogs.length === 0 ? (
                    <p className="text-[11px] text-slate-400">
                      No anomalies logged. Stay on this tab.
                    </p>
                  ) : (
                    monitoringLogs.map((log, i) => (
                      <div
                        key={i}
                        className={`rounded border px-2.5 py-1.5 text-[11px] ${
                          log.severity === "WARNING"
                            ? "border-amber-200 bg-amber-50 text-amber-800"
                            : "border-slate-200 bg-slate-50 text-slate-600"
                        }`}
                      >
                        <div className="flex items-center justify-between font-semibold">
                          <span>{log.eventType}</span>
                          <span>{log.time}</span>
                        </div>
                        <p className="mt-0.5">{log.details}</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            {roleLabel} Skill Assessments
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Server-scored MCQ and practical coding assessments that verify your
            0–5 skill proficiency, update your portfolio, and award mastery
            badges.
          </p>
        </div>
      </div>

      {/* Submission Result Banner */}
      {submissionResult ? (
        <Card className="border-emerald-200 bg-emerald-50/40 p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-emerald-800">
                <CheckCircle2 className="h-5 w-5" />
                <h2 className="text-base font-semibold">
                  Assessment Scored: {submissionResult.attempt.percentage}% (
                  {submissionResult.attempt.passed ? "Passed" : "Completed"})
                </h2>
              </div>
              <p className="mt-1 text-xs text-slate-700">
                Verified skill proficiency updated to{" "}
                <strong>
                  {submissionResult.verifiedSkill.proficiencyLevel} / 5.0
                </strong>
                . Portfolio and achievement engine synchronized automatically.
              </p>
              {submissionResult.newBadges.length > 0 ? (
                <p className="mt-1.5 text-xs font-semibold text-blue-700">
                  New Badges Earned:{" "}
                  {submissionResult.newBadges
                    .map((b) => b.badgeName)
                    .join(", ")}
                </p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={() => setSubmissionResult(null)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600"
            >
              Dismiss
            </button>
          </div>

          {submissionResult.attempt.topicBreakdown &&
          submissionResult.attempt.topicBreakdown.length > 0 ? (
            <div className="mt-4 h-48 w-full rounded-lg border border-slate-200 bg-white p-3">
              <p className="mb-1 text-xs font-semibold text-slate-700">
                Topic-Wise Performance Breakdown (%)
              </p>
              <ResponsiveContainer width="100%" height="85%">
                <BarChart data={submissionResult.attempt.topicBreakdown}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="topic" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="percentage" fill="#2563eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : null}
        </Card>
      ) : null}

      {/* Pre-Start Monitoring Consent Modal */}
      {preStartAssessment ? (
        <Card className="border-blue-200 bg-blue-50/40 p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">
                Pre-Assessment Integrity Check (Simulated Prototype Monitoring)
              </span>
              <h3 className="mt-1 text-base font-semibold text-slate-900">
                Ready to start: {preStartAssessment.title}
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                Duration: {preStartAssessment.durationMinutes} min ·{" "}
                {preStartAssessment._count.questions} questions · Target skill:{" "}
                <strong>{preStartAssessment.targetSkill.name}</strong>.
              </p>
              <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <p className="font-semibold flex items-center gap-1.5">
                  <AlertTriangle className="h-4 w-4" />
                  Prototype Monitoring Notice
                </p>
                <p className="mt-1">
                  This session uses basic browser monitoring (tab-switch, window
                  focus, fullscreen detection, and optional camera preview). It
                  is clearly labeled as simulated monitoring and does not lock
                  OS-level applications.
                </p>
              </div>
              <label className="mt-3 flex items-center gap-2 text-xs font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={proctoringConsent}
                  onChange={(e) => setProctoringConsent(e.target.checked)}
                  className="accent-blue-600"
                />
                Enable optional webcam preview (explicit browser consent) during
                this session
              </label>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPreStartAssessment(null)}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => beginAssessment(preStartAssessment)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Play className="h-3.5 w-3.5" />
                Launch Assessment
              </button>
            </div>
          </div>
        </Card>
      ) : null}

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
              selectedCategory === cat
                ? "border-blue-600 bg-blue-600 text-white"
                : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Assessment Cards */}
      {loading ? (
        <p className="text-xs text-slate-500">Loading assessments...</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredAssessments.map((item) => (
            <Card key={item.id} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                    {item.category}
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                      item.difficulty === "ADVANCED"
                        ? "bg-indigo-50 text-indigo-700"
                        : item.difficulty === "INTERMEDIATE"
                          ? "bg-blue-50 text-blue-700"
                          : "bg-teal-50 text-teal-700"
                    }`}
                  >
                    {item.difficulty}
                  </span>
                </div>
                <h3 className="mt-3 text-sm font-semibold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </div>

              <div className="mt-4 border-t border-slate-100 pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span>Skill: {item.targetSkill.name}</span>
                  <span>
                    {item._count.questions} Qs · {item.durationMinutes} min
                  </span>
                </div>
                {item.isCodingPractical ? (
                  <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-teal-700">
                    <Code2 className="h-3.5 w-3.5" />
                    Includes interactive coding / practical task
                  </p>
                ) : null}
                <button
                  type="button"
                  onClick={() => setPreStartAssessment(item)}
                  className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
                >
                  <Play className="h-3.5 w-3.5" />
                  Start Assessment
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Assessment History */}
      <Card>
        <CardHeader
          title="Assessment History & Integrity Audit"
          description="Past verified attempts, scores, and monitoring status."
        />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50 text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Assessment</th>
                <th className="px-5 py-3">Category</th>
                <th className="px-5 py-3">Score</th>
                <th className="px-5 py-3">Monitoring</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {attempts.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-5 py-6 text-center text-slate-500"
                  >
                    No assessments taken yet. Start one above to verify your
                    skills!
                  </td>
                </tr>
              ) : (
                attempts.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-medium text-slate-900">
                      {a.assessment.title}
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {a.assessment.category}
                    </td>
                    <td className="px-5 py-3 font-semibold text-slate-900">
                      {a.percentage}%
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {a.warningCount} warning(s)
                    </td>
                    <td className="px-5 py-3">
                      <StatusPill status={a.status} />
                    </td>
                    <td className="px-5 py-3 text-slate-500">
                      {formatDate(a.submittedAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
