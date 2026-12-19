"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Award,
  CheckCircle2,
  Eye,
  Trophy,
  UserCheck,
  X,
} from "lucide-react";
import { Card, StatusPill } from "@/components/ui/Primitives";
import {
  PortfolioView,
  type PortfolioUserPayload,
} from "@/components/portfolio/PortfolioView";
import { apiFetch } from "@/lib/apiClient";

interface CandidateRow {
  studentId: string;
  userId: string;
  name: string;
  institution: string;
  department: string;
  yearOfStudy: number;
  cgpa: number | null;
  matchPercentage: number;
  completedAssessments: number;
  verifiedSkills: Array<{
    skillId: string;
    proficiencyLevel: number;
    skill: { name: string };
  }>;
  badges: Array<{ badge: { name: string } }>;
  application: { id: string; status: string } | null;
}

export default function EmployerCandidatesPage() {
  const [jobs, setJobs] = useState<Array<{ id: string; title: string }>>([]);
  const [skills, setSkills] = useState<Array<{ id: string; name: string }>>([]);
  const [selectedJobId, setSelectedJobId] = useState("");
  const [department, setDepartment] = useState("ALL");
  const [skillId, setSkillId] = useState("ALL");
  const [minCgpa, setMinCgpa] = useState("0");
  const [minMatch, setMinMatch] = useState("0");
  const [candidates, setCandidates] = useState<CandidateRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [viewingPortfolio, setViewingPortfolio] =
    useState<PortfolioUserPayload | null>(null);

  useEffect(() => {
    apiFetch("/api/skills")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setSkills(d?.skills ?? []))
      .catch(() => {});
  }, []);

  const loadCandidates = useCallback(async () => {
    const params = new URLSearchParams();
    if (selectedJobId) params.set("jobId", selectedJobId);
    if (department !== "ALL") params.set("department", department);
    if (skillId !== "ALL") params.set("skillId", skillId);
    if (Number(minCgpa) > 0) params.set("minCgpa", minCgpa);
    if (Number(minMatch) > 0) params.set("minMatch", minMatch);

    const res = await apiFetch(`/api/employer/candidates?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setJobs(data.jobs ?? []);
      if (!selectedJobId && data.selectedJobId) {
        setSelectedJobId(data.selectedJobId);
      }
      setCandidates(data.candidates ?? []);
    }
    setLoading(false);
  }, [selectedJobId, department, skillId, minCgpa, minMatch]);

  useEffect(() => {
    loadCandidates();
  }, [loadCandidates]);

  async function openPortfolio(userId: string) {
    const res = await apiFetch(`/api/student/portfolio?userId=${userId}`);
    if (res.ok) {
      const data = await res.json();
      setViewingPortfolio(data.portfolioUser);
    }
  }

  async function shortlistCandidate(studentId: string, name: string) {
    if (!selectedJobId) return;
    const res = await apiFetch("/api/employer/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jobId: selectedJobId,
        studentId,
        status: "SHORTLISTED",
      }),
    });
    if (res.ok) {
      setNotice(`${name} shortlisted and notified!`);
      await loadCandidates();
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          Candidate Discovery
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          Rank and filter students by verified assessment match %, skills, CGPA,
          and department. Unassessed skills never count as mastered.
        </p>
      </div>

      {/* Filter Bar */}
      <Card className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="block text-[11px] font-medium text-slate-600">
              Benchmark Role
            </label>
            <select
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
            >
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.title}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600">
              Department
            </label>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
            >
              <option value="ALL">All Departments</option>
              <option value="Computer Science & Engineering">CSE</option>
              <option value="Artificial Intelligence & Data Science">
                AI & Data Science
              </option>
              <option value="Information Technology">IT</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600">
              Verified Skill
            </label>
            <select
              value={skillId}
              onChange={(e) => setSkillId(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs"
            >
              <option value="ALL">Any Skill</option>
              {skills.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600">
              Min CGPA
            </label>
            <input
              type="number"
              step="0.5"
              min={0}
              max={10}
              value={minCgpa}
              onChange={(e) => setMinCgpa(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-600">
              Min Match %
            </label>
            <input
              type="number"
              step="5"
              min={0}
              max={100}
              value={minMatch}
              onChange={(e) => setMinMatch(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs"
            />
          </div>
        </div>
      </Card>

      {notice ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          {notice}
        </div>
      ) : null}

      {/* Portfolio Modal */}
      {viewingPortfolio ? (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/50 p-4 sm:p-8">
          <div className="mx-auto max-w-5xl rounded-2xl bg-slate-50 p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Verified Student Portfolio Inspection
              </h2>
              <button
                type="button"
                onClick={() => setViewingPortfolio(null)}
                className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <PortfolioView data={viewingPortfolio} />
          </div>
        </div>
      ) : null}

      {loading ? (
        <p className="text-xs text-slate-500">Scanning candidate profiles...</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {candidates.map((c) => (
            <Card key={c.studentId} className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-slate-900">
                    {c.name}
                  </h3>
                  <p className="text-xs text-slate-600">
                    {c.institution} · {c.department} (Yr {c.yearOfStudy})
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {c.cgpa !== null ? `CGPA ${c.cgpa}` : "CGPA hidden"} ·{" "}
                    {c.completedAssessments} verified assessment(s)
                  </p>
                </div>
                <div className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-right">
                  <p className="text-[10px] font-semibold uppercase text-blue-600">
                    Match
                  </p>
                  <p className="text-lg font-semibold text-blue-800">
                    {c.matchPercentage}%
                  </p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {c.verifiedSkills.slice(0, 6).map((vs) => (
                  <span
                    key={vs.skillId}
                    className="inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-700"
                  >
                    <Award className="h-3 w-3 text-blue-600" />
                    {vs.skill.name}: {vs.proficiencyLevel}/5
                  </span>
                ))}
              </div>

              {c.badges.length > 0 ? (
                <p className="mt-2.5 flex items-center gap-1.5 text-[11px] text-slate-600">
                  <Trophy className="h-3.5 w-3.5 text-amber-500" />
                  {c.badges.map((b) => b.badge.name).slice(0, 3).join(", ")}
                </p>
              ) : null}

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => openPortfolio(c.userId)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Eye className="h-3.5 w-3.5" />
                  Inspect Portfolio
                </button>

                {c.application ? (
                  <div className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    <StatusPill status={c.application.status} />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => shortlistCandidate(c.studentId, c.name)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-teal-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-700"
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    Shortlist Candidate
                  </button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
