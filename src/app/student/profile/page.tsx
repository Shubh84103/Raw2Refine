"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, FileText, Upload } from "lucide-react";
import { Card, CardHeader, StatusPill } from "@/components/ui/Primitives";
import { formatDate } from "@/lib/utils";
import { apiFetch, openProtectedFile } from "@/lib/apiClient";

interface InstitutionOpt {
  id: string;
  name: string;
  departments: Array<{ id: string; name: string }>;
}

interface CertRow {
  id: string;
  title: string;
  issuer: string;
  issueDate: string;
  fileName: string;
  filePath: string;
  verificationNote: string;
}

export default function StudentProfilePage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState("");
  const [institutions, setInstitutions] = useState<InstitutionOpt[]>([]);
  const [certificates, setCertificates] = useState<CertRow[]>([]);

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [bio, setBio] = useState("");
  const [yearOfStudy, setYearOfStudy] = useState(4);
  const [institutionId, setInstitutionId] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [careerInterests, setCareerInterests] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");

  // Academic records (kept strictly separate from verified skills)
  const [rollNumber, setRollNumber] = useState("");
  const [tenthPercentage, setTenthPercentage] = useState(90);
  const [twelfthPercentage, setTwelfthPercentage] = useState(88);
  const [currentCgpa, setCurrentCgpa] = useState(8.5);
  const [semester, setSemester] = useState(7);
  const [verifiedByInst, setVerifiedByInst] = useState(false);

  // Certificate upload state
  const [certTitle, setCertTitle] = useState("");
  const [certIssuer, setCertIssuer] = useState("");
  const [certDate, setCertDate] = useState("");
  const [certFile, setCertFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [certMsg, setCertMsg] = useState("");

  async function loadProfile() {
    const [profRes, instRes] = await Promise.all([
      apiFetch("/api/student/profile"),
      apiFetch("/api/meta/institutions"),
    ]);
    if (instRes.ok) {
      const iData = await instRes.json();
      setInstitutions(iData.institutions ?? []);
    }
    if (profRes.ok) {
      const data = await profRes.json();
      const p = data.profile;
      const sp = p?.studentProfile;
      setName(p?.name ?? "");
      setPhone(sp?.phone ?? "");
      setCity(sp?.city ?? "");
      setBio(sp?.bio ?? "");
      setYearOfStudy(sp?.yearOfStudy ?? 3);
      setInstitutionId(sp?.institution?.id ?? "");
      setDepartmentId(sp?.department?.id ?? "");
      setCareerInterests((sp?.careerInterests ?? []).join(", "));
      setGithubUrl(sp?.githubUrl ?? "");
      setLinkedinUrl(sp?.linkedinUrl ?? "");
      setCertificates(p?.certificates ?? []);
      if (sp?.academicRecord) {
        setRollNumber(sp.academicRecord.rollNumber ?? "");
        setTenthPercentage(sp.academicRecord.tenthPercentage);
        setTwelfthPercentage(sp.academicRecord.twelfthPercentage);
        setCurrentCgpa(sp.academicRecord.currentCgpa);
        setSemester(sp.academicRecord.semester);
        setVerifiedByInst(sp.academicRecord.verifiedByInstitution);
      }
    }
    setLoading(false);
  }

  useEffect(() => {
    loadProfile();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSavedMsg("");
    try {
      const res = await apiFetch("/api/student/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          phone,
          city,
          bio,
          yearOfStudy,
          institutionId,
          departmentId,
          githubUrl,
          linkedinUrl,
          careerInterests: careerInterests
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          academicRecord: {
            rollNumber,
            tenthPercentage,
            twelfthPercentage,
            currentCgpa,
            semester,
          },
        }),
      });
      if (res.ok) {
        setSavedMsg("Profile & academic record saved.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleCertUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!certFile) return;
    setUploading(true);
    setCertMsg("");
    try {
      const fd = new FormData();
      fd.append("title", certTitle);
      fd.append("issuer", certIssuer);
      fd.append("issueDate", certDate);
      fd.append("category", "Supporting Certificate");
      fd.append("file", certFile);

      const res = await apiFetch("/api/certificates", {
        method: "POST",
        body: fd,
      });
      const data = await res.json();
      if (res.ok) {
        setCertTitle("");
        setCertIssuer("");
        setCertDate("");
        setCertFile(null);
        setCertMsg(
          "Certificate stored locally (S3-ready storage abstraction). Note: supporting evidence does not grant skill proficiency."
        );
        await loadProfile();
      } else {
        setCertMsg(data.error ?? "Upload failed");
      }
    } finally {
      setUploading(false);
    }
  }

  const selectedInst = institutions.find((i) => i.id === institutionId);

  if (loading) {
    return <p className="text-xs text-slate-500">Loading profile...</p>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">
          My Profile & Academic Records
        </h1>
        <p className="mt-0.5 text-xs text-slate-500">
          Academic records are stored separately from platform-assessed skills.
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <Card>
          <CardHeader
            title="Personal & Institutional Details"
            action={
              savedMsg ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  {savedMsg}
                </span>
              ) : null
            }
          />
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Full Name
              </label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                City
              </label>
              <input
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                College / Institution
              </label>
              <select
                value={institutionId}
                onChange={(e) => {
                  const inst = institutions.find(
                    (i) => i.id === e.target.value
                  );
                  setInstitutionId(e.target.value);
                  setDepartmentId(inst?.departments[0]?.id ?? "");
                }}
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs focus:border-blue-500 focus:outline-none"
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
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs focus:border-blue-500 focus:outline-none"
              >
                {(selectedInst?.departments ?? []).map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Year of Study
              </label>
              <input
                type="number"
                min={1}
                max={6}
                value={yearOfStudy}
                onChange={(e) => setYearOfStudy(Number(e.target.value))}
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Phone
              </label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                Career Interests (comma-separated)
              </label>
              <input
                value={careerInterests}
                onChange={(e) => setCareerInterests(e.target.value)}
                placeholder="Full-Stack Engineering, Machine Learning"
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                GitHub URL
              </label>
              <input
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                LinkedIn URL
              </label>
              <input
                value={linkedinUrl}
                onChange={(e) => setLinkedinUrl(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                Bio / Objective
              </label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 p-3 text-xs focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Academic Records (Separated from Verified Skills)"
            description="Marks & CGPA are academic indicators; industry skill levels require platform assessments."
            action={
              verifiedByInst ? <StatusPill status="VERIFIED" /> : undefined
            }
          />
          <div className="grid gap-4 p-5 sm:grid-cols-5">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Roll Number
              </label>
              <input
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                10th Marks (%)
              </label>
              <input
                type="number"
                step="0.1"
                min={0}
                max={100}
                value={tenthPercentage}
                onChange={(e) => setTenthPercentage(Number(e.target.value))}
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                12th Marks (%)
              </label>
              <input
                type="number"
                step="0.1"
                min={0}
                max={100}
                value={twelfthPercentage}
                onChange={(e) => setTwelfthPercentage(Number(e.target.value))}
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Current CGPA (0–10)
              </label>
              <input
                type="number"
                step="0.1"
                min={0}
                max={10}
                value={currentCgpa}
                onChange={(e) => setCurrentCgpa(Number(e.target.value))}
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Semester
              </label>
              <input
                type="number"
                min={1}
                max={12}
                value={semester}
                onChange={(e) => setSemester(Number(e.target.value))}
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
              />
            </div>
          </div>
          <div className="flex justify-end border-t border-slate-100 px-5 py-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Profile & Academic Record"}
            </button>
          </div>
        </Card>
      </form>

      {/* Supporting Certificates Upload */}
      <Card>
        <CardHeader
          title="Supporting Certificates (Local Storage · S3-Ready)"
          description="Certificates serve as supporting evidence only — they never award automatic skill proficiency."
        />
        <div className="grid gap-6 p-5 lg:grid-cols-12">
          <form
            onSubmit={handleCertUpload}
            className="space-y-3 lg:col-span-5"
          >
            <input
              required
              value={certTitle}
              onChange={(e) => setCertTitle(e.target.value)}
              placeholder="Certificate Title (e.g. AWS Cloud Practitioner)"
              className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
            />
            <input
              required
              value={certIssuer}
              onChange={(e) => setCertIssuer(e.target.value)}
              placeholder="Issuing Organization"
              className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
            />
            <input
              type="date"
              required
              value={certDate}
              onChange={(e) => setCertDate(e.target.value)}
              className="h-9 w-full rounded-lg border border-slate-200 px-3 text-xs"
            />
            <input
              type="file"
              required
              accept=".pdf,.png,.jpg,.jpeg,.webp"
              onChange={(e) => setCertFile(e.target.files?.[0] ?? null)}
              className="w-full text-xs text-slate-600"
            />
            <button
              type="submit"
              disabled={uploading}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Upload className="h-3.5 w-3.5" />
              {uploading ? "Uploading..." : "Upload Supporting Certificate"}
            </button>
            {certMsg ? (
              <p className="text-[11px] text-teal-700">{certMsg}</p>
            ) : null}
          </form>

          <div className="space-y-2 lg:col-span-7">
            {certificates.length === 0 ? (
              <p className="text-xs text-slate-500">
                No certificates uploaded yet.
              </p>
            ) : (
              certificates.map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50/60 p-3 text-xs"
                >
                  <div>
                    <p className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                      <FileText className="h-3.5 w-3.5 text-blue-600" />
                      {c.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {c.issuer} · {formatDate(c.issueDate)}
                    </p>
                    <p className="mt-0.5 text-[10px] text-amber-700">
                      {c.verificationNote}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openProtectedFile(c.filePath)}
                    className="rounded border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-blue-600 hover:bg-blue-50"
                  >
                    View File
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
