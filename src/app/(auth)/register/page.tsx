"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Sparkles } from "lucide-react";
import { apiFetch, setAuthToken } from "@/lib/apiClient";

interface InstitutionOption {
  id: string;
  name: string;
  departments: Array<{ id: string; name: string }>;
}

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<
    "STUDENT" | "EMPLOYER" | "FACULTY" | "INSTITUTION"
  >("STUDENT");
  const [organizationName, setOrganizationName] = useState("");
  const [institutions, setInstitutions] = useState<InstitutionOption[]>([]);
  const [institutionId, setInstitutionId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiFetch("/api/meta/institutions")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.institutions?.length) {
          setInstitutions(data.institutions);
          setInstitutionId(data.institutions[0].id);
          setDepartmentId(data.institutions[0].departments[0]?.id ?? "");
        }
      })
      .catch(() => {});
  }, []);

  const selectedInst = institutions.find((i) => i.id === institutionId);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await apiFetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          password,
          role,
          organizationName: organizationName || undefined,
          institutionId: institutionId || undefined,
          departmentId: departmentId || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Registration failed");
        return;
      }
      setAuthToken(data.token);
      router.push(data.redirectTo);
      router.refresh();
    } catch {
      setError("Unable to register account");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-lg rounded-xl border border-slate-200 bg-white p-7 shadow-card">
        <Link href="/" className="inline-flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-blue-600 to-teal-600 text-white">
            <Sparkles className="h-4 w-4" />
          </div>
          <span className="text-base font-semibold text-slate-900">
            NexusBridge
          </span>
        </Link>

        <h1 className="mt-5 text-xl font-semibold text-slate-900">
          Create your stakeholder account
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          Join as a Student, Employer, Faculty member, or Institution.
        </p>

        {error ? (
          <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
            {error}
          </div>
        ) : null}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700">
              Account Role
            </label>
            <select
              value={role}
              onChange={(e) =>
                setRole(
                  e.target.value as
                    | "STUDENT"
                    | "EMPLOYER"
                    | "FACULTY"
                    | "INSTITUTION"
                )
              }
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none"
            >
              <option value="STUDENT">Student</option>
              <option value="EMPLOYER">Employer / Company</option>
              <option value="FACULTY">Academician / Faculty</option>
              <option value="INSTITUTION">Institution / College</option>
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Jane Doe"
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jane@college.edu"
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Password (minimum 6 characters)
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          {(role === "EMPLOYER" || role === "INSTITUTION") && (
            <div>
              <label className="block text-xs font-medium text-slate-700">
                {role === "EMPLOYER" ? "Company Name" : "Institution Name"}
              </label>
              <input
                type="text"
                required
                value={organizationName}
                onChange={(e) => setOrganizationName(e.target.value)}
                placeholder={
                  role === "EMPLOYER"
                    ? "Acme Technologies"
                    : "National Institute of Engineering"
                }
                className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
          )}

          {(role === "STUDENT" || role === "FACULTY") &&
            institutions.length > 0 && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Institution
                  </label>
                  <select
                    value={institutionId}
                    onChange={(e) => {
                      const nextInst = institutions.find(
                        (i) => i.id === e.target.value
                      );
                      setInstitutionId(e.target.value);
                      setDepartmentId(nextInst?.departments[0]?.id ?? "");
                    }}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none"
                  >
                    {institutions.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Department
                  </label>
                  <select
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                    className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm focus:border-blue-500 focus:outline-none"
                  >
                    {(selectedInst?.departments ?? []).map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

          <button
            type="submit"
            disabled={loading}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Create Account"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-slate-500">
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-semibold text-blue-600 hover:underline"
          >
            Sign in or use demo access
          </Link>
        </p>
      </div>
    </div>
  );
}
