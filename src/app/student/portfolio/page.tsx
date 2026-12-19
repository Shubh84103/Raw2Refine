"use client";

import React, { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Primitives";
import {
  PortfolioView,
  type PortfolioUserPayload,
} from "@/components/portfolio/PortfolioView";
import { apiFetch } from "@/lib/apiClient";

export default function StudentPortfolioPage() {
  const [user, setUser] = useState<PortfolioUserPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);

  const [activityType, setActivityType] = useState<"PROJECT" | "INTERNSHIP">(
    "PROJECT"
  );
  const [title, setTitle] = useState("");
  const [organization, setOrganization] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    const res = await apiFetch("/api/student/portfolio");
    if (res.ok) {
      const data = await res.json();
      setUser(data.portfolioUser);
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch("/api/student/portfolio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ activityType, title, organization, description }),
      });
      if (res.ok) {
        setTitle("");
        setOrganization("");
        setDescription("");
        setShowAdd(false);
        await load();
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="text-xs text-slate-500">Loading portfolio...</p>;
  }

  if (!user) {
    return <p className="text-xs text-rose-600">Portfolio unavailable.</p>;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            Automatic Student Portfolio
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Recruiter-ready view updated automatically by assessments, courses,
            and verified workshops.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          Add Project / Internship
        </button>
      </div>

      {showAdd ? (
        <Card>
          <CardHeader title="Record Project or Internship" />
          <form onSubmit={handleAdd} className="grid gap-4 p-5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Type
              </label>
              <select
                value={activityType}
                onChange={(e) =>
                  setActivityType(e.target.value as "PROJECT" | "INTERNSHIP")
                }
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs"
              >
                <option value="PROJECT">Technical Project</option>
                <option value="INTERNSHIP">Industry Internship</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Organization / Lab
              </label>
              <input
                required
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder="e.g. Apex Innovation Lab / FinTech Corp"
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                Title
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Distributed Fraud Scoring Pipeline"
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                Description & Impact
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
                onClick={() => setShowAdd(false)}
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                {saving ? "Saving..." : "Add to Portfolio"}
              </button>
            </div>
          </form>
        </Card>
      ) : null}

      <PortfolioView data={user} isOwner />
    </div>
  );
}
