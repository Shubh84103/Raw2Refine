"use client";

import React, { useState } from "react";
import { Plus, Presentation, TrendingUp } from "lucide-react";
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
import { useInstitutionAnalytics } from "@/hooks/useInstitutionAnalytics";
import { apiFetch } from "@/lib/apiClient";

export default function InstitutionDemandPage() {
  const { data, loading, reload } = useInstitutionAnalytics();
  const [selectedSkillId, setSelectedSkillId] = useState("");
  const [selectedSkillName, setSelectedSkillName] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [hostName, setHostName] = useState("Institution & Industry Mentors");
  const [venueOrLink, setVenueOrLink] = useState("Main Seminar Hall / Hybrid");
  const [scheduledAt, setScheduledAt] = useState(
    new Date(Date.now() + 86400000 * 4).toISOString().slice(0, 10)
  );
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  async function scheduleWorkshop(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch("/api/faculty/workshops", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          type: "WORKSHOP",
          category: selectedSkillName || "Industry Alignment",
          targetSkillId: selectedSkillId || null,
          hostName,
          scheduledAt,
          durationHours: 6,
          venueOrLink,
          description,
        }),
      });
      if (res.ok) {
        setSelectedSkillId("");
        setTitle("");
        setDescription("");
        setNotice(
          "Gap-closing workshop published! All students received notifications and can register immediately."
        );
        await reload();
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading || !data) {
    return <p className="text-xs text-slate-500">Loading industry demand...</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          Industry Demand & Skill-Gap Action Center
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          Live demand aggregated from active employer job benchmarks. Launch
          targeted workshops directly where student proficiency lags behind
          industry requirements.
        </p>
      </div>

      {notice ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          {notice}
        </div>
      ) : null}

      <Card>
        <CardHeader
          title="Industry Benchmark vs. Student Cohort Average"
          description="Sorted by largest skill gap."
        />
        <div className="h-72 p-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.industryDemandAndGaps}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="skillName" tick={{ fontSize: 11 }} />
              <YAxis domain={[0, 5]} tick={{ fontSize: 11 }} />
              <Tooltip />
              <Bar
                dataKey="avgRequiredLevel"
                name="Employer Required Avg"
                fill="#ea580c"
                radius={[4, 4, 0, 0]}
              />
              <Bar
                dataKey="studentAvgLevel"
                name="Student Cohort Avg"
                fill="#2563eb"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      {selectedSkillId ? (
        <Card className="border-blue-200 bg-blue-50/30">
          <CardHeader
            title={`Schedule Gap-Closing Workshop for ${selectedSkillName}`}
            description="Creates a verified workshop visible to students & faculty immediately."
          />
          <form
            onSubmit={scheduleWorkshop}
            className="grid gap-4 p-5 sm:grid-cols-2"
          >
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Workshop Title
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Host / Trainers
              </label>
              <input
                required
                value={hostName}
                onChange={(e) => setHostName(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Scheduled Date
              </label>
              <input
                type="date"
                required
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Venue / Link
              </label>
              <input
                required
                value={venueOrLink}
                onChange={(e) => setVenueOrLink(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                Curriculum Summary
              </label>
              <textarea
                required
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white p-3 text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 sm:col-span-2">
              <button
                type="button"
                onClick={() => setSelectedSkillId("")}
                className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                <Presentation className="h-3.5 w-3.5" />
                {saving ? "Publishing..." : "Publish Workshop"}
              </button>
            </div>
          </form>
        </Card>
      ) : null}

      <Card>
        <CardHeader title="Demanded Skills & Recommended Institutional Actions" />
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-100 bg-slate-50 text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Skill</th>
                <th className="px-5 py-3">Open Jobs</th>
                <th className="px-5 py-3">Employer Avg Benchmark</th>
                <th className="px-5 py-3">Student Cohort Avg</th>
                <th className="px-5 py-3">Gap</th>
                <th className="px-5 py-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {data.industryDemandAndGaps.map((row) => (
                <tr key={row.skillId} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3 font-semibold text-slate-900">
                    <span className="inline-flex items-center gap-1.5">
                      <TrendingUp className="h-3.5 w-3.5 text-teal-600" />
                      {row.skillName}
                    </span>
                  </td>
                  <td className="px-5 py-3">{row.jobCount}</td>
                  <td className="px-5 py-3 font-medium text-orange-600">
                    {row.avgRequiredLevel} / 5
                  </td>
                  <td className="px-5 py-3 font-medium text-blue-700">
                    {row.studentAvgLevel} / 5
                  </td>
                  <td className="px-5 py-3">
                    <StatusPill
                      status={
                        row.gap >= 2
                          ? "FLAGGED"
                          : row.gap > 0.5
                            ? "NEEDS IMPROVEMENT"
                            : "READY"
                      }
                    />
                  </td>
                  <td className="px-5 py-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSkillId(row.skillId);
                        setSelectedSkillName(row.skillName);
                        setTitle(`Industry Alignment Workshop: ${row.skillName}`);
                        setDescription(
                          `Hands-on workshop bridging the ${row.gap}-point ${row.skillName} gap against active employer hiring benchmarks.`
                        );
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-100"
                    >
                      <Plus className="h-3 w-3" />
                      Schedule Workshop
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
