import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { type AuthenticatedRequest, requireAuth } from "../lib/auth";
import { eventCreateSchema, facultyProfileSchema } from "../lib/validation";
import { addPortfolioActivityAndSync } from "../engines/portfolioEngine";
import { evaluateAndAwardBadges } from "../engines/badgeEngine";
import {
  createNotification,
  logAudit,
  notifyUsers,
} from "../engines/auditAndNotify";

const router = Router();

router.get("/profile", requireAuth(["FACULTY"]), async (req: AuthenticatedRequest, res) => {
  const faculty = await prisma.facultyProfile.findUnique({
    where: { userId: req.session!.userId },
    include: {
      user: { select: { id: true, name: true, email: true, avatarUrl: true } },
      institution: { select: { id: true, name: true, location: true } },
      department: { select: { id: true, name: true, code: true } },
    },
  });
  res.json({ faculty });
});

router.put("/profile", requireAuth(["FACULTY"]), async (req: AuthenticatedRequest, res) => {
  const session = req.session!;
  const parsed = facultyProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? "Invalid faculty profile",
    });
    return;
  }

  if (parsed.data.name) {
    await prisma.user.update({
      where: { id: session.userId },
      data: { name: parsed.data.name },
    });
  }

  const updated = await prisma.facultyProfile.update({
    where: { userId: session.userId },
    data: {
      designation: parsed.data.designation,
      qualifications: parsed.data.qualifications,
      teachingSubjects: parsed.data.teachingSubjects,
      areasOfExpertise: parsed.data.areasOfExpertise,
      yearsExperience: parsed.data.yearsExperience,
      bio: parsed.data.bio,
    },
  });

  await logAudit({
    actorId: session.userId,
    actorRole: session.role,
    action: "FACULTY_PROFILE_UPDATED",
    entityType: "FacultyProfile",
    entityId: updated.id,
  });

  res.json({ faculty: updated });
});

router.get("/fdps", requireAuth(["FACULTY"]), async (req: AuthenticatedRequest, res) => {
  const faculty = await prisma.facultyProfile.findUnique({
    where: { userId: req.session!.userId },
  });
  if (!faculty) {
    res.json({ fdps: [] });
    return;
  }

  const fdps = await prisma.fDP.findMany({
    include: {
      targetSkill: { select: { id: true, name: true } },
      participations: { where: { facultyId: faculty.id } },
    },
    orderBy: { startDate: "asc" },
  });
  res.json({ fdps });
});

const fdpActionSchema = z.object({
  fdpId: z.string().min(1),
  action: z.enum(["REGISTER", "COMPLETE"]),
  notes: z.string().max(500).optional(),
});

router.post("/fdps", requireAuth(["FACULTY"]), async (req: AuthenticatedRequest, res) => {
  const session = req.session!;
  const faculty = await prisma.facultyProfile.findUnique({
    where: { userId: session.userId },
  });
  if (!faculty) {
    res.status(404).json({ error: "Faculty profile not found" });
    return;
  }

  const parsed = fdpActionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid FDP action" });
    return;
  }

  const fdp = await prisma.fDP.findUnique({ where: { id: parsed.data.fdpId } });
  if (!fdp) {
    res.status(404).json({ error: "FDP not found" });
    return;
  }

  const isComplete = parsed.data.action === "COMPLETE";
  const participation = await prisma.fDPParticipation.upsert({
    where: { fdpId_facultyId: { fdpId: fdp.id, facultyId: faculty.id } },
    update: {
      status: isComplete ? "COMPLETED" : "REGISTERED",
      completionDate: isComplete ? new Date() : null,
      notes: parsed.data.notes,
    },
    create: {
      fdpId: fdp.id,
      facultyId: faculty.id,
      status: isComplete ? "COMPLETED" : "REGISTERED",
      completionDate: isComplete ? new Date() : null,
      notes: parsed.data.notes,
    },
  });

  if (isComplete) {
    await addPortfolioActivityAndSync({
      userId: session.userId,
      activityType: "FDP",
      title: `Completed FDP: ${fdp.title}`,
      organization: fdp.organizer,
      description: `${fdp.durationHours}h ${fdp.domain} program (${fdp.mode}).`,
      verified: true,
      verifiedBy: "Faculty Development Tracker",
    });
    await evaluateAndAwardBadges(session.userId);
  }

  await logAudit({
    actorId: session.userId,
    actorRole: session.role,
    action: isComplete ? "FDP_COMPLETED" : "FDP_REGISTERED",
    entityType: "FDPParticipation",
    entityId: participation.id,
  });

  res.json({ participation });
});

