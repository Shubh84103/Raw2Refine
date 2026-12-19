"use client";

import React, { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Microscope } from "lucide-react";
import { Card, CardHeader, StatusPill } from "@/components/ui/Primitives";
import { useInstitutionAnalytics } from "@/hooks/useInstitutionAnalytics";
import { apiFetch } from "@/lib/apiClient";

export default function InstitutionResearchPage() {
  const { data, loading, reload } = useInstitutionAnalytics();
  const [notice, setNotice] = useState("");
  const [pendingItems, setPendingItems] = useState<{
    research: Array<{
      id: string;
      title: string;
      sponsorName: string;
      domain: string;
      status: string;
      approvedByInstitution: boolean;
      faculty: { user: { name: string } };
    }>;
    consultancy: Array<{
      id: string;
      title: string;
      clientOrganization: string;
      domain: string;
      status: string;
      approvedByInstitution: boolean;
      faculty: { user: { name: string } };
    }>;
  }>({ research: [], consultancy: [] });

  const loadProjects = useCallback(async () => {
    const res = await apiFetch("/api/institution/projects");
    if (res.ok) {
      const json = await res.json();
      setPendingItems(json);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  async function approve(entityType: "RESEARCH" | "CONSULTANCY", id: string) {
    const res = await apiFetch("/api/institution/approvals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ entityType, id }),
    });
    if (res.ok) {
      setNotice(
        "Project approved! Faculty portfolio and achievement badges updated automatically."
      );
      await Promise.all([loadProjects(), reload()]);
    }
  }

  if (loading || !data) {
    return <p className="text-xs text-slate-500">Loading research & consultancy...</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          Research & Consultancy Governance
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          Review and approve faculty industry-sponsored research and consultancy
          deliverables.
        </p>
      </div>

      {notice ? (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-medium text-emerald-800">
          {notice}
        </div>
      ) : null}

      <Card>
        <CardHeader
          title="Sponsored Research Projects"
          description={`${data.summary.researchProjectsCount} institutional project(s)`}
        />
        <div className="divide-y divide-slate-100">
          {pendingItems.research.map((r) => (
            <div
              key={r.id}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-xs"
            >
              <div>
                <p className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                  <Microscope className="h-3.5 w-3.5 text-indigo-600" />
                  {r.title}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Lead: {r.faculty.user.name} · Sponsor: {r.sponsorName} ·{" "}
                  {r.domain}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusPill status={r.status} />
                {!r.approvedByInstitution ? (
                  <button
                    type="button"
                    onClick={() => approve("RESEARCH", r.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-teal-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve
                  </button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Consultancy Engagements"
          description={`${data.summary.consultancyProjectsCount} consultancy record(s)`}
        />
        <div className="divide-y divide-slate-100">
          {pendingItems.consultancy.map((c) => (
            <div
              key={c.id}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-xs"
            >
              <div>
                <p className="font-semibold text-slate-900">{c.title}</p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Lead: {c.faculty.user.name} · Client: {c.clientOrganization} ·{" "}
                  {c.domain}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusPill status={c.status} />
                {!c.approvedByInstitution ? (
                  <button
                    type="button"
                    onClick={() => approve("CONSULTANCY", c.id)}
                    className="inline-flex items-center gap-1 rounded-lg bg-teal-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-teal-700"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Approve
                  </button>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
