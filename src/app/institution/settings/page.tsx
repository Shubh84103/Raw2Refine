"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Primitives";
import { useInstitutionAnalytics } from "@/hooks/useInstitutionAnalytics";
import { apiFetch } from "@/lib/apiClient";

export default function InstitutionSettingsPage() {
  const { data, loading, reload } = useInstitutionAnalytics();
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [website, setWebsite] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (data?.institution) {
      setName(data.institution.name);
      setLocation(data.institution.location);
      setWebsite(data.institution.website ?? "");
      setDescription(data.institution.description ?? "");
    }
  }, [data]);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    const res = await apiFetch("/api/institution/overview", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, location, website, description }),
    });
    if (res.ok) {
      setSaved(true);
      await reload();
    }
    setSaving(false);
  }

  if (loading) {
    return <p className="text-xs text-slate-500">Loading institution settings...</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          Institution Profile & Settings
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          Manage campus details visible across student, faculty, and employer
          portals.
        </p>
      </div>

      <Card>
        <CardHeader
          title="Institution Details"
          action={
            saved ? (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-4 w-4" /> Saved
              </span>
            ) : null
          }
        />
        <form onSubmit={saveProfile} className="grid gap-4 p-5 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Institution Name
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
              Location
            </label>
            <input
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700">
              Website
            </label>
            <input
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700">
              Description
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 p-3 text-xs"
            />
          </div>
          <div className="flex justify-end sm:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              {saving ? "Saving..." : "Save Institution Profile"}
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}