router.get("/research", requireAuth(["FACULTY"]), async (req: AuthenticatedRequest, res) => {
  const faculty = await prisma.facultyProfile.findUnique({
    where: { userId: req.session!.userId },
  });
  if (!faculty) {
    res.json({ researchProjects: [], consultancyProjects: [] });
    return;
  }

  const [researchProjects, consultancyProjects] = await Promise.all([
    prisma.researchProject.findMany({
      where: { facultyId: faculty.id },
      orderBy: { createdAt: "desc" },
    }),
    prisma.consultancyProject.findMany({
      where: { facultyId: faculty.id },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  res.json({ researchProjects, consultancyProjects });
});

const createProjectSchema = z.object({
  kind: z.enum(["RESEARCH", "CONSULTANCY"]),
  title: z.string().min(4).max(150),
  partnerName: z.string().min(2).max(120),
  sponsorType: z
    .enum(["ACADEMIC", "INDUSTRY_SPONSORED", "GOVERNMENT"])
    .default("INDUSTRY_SPONSORED"),
  domain: z.string().min(2).max(100),
  summaryOrScope: z.string().min(10).max(1500),
  evidenceNote: z.string().max(600).optional(),
});

router.post("/research", requireAuth(["FACULTY"]), async (req: AuthenticatedRequest, res) => {
  const session = req.session!;
  const faculty = await prisma.facultyProfile.findUnique({
    where: { userId: session.userId },
  });
  if (!faculty) {
    res.status(404).json({ error: "Faculty not found" });
    return;
  }

  const parsed = createProjectSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? "Invalid project details",
    });
    return;
  }

  if (parsed.data.kind === "RESEARCH") {
    const project = await prisma.researchProject.create({
      data: {
        facultyId: faculty.id,
        title: parsed.data.title,
        sponsorType: parsed.data.sponsorType,
        sponsorName: parsed.data.partnerName,
        domain: parsed.data.domain,
        summary: parsed.data.summaryOrScope,
        evidenceNote: parsed.data.evidenceNote,
        status: "ACTIVE",
      },
    });
    await logAudit({
      actorId: session.userId,
      actorRole: session.role,
      action: "RESEARCH_PROJECT_CREATED",
      entityType: "ResearchProject",
      entityId: project.id,
    });
    res.status(201).json({ project });
    return;
  }

  const project = await prisma.consultancyProject.create({
    data: {
      facultyId: faculty.id,
      title: parsed.data.title,
      clientOrganization: parsed.data.partnerName,
      domain: parsed.data.domain,
      scope: parsed.data.summaryOrScope,
      deliverableNote: parsed.data.evidenceNote,
      status: "ACTIVE",
    },
  });
  await logAudit({
    actorId: session.userId,
    actorRole: session.role,
    action: "CONSULTANCY_PROJECT_CREATED",
    entityType: "ConsultancyProject",
    entityId: project.id,
  });

  res.status(201).json({ project });
});

const patchProjectSchema = z.object({
  kind: z.enum(["RESEARCH", "CONSULTANCY"]),
  id: z.string().min(1),
  status: z.enum([
    "PROPOSED",
    "ACTIVE",
    "SUBMITTED_FOR_APPROVAL",
    "APPROVED",
    "COMPLETED",
  ]),
  evidenceNote: z.string().max(600).optional(),
});

router.patch("/research", requireAuth(["FACULTY"]), async (req: AuthenticatedRequest, res) => {
  const session = req.session!;
  const faculty = await prisma.facultyProfile.findUnique({
    where: { userId: session.userId },
  });
  if (!faculty) {
    res.status(404).json({ error: "Faculty not found" });
    return;
  }

  const parsed = patchProjectSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid project status update" });
    return;
  }

  const allowedStatus =
    parsed.data.status === "APPROVED"
      ? "SUBMITTED_FOR_APPROVAL"
      : parsed.data.status;

  if (parsed.data.kind === "RESEARCH") {
    const project = await prisma.researchProject.updateMany({
      where: { id: parsed.data.id, facultyId: faculty.id },
      data: {
        status: allowedStatus,
        ...(parsed.data.evidenceNote
          ? { evidenceNote: parsed.data.evidenceNote }
          : {}),
      },
    });
    if (allowedStatus === "COMPLETED") {
      await evaluateAndAwardBadges(session.userId);
    }
    res.json({ updated: project.count });
    return;
  }

  const project = await prisma.consultancyProject.updateMany({
    where: { id: parsed.data.id, facultyId: faculty.id },
    data: {
      status: allowedStatus,
      ...(parsed.data.evidenceNote
        ? { deliverableNote: parsed.data.evidenceNote }
        : {}),
    },
  });
  if (allowedStatus === "COMPLETED") {
    await addPortfolioActivityAndSync({
      userId: session.userId,
      activityType: "CONSULTANCY",
      title: `Completed Industry Consultancy (${parsed.data.id})`,
      verified: true,
    });
    await evaluateAndAwardBadges(session.userId);
  }

  res.json({ updated: project.count });
});

