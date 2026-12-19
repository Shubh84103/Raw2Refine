"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Send } from "lucide-react";
import { Card, CardHeader, StatusPill } from "@/components/ui/Primitives";
import { apiFetch } from "@/lib/apiClient";

interface ProjectItem {
  id: string;
  title: string;
  sponsorType?: string;
  sponsorName?: string;
  clientOrganization?: string;
  domain: string;
  summary?: string;
  scope?: string;
  status: string;
  evidenceNote?: string | null;
  deliverableNote?: string | null;
  approvedByInstitution: boolean;
}

export function FacultyProjectsManager({
  kind,
}: {
  kind: "RESEARCH" | "CONSULTANCY";
}) {
  const [items, setItems] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [partnerName, setPartnerName] = useState("");
  const [sponsorType, setSponsorType] = useState<
    "INDUSTRY_SPONSORED" | "ACADEMIC" | "GOVERNMENT"
  >("INDUSTRY_SPONSORED");
  const [domain, setDomain] = useState("");
  const [summaryOrScope, setSummaryOrScope] = useState("");
  const [evidenceNote, setEvidenceNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const res = await apiFetch("/api/faculty/research");
    if (res.ok) {
      const data = await res.json();
      setItems(
        kind === "RESEARCH"
          ? data.researchProjects ?? []
          : data.consultancyProjects ?? []
      );
    }
    setLoading(false);
  }, [kind]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch("/api/faculty/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          title,
          partnerName,
          sponsorType,
          domain,
          summaryOrScope,
          evidenceNote,
        }),
      });
      if (res.ok) {
        setTitle("");
        setPartnerName("");
        setDomain("");
        setSummaryOrScope("");
        setEvidenceNote("");
        setShowCreate(false);
        setMsg("Record saved! Submit evidence when ready for institutional approval.");
        await load();
      }
    } finally {
      setSaving(false);
    }
  }

  async function submitForApproval(id: string) {
    const res = await apiFetch("/api/faculty/research", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind,
        id,
        status: "SUBMITTED_FOR_APPROVAL",
      }),
    });
    if (res.ok) {
      setMsg("Submitted for institutional verification & approval.");
      await load();
    }
  }

  const isResearch = kind === "RESEARCH";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">
            {isResearch
              ? "Research Projects & Industry Sponsorships"
              : "Industry Consultancy Projects"}
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            {isResearch
              ? "Record academic and industry-sponsored research and submit project evidence for approval."
              : "Track industry consultancy engagements, deliverables, and institutional approvals."}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((v) => !v)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
        >
          <Plus className="h-4 w-4" />
          {isResearch ? "New Research Project" : "New Consultancy Record"}
        </button>
      </div>

      {msg ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          {msg}
        </div>
      ) : null}

      {showCreate ? (
        <Card>
          <CardHeader
            title={
              isResearch
                ? "Add Research Project"
                : "Add Consultancy Engagement"
            }
          />
          <form
            onSubmit={handleCreate}
            className="grid gap-4 p-5 sm:grid-cols-2"
          >
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Project Title
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                {isResearch ? "Sponsor / Industry Partner" : "Client Organization"}
              </label>
              <input
                required
                value={partnerName}
                onChange={(e) => setPartnerName(e.target.value)}
                placeholder="e.g. DataBridge Analytics"
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
              />
            </div>
            {isResearch ? (
              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Sponsor Type
                </label>
                <select
                  value={sponsorType}
                  onChange={(e) =>
                    setSponsorType(
                      e.target.value as
                        | "INDUSTRY_SPONSORED"
                        | "ACADEMIC"
                        | "GOVERNMENT"
                    )
                  }
                  className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs"
                >
                  <option value="INDUSTRY_SPONSORED">Industry Sponsored</option>
                  <option value="ACADEMIC">Academic</option>
                  <option value="GOVERNMENT">Government Grant</option>
                </select>
              </div>
            ) : null}
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Technical Domain
              </label>
              <input
                required
                value={domain}
                onChange={(e) => setDomain(e.target.value)}
                placeholder="e.g. Applied Machine Learning"
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                {isResearch ? "Research Summary" : "Consultancy Scope"}
              </label>
              <textarea
                required
                rows={3}
                value={summaryOrScope}
                onChange={(e) => setSummaryOrScope(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 p-3 text-xs"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                Evidence / Deliverable Note
              </label>
              <input
                value={evidenceNote}
                onChange={(e) => setEvidenceNote(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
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
                className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white"
              >
                {saving ? "Saving..." : "Save Record"}
              </button>
            </div>
          </form>
        </Card>
      ) : null}

      {loading ? (
        <p className="text-xs text-slate-500">Loading records...</p>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <Card key={item.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-slate-900">
                      {item.title}
                    </h3>
                    <StatusPill status={item.status} />
                  </div>
                  <p className="text-xs font-medium text-slate-600">
                    {isResearch
                      ? `${item.sponsorName} (${item.sponsorType?.replace("_", " ")})`
                      : `Client: ${item.clientOrganization}`}{" "}
                    · {item.domain}
                  </p>
                  <p className="text-xs text-slate-600">
                    {item.summary ?? item.scope}
                  </p>
                  {item.evidenceNote || item.deliverableNote ? (
                    <p className="text-[11px] text-slate-500">
                      Evidence: {item.evidenceNote ?? item.deliverableNote}
                    </p>
                  ) : null}
                </div>

                {!item.approvedByInstitution &&
                item.status !== "SUBMITTED_FOR_APPROVAL" ? (
                  <button
                    type="button"
                    onClick={() => submitForApproval(item.id)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Submit for Approval
                  </button>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
