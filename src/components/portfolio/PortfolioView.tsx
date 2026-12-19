"use client";

import React from "react";
import {
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  FileText,
  FolderGit2,
  GraduationCap,
  ShieldCheck,
  Trophy,
} from "lucide-react";
import {
  Card,
  CardHeader,
  ProgressBar,
  StatusPill,
} from "@/components/ui/Primitives";
import { formatDate } from "@/lib/utils";
import { getProficiencyLabel } from "@/types/portal";
import { openProtectedFile } from "@/lib/apiClient";

export interface PortfolioUserPayload {
  id: string;
  name: string;
  email: string;
  studentProfile?: {
    yearOfStudy: number;
    city?: string | null;
    bio?: string | null;
    careerInterests: string[];
    githubUrl?: string | null;
    linkedinUrl?: string | null;
    institution: { name: string; location: string };
    department: { name: string; code: string };
    academicRecord?: {
      rollNumber?: string | null;
      tenthPercentage: number;
      twelfthPercentage: number;
      currentCgpa: number;
      semester: number;
      verifiedByInstitution: boolean;
    } | null;
  } | null;
  verifiedSkills: Array<{
    id: string;
    proficiencyLevel: number;
    latestScore: number;
    assessmentCount: number;
    lastAssessedAt?: string | null;
    skill: { id: string; name: string; category: string };
  }>;
  assessmentAttempts: Array<{
    id: string;
    percentage: number;
    passed: boolean;
    status: string;
    submittedAt?: string | null;
    assessment: { title: string; category: string; difficulty: string };
  }>;
  userBadges: Array<{
    id: string;
    issuedAt: string;
    evidenceSummary?: string | null;
    badge: {
      name: string;
      category: string;
      description: string;
    };
  }>;
  portfolio?: {
    headline?: string | null;
    summary?: string | null;
    completenessScore: number;
    activities: Array<{
      id: string;
      activityType: string;
      title: string;
      organization?: string | null;
      description?: string | null;
      date: string;
      verified: boolean;
      verifiedBy?: string | null;
    }>;
  } | null;
  certificates: Array<{
    id: string;
    title: string;
    issuer: string;
    issueDate: string;
    filePath: string;
    verificationNote: string;
  }>;
  courseEnrollments: Array<{
    id: string;
    completedAt?: string | null;
    course: { title: string; provider: string; targetSkill: { name: string } };
  }>;
  eventRegistrations: Array<{
    id: string;
    status: string;
    event: { title: string; type: string; hostName: string; scheduledAt: string };
  }>;
}

/**
 * Recruiter-friendly automatic Student Portfolio.
 * CRITICAL RULE: Never renders an overall radar chart inside the portfolio.
 */
