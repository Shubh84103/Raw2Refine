"use client";

import React, { useState } from "react";
import { Layers, Plus } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Primitives";
import { useInstitutionAnalytics } from "@/hooks/useInstitutionAnalytics";
import { apiFetch } from "@/lib/apiClient";

export default function InstitutionDepartmentsPage() {
  const { data, loading, reload } = useInstitutionAnalytics();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [headName, setHeadName] = useState("");
  const [saving, setSaving] = useState(false);

  async function addDepartment(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await apiFetch("/api/institution/departments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, code, headName }),
      });
      if (res.ok) {
        setName("");
        setCode("");
        setHeadName("");
        await reload();
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading || !data) {
    return <p className="text-xs text-slate-500">Loading departments...</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          Departments Management
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          Manage academic departments, student cohorts, and faculty allocations.
        </p>
      </div>

      <Card>
        <CardHeader title="Add Academic Department" />
        <form
          onSubmit={addDepartment}
          className="grid gap-3 p-5 sm:grid-cols-4 sm:items-end"
        >
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-slate-700">
              Department Name
            </label>
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Cloud & Cyber Security"
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Code
            </label>
            <input
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="CCS"
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Head of Department
            </label>
            <input
              value={headName}
              onChange={(e) => setHeadName(e.target.value)}
              placeholder="Dr. S. Rao"
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
            />
          </div>
          <div className="sm:col-span-4 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <Plus className="h-3.5 w-3.5" />
              {saving ? "Adding..." : "Create Department"}
            </button>
          </div>
        </form>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        {data.departmentBreakdown.map((d) => (
          <Card key={d.departmentId} className="p-5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700">
                <Layers className="h-4 w-4" />
                {d.code}
              </span>
              <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                Avg Skill {d.avgProficiency}/5
              </span>
            </div>
            <h3 className="mt-2.5 text-base font-semibold text-slate-900">
              {d.departmentName}
            </h3>
            <div className="mt-4 grid grid-cols-3 gap-2 rounded-lg border border-slate-100 bg-slate-50 p-3 text-center text-[11px]">
              <div>
                <p className="text-slate-500">Students</p>
                <p className="font-semibold text-slate-900">{d.studentCount}</p>
              </div>
              <div>
                <p className="text-slate-500">Faculty</p>
                <p className="font-semibold text-slate-900">{d.facultyCount}</p>
              </div>
              <div>
                <p className="text-slate-500">Ready</p>
                <p className="font-semibold text-emerald-700">{d.readyCount}</p>
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
