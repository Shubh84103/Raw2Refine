"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Shield } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Primitives";
import { apiFetch } from "@/lib/apiClient";

export default function StudentSettingsPage() {
  const [portfolioPublic, setPortfolioPublic] = useState(true);
  const [allowEmployerContact, setAllowEmployerContact] = useState(true);
  const [showAcademicMarks, setShowAcademicMarks] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    apiFetch("/api/student/profile")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const sp = data?.profile?.studentProfile;
        if (sp) {
          setPortfolioPublic(sp.portfolioPublic);
          setAllowEmployerContact(sp.allowEmployerContact);
          setShowAcademicMarks(sp.showAcademicMarks);
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  async function savePrivacy(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    const res = await apiFetch("/api/student/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        portfolioPublic,
        allowEmployerContact,
        showAcademicMarks,
      }),
    });
    if (res.ok) setSaved(true);
    setSaving(false);
  }

  if (loading) {
    return <p className="text-xs text-slate-500">Loading settings...</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          Privacy & Portfolio Settings
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          Control how employers discover your verified portfolio and academic
          records.
        </p>
      </div>

      <Card>
        <CardHeader
          title="Employer Visibility & Access Controls"
          action={
            saved ? (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-4 w-4" /> Saved
              </span>
            ) : (
              <Shield className="h-4 w-4 text-slate-400" />
            )
          }
        />
        <form onSubmit={savePrivacy} className="space-y-4 p-5">
          <label className="flex items-start gap-3 rounded-lg border border-slate-200 p-4">
            <input
              type="checkbox"
              checked={portfolioPublic}
              onChange={(e) => setPortfolioPublic(e.target.checked)}
              className="mt-0.5 accent-blue-600"
            />
            <div>
              <p className="text-xs font-semibold text-slate-900">
                Make Verified Portfolio Discoverable to Employers
              </p>
              <p className="text-[11px] text-slate-500">
                When disabled, employers cannot browse your portfolio via
                Candidate Discovery.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 rounded-lg border border-slate-200 p-4">
            <input
              type="checkbox"
              checked={allowEmployerContact}
              onChange={(e) => setAllowEmployerContact(e.target.checked)}
              className="mt-0.5 accent-blue-600"
            />
            <div>
              <p className="text-xs font-semibold text-slate-900">
                Allow Verified Employers to Shortlist & Contact Me
              </p>
              <p className="text-[11px] text-slate-500">
                Receive direct invitations when your verified skills match open
                roles.
              </p>
            </div>
          </label>

          <label className="flex items-start gap-3 rounded-lg border border-slate-200 p-4">
            <input
              type="checkbox"
              checked={showAcademicMarks}
              onChange={(e) => setShowAcademicMarks(e.target.checked)}
              className="mt-0.5 accent-blue-600"
            />
            <div>
              <p className="text-xs font-semibold text-slate-900">
                Display 10th, 12th Marks & CGPA on External Portfolio Views
              </p>
              <p className="text-[11px] text-slate-500">
                Verified technical & soft skills remain visible separately.
              </p>
            </div>
          </label>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              {saving ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </form>
      </Card>
    </div>
  );
}
