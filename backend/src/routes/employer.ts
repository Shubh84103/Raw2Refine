import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { type AuthenticatedRequest, requireAuth } from "../lib/auth";
import {
  applicationStatusSchema,
  employerProfileSchema,
  jobCreateSchema,
} from "../lib/validation";
import { computeSkillComparison } from "../engines/radarEngine";
import { logAudit, createNotification, notifyUsers } from "../engines/auditAndNotify";

const router = Router();

router.use(requireAuth(["EMPLOYER"]));

router.get("/profile", async (req: AuthenticatedRequest, res) => {
  const profile = await prisma.employerProfile.findUnique({
    where: { userId: req.session!.userId },
    include: { user: { select: { name: true, email: true } } },
  });
  res.json({ profile });
});

router.put("/profile", async (req: AuthenticatedRequest, res) => {
  const session = req.session!;
  const parsed = employerProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    res
      .status(400)
      .json({ error: parsed.error.issues[0]?.message ?? "Invalid company profile" });
    return;
  }

  const updated = await prisma.employerProfile.update({
    where: { userId: session.userId },
    data: {
      companyName: parsed.data.companyName,
      industry: parsed.data.industry,
      description: parsed.data.description,
      website: parsed.data.website,
      location: parsed.data.location,
      contactEmail: parsed.data.contactEmail,
      contactPhone: parsed.data.contactPhone,
    },
  });

  await logAudit({
    actorId: session.userId,
    actorRole: session.role,
    action: "EMPLOYER_PROFILE_UPDATED",
    entityType: "EmployerProfile",
    entityId: updated.id,
  });

  res.json({ profile: updated });
});

router.get("/jobs", async (req: AuthenticatedRequest, res) => {
  const employer = await prisma.employerProfile.findUnique({
    where: { userId: req.session!.userId },
  });
  if (!employer) {
    res.json({ jobs: [] });
    return;
  }
  const jobs = await prisma.job.findMany({
    where: { employerId: employer.id },
    include: {
      requiredSkills: {
        include: { skill: { select: { id: true, name: true, category: true } } },
      },
      _count: { select: { applications: true } },
    },
    orderBy: { createdAt: "desc" },
  });
  res.json({ jobs });
});

router.post("/jobs", async (req: AuthenticatedRequest, res) => {
  const session = req.session!;
  const employer = await prisma.employerProfile.findUnique({
    where: { userId: session.userId },
  });
  if (!employer) {
    res.status(404).json({ error: "Employer profile not found" });
    return;
  }

  const parsed = jobCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res
      .status(400)
      .json({ error: parsed.error.issues[0]?.message ?? "Invalid job details" });
    return;
  }

  const job = await prisma.job.create({
    data: {
      employerId: employer.id,
      title: parsed.data.title,
      description: parsed.data.description,
      qualifications: parsed.data.qualifications,
      jobType: parsed.data.jobType,
      location: parsed.data.location,
      salaryRange: parsed.data.salaryRange,
      experienceReq: parsed.data.experienceReq,
      minCgpa: parsed.data.minCgpa,
      deadline: new Date(parsed.data.deadline),
      status: parsed.data.status,
      requiredSkills: {
        create: parsed.data.requiredSkills.map((rs) => ({
          skillId: rs.skillId,
          requiredLevel: rs.requiredLevel,
          weight: rs.weight,
        })),
      },
    },
    include: { requiredSkills: { include: { skill: true } } },
  });

  if (job.status === "OPEN") {
    const [institutionUsers, studentUsers] = await Promise.all([
      prisma.user.findMany({ where: { role: "INSTITUTION" }, select: { id: true } }),
      prisma.user.findMany({ where: { role: "STUDENT" }, select: { id: true }, take: 25 }),
    ]);
    const skillNames = job.requiredSkills.map((rs) => rs.skill.name).slice(0, 4).join(", ");

    await notifyUsers(
      institutionUsers.map((u) => u.id),
      {
        title: `New Industry Benchmark: ${job.title}`,
        message: `${employer.companyName} published ${job.title} requiring ${skillNames}. Check Industry Demand Analytics for skill gaps.`,
        type: "INFO",
        link: "/institution/demand",
      }
    );

    await notifyUsers(
      studentUsers.map((u) => u.id),
      {
        title: `New Opportunity: ${job.title} at ${employer.companyName}`,
        message: `Compare your verified skills against ${employer.companyName}'s ${job.title} benchmarks.`,
        type: "APPLICATION",
        link: `/student/compare?jobId=${job.id}`,
      }
    );
  }

  await logAudit({
    actorId: session.userId,
    actorRole: session.role,
    action: "JOB_CREATED",
    entityType: "Job",
    entityId: job.id,
    details: { title: job.title, requiredSkillsCount: job.requiredSkills.length },
  });

  res.status(201).json({ job });
});

