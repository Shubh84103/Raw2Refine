"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Building2,
  Briefcase,
  GraduationCap,
  Lock,
  Mail,
  Sparkles,
  Users,
} from "lucide-react";
import { apiFetch, setAuthToken } from "@/lib/apiClient";

interface DemoAccount {
  id: string;
  name: string;
  email: string;
  role: "STUDENT" | "EMPLOYER" | "FACULTY" | "INSTITUTION";
  studentProfile?: {
    institution: { name: string };
    department: { name: string };
  } | null;
  employerProfile?: { companyName: string; industry: string } | null;
  facultyProfile?: {
    designation: string;
    institution: { name: string };
  } | null;
  institutionProfile?: { name: string; location: string } | null;
}

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoAccounts, setDemoAccounts] = useState<DemoAccount[]>([]);

  useEffect(() => {
    apiFetch("/api/auth/demo")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.accounts) setDemoAccounts(data.accounts);
      })
      .catch(() => {});
  }, []);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await apiFetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Login failed");
        return;
      }
      setAuthToken(data.token);
      router.push(data.redirectTo);
      router.refresh();
    } catch {
      setError("Network error while signing in");
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin(userId: string) {
    setError("");
    setLoading(true);
    try {
      const res = await apiFetch("/api/auth/demo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Demo login failed");
        return;
      }
      setAuthToken(data.token);
      router.push(data.redirectTo);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  const roleIcon = {
    STUDENT: <GraduationCap className="h-4 w-4 text-blue-600" />,
    EMPLOYER: <Briefcase className="h-4 w-4 text-teal-600" />,
    FACULTY: <Users className="h-4 w-4 text-indigo-600" />,
    INSTITUTION: <Building2 className="h-4 w-4 text-slate-700" />,
  };

  return (
    <div className="flex min-h-screen flex-col justify-center bg-slate-50 px-4 py-12">
      <div className="mx-auto grid w-full max-w-5xl gap-8 lg:grid-cols-12">
        {/* Standard Sign In */}
        <div className="rounded-xl border border-slate-200 bg-white p-7 shadow-card lg:col-span-5">
          <Link href="/" className="inline-flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-teal-600 text-white">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="text-base font-semibold text-slate-900">
              NexusBridge
            </span>
          </Link>

          <h1 className="mt-6 text-xl font-semibold text-slate-900">
            Sign in to your portal
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Unified authentication with role-based access control.
          </p>

          {error ? (
            <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
              {error}
            </div>
          ) : null}

          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Email address
              </label>
              <div className="relative mt-1.5">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="aarav.mehta@apex.edu"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Password
              </label>
              <div className="relative mt-1.5">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Demo@1234"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
            >
              {loading ? "Signing in..." : "Sign In"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-slate-500">
            New to the portal?{" "}
            <Link
              href="/register"
              className="font-semibold text-blue-600 hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>

        {/* One-Click Demo Accounts for Judges */}
        <div className="rounded-xl border border-slate-200 bg-white p-7 shadow-card lg:col-span-7">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="inline-flex items-center rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-700">
                Hackathon Judge Quick Access
              </span>
              <h2 className="mt-2 text-lg font-semibold text-slate-900">
                One-Click Demo Portals
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Explore all four interconnected dashboards sharing live
                PostgreSQL records. Manual password for all demo accounts:{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-800">
                  Demo@1234
                </code>
              </p>
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {demoAccounts.map((acc) => {
              const subtitle =
                acc.studentProfile?.institution.name ??
                acc.employerProfile?.companyName ??
                acc.facultyProfile?.institution.name ??
                acc.institutionProfile?.location ??
                "Portal Account";

              return (
                <button
                  key={acc.id}
                  type="button"
                  disabled={loading}
                  onClick={() => handleDemoLogin(acc.id)}
                  className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-left transition hover:border-blue-300 hover:bg-blue-50/40 disabled:opacity-60"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white">
                    {roleIcon[acc.role]}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-xs font-semibold text-slate-900">
                        {acc.name}
                      </span>
                      <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                        {acc.role}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[11px] text-slate-500">
                      {subtitle}
                    </p>
                    <p className="mt-1 truncate font-mono text-[11px] text-blue-600">
                      {acc.email}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