export function PortfolioView({
  data,
  isOwner = false,
}: {
  data: PortfolioUserPayload;
  isOwner?: boolean;
}) {
  const sp = data.studentProfile;
  const technicalSkills = data.verifiedSkills.filter(
    (s) => s.skill.category !== "Communication & Soft Skills"
  );
  const softSkills = data.verifiedSkills.filter(
    (s) => s.skill.category === "Communication & Soft Skills"
  );
  const projects =
    data.portfolio?.activities.filter((a) => a.activityType === "PROJECT") ?? [];
  const internships =
    data.portfolio?.activities.filter((a) => a.activityType === "INTERNSHIP") ??
    [];

  return (
    <div className="space-y-6">
      {/* Header Card */}
      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-teal-600 text-lg font-semibold text-white">
              {data.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-semibold text-slate-900">
                  {data.name}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                  <ShieldCheck className="h-3 w-3" />
                  Verified Portfolio
                </span>
              </div>
              <p className="mt-1 text-xs font-medium text-slate-600">
                {sp?.institution.name} · {sp?.department.name} · Year{" "}
                {sp?.yearOfStudy}
              </p>
              {sp?.bio ? (
                <p className="mt-2 max-w-2xl text-xs leading-relaxed text-slate-600">
                  {sp.bio}
                </p>
              ) : null}
              {sp?.careerInterests?.length ? (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {sp.careerInterests.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-600"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          <div className="w-full max-w-xs rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-600">
                Portfolio Completeness
              </span>
              <span className="font-semibold text-blue-700">
                {data.portfolio?.completenessScore ?? 0}%
              </span>
            </div>
            <div className="mt-2">
              <ProgressBar
                value={data.portfolio?.completenessScore ?? 0}
                color="blue"
              />
            </div>
            <p className="mt-2 text-[11px] text-slate-500">
              {isOwner
                ? "Auto-updates on every verified assessment, course, workshop, or project."
                : "Verified directly from institutional & platform assessment records."}
            </p>
          </div>
        </div>
      </Card>

      {/* Academic Records (Strictly Separated from Platform-Verified Skills) */}
      <Card>
        <CardHeader
          title="Academic Records"
          description="Institutional academic credentials — kept strictly separate from platform-assessed technical skills."
          action={
            sp?.academicRecord?.verifiedByInstitution ? (
              <StatusPill status="VERIFIED" />
            ) : null
          }
        />
        {sp?.academicRecord ? (
          <div className="grid gap-4 p-5 sm:grid-cols-4">
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
              <p className="text-[11px] font-medium uppercase text-slate-500">
                College CGPA
              </p>
              <p className="mt-1 text-xl font-semibold text-slate-900">
                {sp.academicRecord.currentCgpa} / 10
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
              <p className="text-[11px] font-medium uppercase text-slate-500">
                12th Marks
              </p>
              <p className="mt-1 text-xl font-semibold text-slate-900">
                {sp.academicRecord.twelfthPercentage}%
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
              <p className="text-[11px] font-medium uppercase text-slate-500">
                10th Marks
              </p>
              <p className="mt-1 text-xl font-semibold text-slate-900">
                {sp.academicRecord.tenthPercentage}%
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
              <p className="text-[11px] font-medium uppercase text-slate-500">
                Semester / Roll No
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                Sem {sp.academicRecord.semester} ·{" "}
                {sp.academicRecord.rollNumber || "N/A"}
              </p>
            </div>
          </div>
        ) : (
          <p className="p-5 text-xs text-slate-500">
            Academic marks are hidden or not provided.
          </p>
        )}
      </Card>

      {/* Verified Technical & Soft Skills */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Verified Technical Skills"
            description="Calculated strictly from valid platform assessments (0–5 scale)."
          />
          <div className="space-y-3 p-5">
            {technicalSkills.length === 0 ? (
              <p className="text-xs text-slate-500">
                No verified technical assessments completed yet.
              </p>
            ) : (
              technicalSkills.map((vs) => (
                <div key={vs.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">
                      {vs.skill.name}
                    </span>
                    <span className="text-slate-600">
                      {vs.proficiencyLevel}/5 ·{" "}
                      {getProficiencyLabel(vs.proficiencyLevel)} (
                      {vs.assessmentCount} test{vs.assessmentCount > 1 ? "s" : ""}
                      )
                    </span>
                  </div>
                  <ProgressBar
                    value={vs.proficiencyLevel}
                    max={5}
                    color="blue"
                  />
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Verified Soft Skills & Achievement Badges"
            description="Mastery badges require assessment evidence; participation badges reflect verified activity."
          />
          <div className="space-y-4 p-5">
            {softSkills.length > 0 ? (
              <div className="space-y-2 border-b border-slate-100 pb-4">
                {softSkills.map((vs) => (
                  <div key={vs.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">
                        {vs.skill.name}
                      </span>
                      <span className="text-teal-700">
                        {vs.proficiencyLevel}/5 ·{" "}
                        {getProficiencyLabel(vs.proficiencyLevel)}
                      </span>
                    </div>
                    <ProgressBar
                      value={vs.proficiencyLevel}
                      max={5}
                      color="teal"
                    />
                  </div>
                ))}
              </div>
            ) : null}

            <div className="grid gap-2.5 sm:grid-cols-2">
              {data.userBadges.length === 0 ? (
                <p className="text-xs text-slate-500">No badges earned yet.</p>
              ) : (
                data.userBadges.map((ub) => (
                  <div
                    key={ub.id}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                        <Trophy className="h-3.5 w-3.5 text-amber-500" />
                        {ub.badge.name}
                      </span>
                      <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-600 ring-1 ring-slate-200">
                        {ub.badge.category}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-600">
                      {ub.evidenceSummary || ub.badge.description}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </Card>
      </div>

      {/* Projects, Internships, Workshops & Courses */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            title="Projects & Internships"
            description="Verified technical builds and industry experience."
          />
          <div className="divide-y divide-slate-100">
            {projects.length === 0 && internships.length === 0 ? (
              <p className="p-5 text-xs text-slate-500">
                No projects or internships recorded yet.
              </p>
            ) : (
              [...internships, ...projects].map((act) => (
                <div key={act.id} className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                      {act.activityType === "INTERNSHIP" ? (
                        <Briefcase className="h-3.5 w-3.5 text-teal-600" />
                      ) : (
                        <FolderGit2 className="h-3.5 w-3.5 text-blue-600" />
                      )}
                      {act.title}
                    </span>
                    <StatusPill status={act.activityType} />
                  </div>
                  <p className="mt-1 text-[11px] font-medium text-slate-600">
                    {act.organization} · {formatDate(act.date)}
                  </p>
                  {act.description ? (
                    <p className="mt-1 text-xs text-slate-600">
                      {act.description}
                    </p>
                  ) : null}
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Workshops, Events & Completed Courses"
            description="Attendance verified by faculty/institution organizers."
          />
          <div className="divide-y divide-slate-100">
            {data.eventRegistrations.map((er) => (
              <div key={er.id} className="flex items-start justify-between gap-3 p-4">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                    <GraduationCap className="h-3.5 w-3.5 text-indigo-600" />
                    {er.event.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {er.event.hostName} · {formatDate(er.event.scheduledAt)}
                  </p>
                </div>
                <StatusPill status={er.status} />
              </div>
            ))}
            {data.courseEnrollments.map((ce) => (
              <div key={ce.id} className="flex items-start justify-between gap-3 p-4">
                <div>
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-900">
                    <BookOpen className="h-3.5 w-3.5 text-blue-600" />
                    {ce.course.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {ce.course.provider} · {ce.course.targetSkill.name}
                  </p>
                </div>
                <StatusPill status="COMPLETED" />
              </div>
            ))}
            {data.eventRegistrations.length === 0 &&
            data.courseEnrollments.length === 0 ? (
              <p className="p-5 text-xs text-slate-500">
                No completed courses or verified workshops yet.
              </p>
            ) : null}
          </div>
        </Card>
      </div>

      {/* Assessment History & Supporting Certificates */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader title="Verified Assessment History" />
          <div className="divide-y divide-slate-100">
            {data.assessmentAttempts.length === 0 ? (
              <p className="p-5 text-xs text-slate-500">
                No completed assessments yet.
              </p>
            ) : (
              data.assessmentAttempts.map((att) => (
                <div
                  key={att.id}
                  className="flex items-center justify-between gap-3 px-5 py-3.5 text-xs"
                >
                  <div>
                    <p className="font-medium text-slate-900">
                      {att.assessment.title}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {att.assessment.category} · {formatDate(att.submittedAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900">
                      {att.percentage}%
                    </span>
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Uploaded Supporting Certificates"
            description="Supporting documents only — do not auto-grant verified proficiency."
          />
          <div className="divide-y divide-slate-100">
            {data.certificates.length === 0 ? (
              <p className="p-5 text-xs text-slate-500">
                No certificates uploaded.
              </p>
            ) : (
              data.certificates.map((cert) => (
                <div
                  key={cert.id}
                  className="flex items-start justify-between gap-3 px-5 py-3.5 text-xs"
                >
                  <div>
                    <p className="inline-flex items-center gap-1.5 font-medium text-slate-900">
                      <FileText className="h-3.5 w-3.5 text-slate-500" />
                      {cert.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {cert.issuer} · {formatDate(cert.issueDate)}
                    </p>
                    <p className="mt-0.5 text-[10px] text-amber-700">
                      {cert.verificationNote}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openProtectedFile(cert.filePath)}
                    className="rounded border border-slate-200 px-2.5 py-1 text-[11px] font-medium text-blue-600 hover:bg-blue-50"
                  >
                    View
                  </button>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