router.put("/jobs/:id", async (req: AuthenticatedRequest, res) => {
  const session = req.session!;
  const employer = await prisma.employerProfile.findUnique({
    where: { userId: session.userId },
  });
  if (!employer) {
    res.status(404).json({ error: "Employer not found" });
    return;
  }

  const jobId = String(req.params.id);
  const existing = await prisma.job.findFirst({
    where: { id: jobId, employerId: employer.id },
  });
  if (!existing) {
    res.status(404).json({ error: "Job not found" });
    return;
  }

  const parsed = jobCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res
      .status(400)
      .json({ error: parsed.error.issues[0]?.message ?? "Invalid job payload" });
    return;
  }

  await prisma.jobRequiredSkill.deleteMany({ where: { jobId: existing.id } });

  const updated = await prisma.job.update({
    where: { id: existing.id },
    data: {
      title: parsed.data.title,
      description: parsed.data.description,
      qualifications: parsed.data.qualifications,
      jobType: parsed.data.jobType,
      location: parsed.data.location,
      salaryRange: parsed.data.salaryRange,
      experienceReq: parsed.data.experienceReq,
      minCgpa: parsed.data.minCgpa,
      deadline: new Date(parsed.data.deadline),
      status: parsed.data.status,
      requiredSkills: {
        create: parsed.data.requiredSkills.map((rs) => ({
          skillId: rs.skillId,
          requiredLevel: rs.requiredLevel,
          weight: rs.weight,
        })),
      },
    },
    include: { requiredSkills: { include: { skill: true } } },
  });

  await logAudit({
    actorId: session.userId,
    actorRole: session.role,
    action: "JOB_UPDATED",
    entityType: "Job",
    entityId: updated.id,
  });

  res.json({ job: updated });
});

router.delete("/jobs/:id", async (req: AuthenticatedRequest, res) => {
  const session = req.session!;
  const employer = await prisma.employerProfile.findUnique({
    where: { userId: session.userId },
  });
  if (!employer) {
    res.status(404).json({ error: "Employer not found" });
    return;
  }

  const jobId = String(req.params.id);
  const deleted = await prisma.job.deleteMany({
    where: { id: jobId, employerId: employer.id },
  });
  if (deleted.count === 0) {
    res.status(404).json({ error: "Job not found" });
    return;
  }

  await logAudit({
    actorId: session.userId,
    actorRole: session.role,
    action: "JOB_DELETED",
    entityType: "Job",
    entityId: jobId,
  });

  res.json({ ok: true });
});

