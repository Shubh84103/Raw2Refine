import Link from "next/link";
import { Building2, SlidersHorizontal } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Primitives";

export default function EmployerSettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          Employer Workspace Settings
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          Manage company verification details and matching benchmark defaults.
        </p>
      </div>

      <Card>
        <CardHeader title="Quick Configuration" />
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <Link
            href="/employer/profile"
            className="flex items-start gap-3 rounded-xl border border-slate-200 p-4 hover:bg-slate-50"
          >
            <Building2 className="h-5 w-5 text-teal-600" />
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Company Profile & Contact Details
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Update organization metadata, industry, and location.
              </p>
            </div>
          </Link>
          <Link
            href="/employer/benchmarks"
            className="flex items-start gap-3 rounded-xl border border-slate-200 p-4 hover:bg-slate-50"
          >
            <SlidersHorizontal className="h-5 w-5 text-blue-600" />
            <div>
              <p className="text-sm font-semibold text-slate-900">
                Role Skill Benchmarks
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Adjust required proficiency levels and weights per role.
              </p>
            </div>
          </Link>
        </div>
      </Card>
    </div>
  );
}
