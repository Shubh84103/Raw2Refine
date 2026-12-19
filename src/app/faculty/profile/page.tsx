"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Primitives";
import { apiFetch } from "@/lib/apiClient";

export default function FacultyProfilePage() {
  const [name, setName] = useState("");
  const [institution, setInstitution] = useState("");
  const [department, setDepartment] = useState("");
  const [designation, setDesignation] = useState("");
  const [qualifications, setQualifications] = useState("");
  const [teachingSubjects, setTeachingSubjects] = useState("");
  const [areasOfExpertise, setAreasOfExpertise] = useState("");
  const [yearsExperience, setYearsExperience] = useState(5);
  const [bio, setBio] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    apiFetch("/api/faculty/profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const f = data?.faculty;
        if (f) {
          setName(f.user?.name ?? "");
          setInstitution(f.institution?.name ?? "");
          setDepartment(f.department?.name ?? "");
          setDesignation(f.designation ?? "");
          setQualifications(f.qualifications ?? "");
          setTeachingSubjects((f.teachingSubjects ?? []).join(", "));
          setAreasOfExpertise((f.areasOfExpertise ?? []).join(", "));
          setYearsExperience(f.yearsExperience ?? 5);
          setBio(f.bio ?? "");
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    const res = await apiFetch("/api/faculty/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        designation,
        qualifications,
        teachingSubjects: teachingSubjects
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        areasOfExpertise: areasOfExpertise
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        yearsExperience,
        bio,
      }),
    });
    if (res.ok) setSaved(true);
    setSaving(false);
  }

  if (loading) {
    return <p className="text-xs text-slate-500">Loading faculty profile...</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          Faculty Profile
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          {institution} · {department}
        </p>
      </div>

      <Card>
        <CardHeader
          title="Academic & Industry Expertise"
          action={
            saved ? (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-4 w-4" /> Saved
              </span>
            ) : null
          }
        />
        <form onSubmit={handleSave} className="grid gap-4 p-5 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Full Name
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Designation
            </label>
            <input
              required
              value={designation}
              onChange={(e) => setDesignation(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Qualifications
            </label>
            <input
              required
              value={qualifications}
              onChange={(e) => setQualifications(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Professional Experience (Years)
            </label>
            <input
              type="number"
              min={0}
              max={60}
              value={yearsExperience}
              onChange={(e) => setYearsExperience(Number(e.target.value))}
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700">
              Teaching Subjects (comma-separated)
            </label>
            <input
              value={teachingSubjects}
              onChange={(e) => setTeachingSubjects(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700">
              Areas of Expertise (comma-separated)
            </label>
            <input
              value={areasOfExpertise}
              onChange={(e) => setAreasOfExpertise(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700">
              Biography
            </label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 p-3 text-xs"
            />
          </div>
          <div className="flex justify-end sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              {saving ? "Saving..." : "Save Faculty Profile"}
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}