router.get("/candidates", async (req: AuthenticatedRequest, res) => {
  const jobId = String(req.query.jobId ?? "");
  const department = String(req.query.department ?? "");
  const skillId = String(req.query.skillId ?? "");
  const minCgpa = Number(req.query.minCgpa ?? "0");
  const minMatch = Number(req.query.minMatch ?? "0");

  const employer = await prisma.employerProfile.findUnique({
    where: { userId: req.session!.userId },
    include: {
      jobs: {
        include: {
          employer: { select: { companyName: true } },
          requiredSkills: {
            include: { skill: { select: { id: true, name: true, category: true } } },
          },
        },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!employer) {
    res.json({ candidates: [], jobs: [] });
    return;
  }

  const benchmarkJob =
    employer.jobs.find((j) => j.id === jobId) ?? employer.jobs[0] ?? null;

  const students = await prisma.studentProfile.findMany({
    where: { portfolioPublic: true },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          avatarUrl: true,
          verifiedSkills: {
            where: { verificationStatus: "VERIFIED" },
            include: { skill: true },
          },
          userBadges: { include: { badge: true } },
          assessmentAttempts: {
            where: { status: { in: ["COMPLETED", "FLAGGED"] } },
            select: {
              id: true,
              percentage: true,
              assessment: { select: { title: true } },
            },
          },
        },
      },
      institution: { select: { name: true } },
      department: { select: { id: true, name: true, code: true } },
      academicRecord: true,
      applications: {
        where: benchmarkJob ? { jobId: benchmarkJob.id } : undefined,
      },
    },
  });

  const candidates = students
    .map((st) => {
      const cgpa = st.academicRecord?.currentCgpa ?? 0;
      const comparison = benchmarkJob
        ? computeSkillComparison(benchmarkJob, st.user.verifiedSkills)
        : null;

      return {
        studentId: st.id,
        userId: st.userId,
        name: st.user.name,
        institution: st.institution.name,
        department: st.department.name,
        yearOfStudy: st.yearOfStudy,
        cgpa: st.showAcademicMarks ? cgpa : null,
        rawCgpaForFilter: cgpa,
        verifiedSkills: st.user.verifiedSkills,
        badges: st.user.userBadges,
        completedAssessments: st.user.assessmentAttempts.length,
        matchPercentage: comparison?.overallMatchPercentage ?? 0,
        comparison,
        application: st.applications[0] ?? null,
      };
    })
    .filter((c) => {
      if (department && department !== "ALL" && c.department !== department) return false;
      if (minCgpa > 0 && c.rawCgpaForFilter < minCgpa) return false;
      if (minMatch > 0 && c.matchPercentage < minMatch) return false;
      if (
        skillId &&
        skillId !== "ALL" &&
        !c.verifiedSkills.some(
          (vs) => vs.skillId === skillId && vs.proficiencyLevel >= 1
        )
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => b.matchPercentage - a.matchPercentage);

  res.json({
    jobs: employer.jobs,
    selectedJobId: benchmarkJob?.id ?? null,
    candidates,
  });
});

router.get("/applications", async (req: AuthenticatedRequest, res) => {
  const employer = await prisma.employerProfile.findUnique({
    where: { userId: req.session!.userId },
  });
  if (!employer) {
    res.json({ applications: [] });
    return;
  }

  const applications = await prisma.application.findMany({
    where: { job: { employerId: employer.id } },
    include: {
      job: {
        include: {
          employer: { select: { companyName: true } },
          requiredSkills: { include: { skill: true } },
        },
      },
      student: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              verifiedSkills: {
                where: { verificationStatus: "VERIFIED" },
                include: { skill: true },
              },
              userBadges: { include: { badge: true } },
              assessmentAttempts: {
                where: { status: { in: ["COMPLETED", "FLAGGED"] } },
                include: { assessment: { select: { title: true } } },
              },
            },
          },
          institution: { select: { name: true } },
          department: { select: { name: true } },
          academicRecord: true,
        },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  const enriched = applications.map((app) => {
    const liveComparison = computeSkillComparison(
      app.job,
      app.student.user.verifiedSkills
    );
    return {
      ...app,
      liveMatchPercentage: liveComparison.overallMatchPercentage,
    };
  });

  res.json({ applications: enriched });
});

router.patch("/applications", async (req: AuthenticatedRequest, res) => {
  const session = req.session!;
  const employer = await prisma.employerProfile.findUnique({
    where: { userId: session.userId },
  });
  if (!employer) {
    res.status(404).json({ error: "Employer not found" });
    return;
  }

  const parsed = applicationStatusSchema
    .extend({ applicationId: z.string().min(1) })
    .safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid application status update" });
    return;
  }

  const app = await prisma.application.findFirst({
    where: { id: parsed.data.applicationId, job: { employerId: employer.id } },
    include: { job: true, student: { select: { userId: true } } },
  });
  if (!app) {
    res.status(404).json({ error: "Application not found" });
    return;
  }

  const updated = await prisma.application.update({
    where: { id: app.id },
    data: {
      status: parsed.data.status,
      employerNotes:
        parsed.data.employerNotes !== undefined
          ? parsed.data.employerNotes
          : app.employerNotes,
    },
  });

  await createNotification({
    userId: app.student.userId,
    title: `Application Update: ${app.job.title}`,
    message: `${employer.companyName} updated your application status to ${parsed.data.status.replace("_", " ")}.`,
    type: "APPLICATION",
    link: "/student/applications",
  });

  await logAudit({
    actorId: session.userId,
    actorRole: session.role,
    action: "APPLICATION_STATUS_UPDATED",
    entityType: "Application",
    entityId: updated.id,
    details: { status: parsed.data.status },
  });

  res.json({ application: updated });
});

const shortlistSchema = z.object({
  jobId: z.string().min(1),
  studentId: z.string().min(1),
  status: z
    .enum(["UNDER_REVIEW", "SHORTLISTED", "INTERVIEW", "SELECTED"])
    .default("SHORTLISTED"),
});

router.post("/applications", async (req: AuthenticatedRequest, res) => {
  const session = req.session!;
  const employer = await prisma.employerProfile.findUnique({
    where: { userId: session.userId },
  });
  if (!employer) {
    res.status(404).json({ error: "Employer not found" });
    return;
  }

  const parsed = shortlistSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid shortlist payload" });
    return;
  }

  const job = await prisma.job.findFirst({
    where: { id: parsed.data.jobId, employerId: employer.id },
    include: {
      employer: { select: { companyName: true } },
      requiredSkills: { include: { skill: true } },
    },
  });
  if (!job) {
    res.status(404).json({ error: "Job not found" });
    return;
  }

  const student = await prisma.studentProfile.findUnique({
    where: { id: parsed.data.studentId },
    include: {
      user: {
        include: {
          verifiedSkills: { where: { verificationStatus: "VERIFIED" } },
        },
      },
    },
  });
  if (!student) {
    res.status(404).json({ error: "Student not found" });
    return;
  }

  const comparison = computeSkillComparison(job, student.user.verifiedSkills);
  const application = await prisma.application.upsert({
    where: { jobId_studentId: { jobId: job.id, studentId: student.id } },
    update: {
      status: parsed.data.status,
      matchScoreSnapshot: comparison.overallMatchPercentage,
    },
    create: {
      jobId: job.id,
      studentId: student.id,
      status: parsed.data.status,
      matchScoreSnapshot: comparison.overallMatchPercentage,
      coverNote: "Shortlisted via Employer Candidate Discovery.",
    },
  });

  await createNotification({
    userId: student.userId,
    title: `Shortlisted by ${employer.companyName}!`,
    message: `You were marked ${parsed.data.status} for ${job.title} (${comparison.overallMatchPercentage}% skill match).`,
    type: "APPLICATION",
    link: "/student/applications",
  });

  res.json({ application });
});