router.get("/workshops", requireAuth(["FACULTY", "INSTITUTION"]), async (_req, res) => {
  const events = await prisma.event.findMany({
    include: {
      targetSkill: { select: { id: true, name: true } },
      organizer: { select: { id: true, name: true, role: true } },
      registrations: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              role: true,
              studentProfile: {
                select: { department: { select: { name: true } } },
              },
            },
          },
        },
        orderBy: { createdAt: "desc" },
      },
    },
    orderBy: { scheduledAt: "desc" },
  });
  res.json({ events });
});

router.post("/workshops", requireAuth(["FACULTY", "INSTITUTION"]), async (req: AuthenticatedRequest, res) => {
  const session = req.session!;
  const parsed = eventCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? "Invalid workshop payload",
    });
    return;
  }

  let institutionId: string | null = null;
  if (session.role === "INSTITUTION") {
    const inst = await prisma.institutionProfile.findUnique({
      where: { userId: session.userId },
    });
    institutionId = inst?.id ?? null;
  } else {
    const fac = await prisma.facultyProfile.findUnique({
      where: { userId: session.userId },
    });
    institutionId = fac?.institutionId ?? null;
  }

  const event = await prisma.event.create({
    data: {
      title: parsed.data.title,
      type: parsed.data.type,
      description: parsed.data.description,
      category: parsed.data.category,
      targetSkillId: parsed.data.targetSkillId || null,
      organizerId: session.userId,
      institutionId,
      hostName: parsed.data.hostName,
      scheduledAt: new Date(parsed.data.scheduledAt),
      durationHours: parsed.data.durationHours,
      venueOrLink: parsed.data.venueOrLink,
      capacity: parsed.data.capacity,
      status: "UPCOMING",
    },
    include: { targetSkill: true },
  });

  const students = await prisma.user.findMany({
    where: { role: "STUDENT" },
    select: { id: true },
    take: 30,
  });

  await notifyUsers(
    students.map((s) => s.id),
    {
      title: `New ${event.type.replace("_", " ")}: ${event.title}`,
      message: `${event.hostName} scheduled "${event.title}"${event.targetSkill ? ` targeting ${event.targetSkill.name}` : ""}. Register now!`,
      type: "WORKSHOP",
      link: "/student/recommendations",
    }
  );

  await logAudit({
    actorId: session.userId,
    actorRole: session.role,
    action: "EVENT_CREATED",
    entityType: "Event",
    entityId: event.id,
    details: { title: event.title, type: event.type },
  });

  res.status(201).json({ event });
});

const verifyAttendanceSchema = z.object({
  registrationId: z.string().min(1),
  status: z.enum(["REGISTERED", "ATTENDED", "COMPLETED", "CANCELLED"]),
});

