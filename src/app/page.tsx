import Link from "next/link";
import {
  ArrowRight,
  Award,
  BarChart3,
  Briefcase,
  Building2,
  CheckCircle2,
  GraduationCap,
  Radar,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";

export default function HomePage() {

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-teal-600 text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="text-base font-semibold tracking-tight text-slate-900">
              NexusBridge
            </span>
            <span className="hidden rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 sm:inline-block">
              Academia–Industry Portal
            </span>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Sign In / Demo Access
            </Link>
            <Link
              href="/register"
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
            >
              Create Account
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            Assessment-Verified Skills · Live Industry Benchmarks
          </div>
          <h1 className="mt-5 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            Bridging Academic Training and Real-World Industry Competencies
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base">
            A unified collaboration portal linking{" "}
            <strong className="font-semibold text-slate-800">Students</strong>,{" "}
            <strong className="font-semibold text-slate-800">Employers</strong>,{" "}
            <strong className="font-semibold text-slate-800">Faculty</strong>, and{" "}
            <strong className="font-semibold text-slate-800">Institutions</strong>{" "}
            on one shared PostgreSQL backend — from proctored assessments and
            dynamic skill-gap radar charts to FDPs and placement readiness.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/login"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
            >
              Launch Demo Portals
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/register"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Register New Account
            </Link>
          </div>
        </div>

        {/* 4 Stakeholder Cards */}
        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              title: "Students",
              icon: <GraduationCap className="h-5 w-5 text-blue-600" />,
              desc: "Take verified MCQ & coding assessments, auto-build portfolios, compare skills dynamically on a radar chart against company roles, and apply.",
            },
            {
              title: "Employers",
              icon: <Briefcase className="h-5 w-5 text-teal-600" />,
              desc: "Define weighted job skill benchmarks, discover matched candidates using verified proficiency (never self-claims), and manage hiring pipelines.",
            },
            {
              title: "Faculty / Academicians",
              icon: <Users className="h-5 w-5 text-indigo-600" />,
              desc: "Track FDPs, industrial training, sponsored research, consultancy, and host workshops that verify student participation and award badges.",
            },
            {
              title: "Institutions",
              icon: <Building2 className="h-5 w-5 text-slate-700" />,
              desc: "Monitor department skill distributions, configurable placement readiness, faculty development, and real-time industry demand gaps.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-card"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-100 bg-slate-50">
                {item.icon}
              </div>
              <h2 className="mt-3.5 text-sm font-semibold text-slate-900">
                {item.title}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                {item.desc}
              </p>
            </div>
          ))}
        </div>

        {/* Core Differentiators */}
        <div className="mt-10 rounded-xl border border-slate-200 bg-white p-6 shadow-card">
          <div className="grid gap-6 md:grid-cols-3">
            <div className="flex items-start gap-3">
              <Radar className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Dynamic Company Skill Radar
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  Radar axes regenerate dynamically for every company and role
                  selected, plotting verified proficiency vs. industry benchmarks.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Award className="mt-0.5 h-5 w-5 shrink-0 text-teal-600" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Assessment-Driven Verification
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  Uploaded certificates stay supporting evidence; proficiency levels
                  0–5 and mastery badges require verified assessment scores.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <BarChart3 className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Closed-Loop Demand Feedback
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  Employer job postings immediately surface skill gaps on the
                  Institution dashboard, triggering targeted faculty workshops.
                </p>
              </div>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              Role-Based Access Control (RBAC)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              PostgreSQL + Prisma ORM
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              10+ Seeded Students, 3 Employers, 2 Institutions, 5 Faculty
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}
