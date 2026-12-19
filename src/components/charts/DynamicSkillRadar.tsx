"use client";

import React from "react";
import {
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  Legend,
} from "recharts";
import type { RadarSkillAxis } from "@/types/portal";

interface DynamicSkillRadarProps {
  axes: RadarSkillAxis[];
  companyName: string;
  jobTitle: string;
  height?: number;
}

export function DynamicSkillRadar({
  axes,
  companyName,
  jobTitle,
  height = 380,
}: DynamicSkillRadarProps) {
  if (!axes || axes.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-xs text-slate-500">
        No skill benchmarks configured for this role yet.
      </div>
    );
  }

  const chartData = axes.map((axis) => ({
    skill: axis.skillName,
    student: axis.studentLevel,
    required: axis.requiredLevel,
    gap: axis.gap,
    status: axis.status,
  }));

  return (
    <div className="w-full">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
        <span>
          Dynamic Benchmark Axes ({axes.length} role skills) — Scale 0 to 5
        </span>
        <span className="font-medium text-slate-700">
          {companyName} · {jobTitle}
        </span>
      </div>
      <div style={{ width: "100%", height }}>
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart cx="50%" cy="50%" outerRadius="74%" data={chartData}>
            <PolarGrid stroke="#cbd5e1" strokeDasharray="3 3" />
            <PolarAngleAxis
              dataKey="skill"
              tick={{ fill: "#334155", fontSize: 12, fontWeight: 500 }}
            />
            <PolarRadiusAxis
              angle={90}
              domain={[0, 5]}
              tickCount={6}
              tick={{ fill: "#64748b", fontSize: 10 }}
              axisLine={false}
            />
            <Radar
              name="Company Required Benchmark"
              dataKey="required"
              stroke="#ea580c"
              strokeWidth={2.2}
              fill="#f97316"
              fillOpacity={0.2}
              dot={{ r: 3.5, fill: "#ea580c", strokeWidth: 0 }}
            />
            <Radar
              name="Your Verified Proficiency"
              dataKey="student"
              stroke="#2563eb"
              strokeWidth={2.5}
              fill="#3b82f6"
              fillOpacity={0.32}
              dot={{ r: 4, fill: "#1d4ed8", strokeWidth: 0 }}
            />
            <Tooltip
              content={({ active, payload }) => {
                if (!active || !payload || payload.length === 0) return null;
                const row = payload[0].payload as {
                  skill: string;
                  student: number;
                  required: number;
                  gap: number;
                  status: string;
                };
                return (
                  <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 shadow-lg">
                    <p className="text-xs font-semibold text-slate-900">
                      {row.skill}
                    </p>
                    <div className="mt-1.5 space-y-1 text-xs">
                      <p className="flex items-center justify-between gap-4 text-blue-700">
                        <span>Your Proficiency:</span>
                        <span className="font-semibold">{row.student} / 5</span>
                      </p>
                      <p className="flex items-center justify-between gap-4 text-orange-600">
                        <span>Company Required:</span>
                        <span className="font-semibold">{row.required} / 5</span>
                      </p>
                      <p className="flex items-center justify-between gap-4 border-t border-slate-100 pt-1 text-slate-600">
                        <span>Gap:</span>
                        <span className="font-medium">
                          {row.gap > 0 ? `-${row.gap}` : "0 (Met)"} · {row.status}
                        </span>
                      </p>
                    </div>
                  </div>
                );
              }}
            />
            <Legend
              wrapperStyle={{ fontSize: "12px", paddingTop: "8px" }}
              iconType="circle"
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