router.get("/analytics", async (req: AuthenticatedRequest, res) => {
  const employer = await prisma.employerProfile.findUnique({
    where: { userId: req.session!.userId },
    include: {
      jobs: {
        include: {
          employer: { select: { companyName: true } },
          requiredSkills: { include: { skill: true } },
          applications: {
            include: {
              student: {
                include: {
                  user: {
                    include: {
                      verifiedSkills: {
                        where: { verificationStatus: "VERIFIED" },
                        include: { skill: true },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!employer) {
    res.status(404).json({ error: "Employer not found" });
    return;
  }

  const allStudents = await prisma.studentProfile.findMany({
    where: { portfolioPublic: true },
    include: {
      user: {
        include: { verifiedSkills: { where: { verificationStatus: "VERIFIED" } } },
      },
    },
  });

  const skillDemand = new Map<
    string,
    { skillName: string; jobCount: number; avgRequired: number; reqSum: number }
  >();
  const applicantSkillSums = new Map<
    string,
    { skillName: string; totalProficiency: number; count: number }
  >();

  let totalApplications = 0;
  let shortlistedCount = 0;
  let selectedCount = 0;

  const jobAvailability = employer.jobs.map((job) => {
    for (const rs of job.requiredSkills) {
      const entry = skillDemand.get(rs.skillId) ?? {
        skillName: rs.skill.name,
        jobCount: 0,
        avgRequired: 0,
        reqSum: 0,
      };
      entry.jobCount += 1;
      entry.reqSum += rs.requiredLevel;
      skillDemand.set(rs.skillId, entry);
    }

    for (const app of job.applications) {
      totalApplications += 1;
      if (["SHORTLISTED", "INTERVIEW", "SELECTED"].includes(app.status)) {
        shortlistedCount += 1;
      }
      if (app.status === "SELECTED") selectedCount += 1;

      for (const vs of app.student.user.verifiedSkills) {
        const sEntry = applicantSkillSums.get(vs.skillId) ?? {
          skillName: vs.skill.name,
          totalProficiency: 0,
          count: 0,
        };
        sEntry.totalProficiency += vs.proficiencyLevel;
        sEntry.count += 1;
        applicantSkillSums.set(vs.skillId, sEntry);
      }
    }

    const readyCandidates = allStudents.filter((st) => {
      const comp = computeSkillComparison(job, st.user.verifiedSkills);
      return comp.overallMatchPercentage >= 65;
    }).length;

    return {
      jobId: job.id,
      title: job.title,
      status: job.status,
      applications: job.applications.length,
      shortlisted: job.applications.filter((a) =>
        ["SHORTLISTED", "INTERVIEW", "SELECTED"].includes(a.status)
      ).length,
      readyCandidates,
    };
  });

  const requiredSkillsDemand = Array.from(skillDemand.values()).map((s) => ({
    skillName: s.skillName,
    jobCount: s.jobCount,
    avgRequired: Number((s.reqSum / s.jobCount).toFixed(1)),
  }));

  const applicantSkillDistribution = Array.from(applicantSkillSums.values()).map(
    (s) => ({
      skillName: s.skillName,
      avgProficiency: Number((s.totalProficiency / s.count).toFixed(1)),
      applicantCount: s.count,
    })
  );

  res.json({
    employer,
    summary: {
      totalJobs: employer.jobs.length,
      openJobs: employer.jobs.filter((j) => j.status === "OPEN").length,
      totalApplications,
      shortlistedCount,
      selectedCount,
    },
    requiredSkillsDemand,
    applicantSkillDistribution,
    jobAvailability,
  });
});

export default router;