router.patch("/workshops", requireAuth(["FACULTY", "INSTITUTION"]), async (req: AuthenticatedRequest, res) => {
  const session = req.session!;
  const parsed = verifyAttendanceSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid attendance verification payload" });
    return;
  }

  const registration = await prisma.eventRegistration.findUnique({
    where: { id: parsed.data.registrationId },
    include: {
      event: { include: { targetSkill: true } },
      user: { select: { id: true, name: true, role: true } },
    },
  });
  if (!registration) {
    res.status(404).json({ error: "Registration not found" });
    return;
  }

  const isVerified = ["ATTENDED", "COMPLETED"].includes(parsed.data.status);
  const updated = await prisma.eventRegistration.update({
    where: { id: registration.id },
    data: {
      status: parsed.data.status,
      verifiedById: isVerified ? session.userId : null,
      verifiedAt: isVerified ? new Date() : null,
    },
  });

  if (isVerified) {
    await addPortfolioActivityAndSync({
      userId: registration.userId,
      activityType:
        registration.event.type === "INDUSTRIAL_TRAINING"
          ? "TRAINING"
          : registration.event.type === "WORKSHOP"
            ? "WORKSHOP"
            : "EVENT",
      title: `${registration.event.title}`,
      organization: registration.event.hostName,
      description: `Verified completion (${registration.event.durationHours}h).${registration.event.targetSkill ? ` Target skill: ${registration.event.targetSkill.name}.` : ""}`,
      verified: true,
      verifiedBy: `${session.name} (${session.role})`,
    });

    const awardedBadges = await evaluateAndAwardBadges(registration.userId);

    await createNotification({
      userId: registration.userId,
      title: `Attendance Verified: ${registration.event.title}`,
      message: `Your participation was verified by ${session.name}. Your portfolio has been updated${awardedBadges.length > 0 ? " and you earned a new badge!" : "."}`,
      type: "WORKSHOP",
      link:
        registration.user.role === "FACULTY"
          ? "/faculty/portfolio"
          : "/student/portfolio",
    });

    await logAudit({
      actorId: session.userId,
      actorRole: session.role,
      action: "EVENT_ATTENDANCE_VERIFIED",
      entityType: "EventRegistration",
      entityId: registration.id,
      details: {
        attendeeId: registration.userId,
        status: parsed.data.status,
        awardedBadges: awardedBadges.length,
      },
    });
  }

  res.json({ registration: updated });
});

router.get("/portfolio", requireAuth(["FACULTY"]), async (req: AuthenticatedRequest, res) => {
  const session = req.session!;
  const [
    faculty,
    verifiedSkills,
    attempts,
    badges,
    allBadges,
    portfolio,
    notifications,
    eventsOrganized,
  ] = await Promise.all([
    prisma.facultyProfile.findUnique({
      where: { userId: session.userId },
      include: {
        user: { select: { id: true, name: true, email: true, avatarUrl: true } },
        institution: { select: { name: true, location: true } },
        department: { select: { name: true, code: true } },
        fdpParticipations: {
          include: { fdp: true },
          orderBy: { createdAt: "desc" },
        },
        researchProjects: { orderBy: { createdAt: "desc" } },
        consultancyProjects: { orderBy: { createdAt: "desc" } },
      },
    }),
    prisma.verifiedSkill.findMany({
      where: { userId: session.userId },
      include: { skill: true },
      orderBy: { proficiencyLevel: "desc" },
    }),
    prisma.assessmentAttempt.findMany({
      where: { userId: session.userId },
      include: { assessment: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.userBadge.findMany({
      where: { userId: session.userId },
      include: { badge: true },
      orderBy: { issuedAt: "desc" },
    }),
    prisma.badge.findMany({
      where: { roleTarget: { in: ["FACULTY", "ALL"] } },
    }),
    prisma.portfolio.findUnique({
      where: { userId: session.userId },
      include: { activities: { orderBy: { date: "desc" } } },
    }),
    prisma.notification.findMany({
      where: { userId: session.userId },
      orderBy: { createdAt: "desc" },
      take: 15,
    }),
    prisma.event.findMany({
      where: { organizerId: session.userId },
      include: { _count: { select: { registrations: true } } },
      orderBy: { scheduledAt: "desc" },
    }),
  ]);

  res.json({
    faculty,
    verifiedSkills,
    attempts,
    badges,
    allBadges,
    portfolio,
    notifications,
    eventsOrganized,
  });
});

export default router;
