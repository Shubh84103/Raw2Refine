"use client";

import { useRouter } from "next/navigation";
import { EmployerJobEditor } from "@/components/dashboards/EmployerJobEditor";

export default function EmployerPostJobPage() {
  const router = useRouter();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          Post New Opportunity
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          Publishing a job notifies matching students and sends live industry
          skill demand signals to partner institutions.
        </p>
      </div>
      <EmployerJobEditor onSaved={() => router.push("/employer/jobs")} />
    </div>
  );
}
