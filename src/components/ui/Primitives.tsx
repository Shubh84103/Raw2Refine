import React from "react";
import { cn } from "@/lib/utils";

export function Card({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-slate-200/90 bg-white shadow-card transition-shadow hover:shadow-card-hover",
        className
      )}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4",
        className
      )}
    >
      <div>
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        {description ? (
          <p className="mt-0.5 text-xs text-slate-500">{description}</p>
        ) : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function StatCard({
  label,
  value,
  subtext,
  icon,
  accent = "blue",
}: {
  label: string;
  value: string | number;
  subtext?: string;
  icon: React.ReactNode;
  accent?: "blue" | "teal" | "slate" | "amber" | "emerald";
}) {
  const accentStyles = {
    blue: "bg-blue-50 text-blue-600 border-blue-100",
    teal: "bg-teal-50 text-teal-600 border-teal-100",
    slate: "bg-slate-100 text-slate-700 border-slate-200",
    amber: "bg-amber-50 text-amber-600 border-amber-100",
    emerald: "bg-emerald-50 text-emerald-600 border-emerald-100",
  }[accent];

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
            {label}
          </p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
            {value}
          </p>
          {subtext ? (
            <p className="mt-1 text-xs text-slate-500">{subtext}</p>
          ) : null}
        </div>
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border",
            accentStyles
          )}
        >
          {icon}
        </div>
      </div>
    </Card>
  );
}

export function StatusPill({ status }: { status: string }) {
  const normalized = status.toUpperCase();
  let cls = "bg-slate-100 text-slate-700 border-slate-200";
  if (
    [
      "VERIFIED",
      "COMPLETED",
      "SELECTED",
      "APPROVED",
      "OPEN",
      "MEETS REQUIREMENT",
      "PASSED",
      "ATTENDED",
      "READY",
    ].includes(normalized)
  ) {
    cls = "bg-emerald-50 text-emerald-700 border-emerald-200";
  } else if (
    ["SHORTLISTED", "INTERVIEW", "ACTIVE", "ONGOING", "IN_PROGRESS"].includes(
      normalized
    )
  ) {
    cls = "bg-blue-50 text-blue-700 border-blue-200";
  } else if (
    [
      "UNDER_REVIEW",
      "APPLIED",
      "REGISTERED",
      "UPCOMING",
      "SUBMITTED_FOR_APPROVAL",
      "NEEDS IMPROVEMENT",
      "FLAGGED",
    ].includes(normalized)
  ) {
    cls = "bg-amber-50 text-amber-700 border-amber-200";
  } else if (
    ["REJECTED", "SUSPENDED", "CLOSED", "NOT ASSESSED", "NOT_ASSESSED"].includes(
      normalized
    )
  ) {
    cls = "bg-rose-50 text-rose-700 border-rose-200";
  }

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
        cls
      )}
    >
      {status.replace(/_/g, " ")}
    </span>
  );
}

export function ProgressBar({
  value,
  max = 100,
  color = "blue",
}: {
  value: number;
  max?: number;
  color?: "blue" | "teal" | "amber" | "emerald";
}) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  const barCls = {
    blue: "bg-blue-600",
    teal: "bg-teal-600",
    amber: "bg-amber-500",
    emerald: "bg-emerald-600",
  }[color];

  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
      <div
        className={cn("h-full rounded-full transition-all duration-300", barCls)}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-12 text-center">
      <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-slate-500 shadow-sm ring-1 ring-slate-200">
        {icon}
      </div>
      <h4 className="mt-3 text-sm font-semibold text-slate-900">{title}</h4>
      <p className="mt-1 max-w-md text-xs text-slate-500">{description}</p>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
