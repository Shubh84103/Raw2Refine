import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { type AuthenticatedRequest, requireAuth } from "../lib/auth";
import { getInstitutionAnalytics } from "../engines/analyticsEngine";
import { addPortfolioActivityAndSync } from "../engines/portfolioEngine";
import { evaluateAndAwardBadges } from "../engines/badgeEngine";
import { createNotification, logAudit } from "../engines/auditAndNotify";

const router = Router();

router.use(requireAuth(["INSTITUTION"]));

router.get("/overview", async (req: AuthenticatedRequest, res) => {
  const inst = await prisma.institutionProfile.findUnique({
    where: { userId: req.session!.userId },
  });
  const analytics = await getInstitutionAnalytics(inst?.id);
  res.json({ analytics });
});

const updateConfigSchema = z.object({
  name: z.string().min(2).max(150).optional(),
  location: z.string().min(2).max(120).optional(),
  website: z.string().max(250).optional().nullable(),
  description: z.string().max(1200).optional().nullable(),
  placementMinCgpa: z.coerce.number().min(0).max(10).optional(),
  placementMinSkills: z.coerce.number().int().min(1).max(15).optional(),
  placementMinAvgProficiency: z.coerce.number().min(1).max(5).optional(),
});

router.patch("/overview", async (req: AuthenticatedRequest, res) => {
  const session = req.session!;
  const parsed = updateConfigSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid institution settings" });
    return;
  }

  const updated = await prisma.institutionProfile.update({
    where: { userId: session.userId },
    data: parsed.data,
  });

  await logAudit({
    actorId: session.userId,
    actorRole: session.role,
    action: "INSTITUTION_CONFIG_UPDATED",
    entityType: "InstitutionProfile",
    entityId: updated.id,
    details: parsed.data,
  });

  res.json({ institution: updated });
});

router.get("/departments", async (req: AuthenticatedRequest, res) => {
  const inst = await prisma.institutionProfile.findUnique({
    where: { userId: req.session!.userId },
    include: {
      departments: {
        include: { _count: { select: { students: true, faculty: true } } },
        orderBy: { name: "asc" },
      },
    },
  });
  res.json({ departments: inst?.departments ?? [] });
});

const createDeptSchema = z.object({
  name: z.string().min(2).max(120),
  code: z.string().min(2).max(15),
  headName: z.string().max(100).optional(),
});

router.post("/departments", async (req: AuthenticatedRequest, res) => {
  const session = req.session!;
  const inst = await prisma.institutionProfile.findUnique({
    where: { userId: session.userId },
  });
  if (!inst) {
    res.status(404).json({ error: "Institution not found" });
    return;
  }

  const parsed = createDeptSchema.safeParse(req.body);
  if (!parsed.success) {
    res
      .status(400)
      .json({ error: parsed.error.issues[0]?.message ?? "Invalid department" });
    return;
  }

  const department = await prisma.department.create({
    data: {
      institutionId: inst.id,
      name: parsed.data.name,
      code: parsed.data.code.toUpperCase(),
      headName: parsed.data.headName,
    },
  });

  await logAudit({
    actorId: session.userId,
    actorRole: session.role,
    action: "DEPARTMENT_CREATED",
    entityType: "Department",
    entityId: department.id,
  });

  res.status(201).json({ department });
});

const assignDeptSchema = z.object({
  memberType: z.enum(["STUDENT", "FACULTY"]),
  profileId: z.string().min(1),
  departmentId: z.string().min(1),
});

router.patch("/departments", async (req, res) => {
  const parsed = assignDeptSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid assignment payload" });
    return;
  }

  if (parsed.data.memberType === "STUDENT") {
    await prisma.studentProfile.update({
      where: { id: parsed.data.profileId },
      data: { departmentId: parsed.data.departmentId },
    });
  } else {
    await prisma.facultyProfile.update({
      where: { id: parsed.data.profileId },
      data: { departmentId: parsed.data.departmentId },
    });
  }
  res.json({ ok: true });
});

router.get("/projects", async (req: AuthenticatedRequest, res) => {
  const inst = await prisma.institutionProfile.findUnique({
    where: { userId: req.session!.userId },
  });
  if (!inst) {
    res.json({ research: [], consultancy: [] });
    return;
  }

  const [research, consultancy] = await Promise.all([
    prisma.researchProject.findMany({
      where: { faculty: { institutionId: inst.id } },
      include: { faculty: { include: { user: { select: { name: true } } } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.consultancyProject.findMany({
      where: { faculty: { institutionId: inst.id } },
      include: { faculty: { include: { user: { select: { name: true } } } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  res.json({ research, consultancy });
});

const approvalSchema = z.object({
  entityType: z.enum(["RESEARCH", "CONSULTANCY", "FDP", "ACADEMIC"]),
  id: z.string().min(1),
});

router.post("/approvals", async (req: AuthenticatedRequest, res) => {
  const session = req.session!;
  const parsed = approvalSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid approval payload" });
    return;
  }

  if (parsed.data.entityType === "RESEARCH") {
    const proj = await prisma.researchProject.update({
      where: { id: parsed.data.id },
      data: { status: "APPROVED", approvedByInstitution: true },
      include: { faculty: true },
    });
    await addPortfolioActivityAndSync({
      userId: proj.faculty.userId,
      activityType: "RESEARCH",
      title: `Approved Research: ${proj.title}`,
      organization: proj.sponsorName,
      description: proj.summary,
      verified: true,
      verifiedBy: session.name,
    });
    await evaluateAndAwardBadges(proj.faculty.userId);
    await createNotification({
      userId: proj.faculty.userId,
      title: `Research Approved: ${proj.title}`,
      message: `Your institution approved "${proj.title}" and synced it to your faculty portfolio.`,
      type: "INFO",
      link: "/faculty/research",
    });
  } else if (parsed.data.entityType === "CONSULTANCY") {
    const proj = await prisma.consultancyProject.update({
      where: { id: parsed.data.id },
      data: { status: "APPROVED", approvedByInstitution: true },
      include: { faculty: true },
    });
    await addPortfolioActivityAndSync({
      userId: proj.faculty.userId,
      activityType: "CONSULTANCY",
      title: `Approved Consultancy: ${proj.title}`,
      organization: proj.clientOrganization,
      description: proj.scope,
      verified: true,
      verifiedBy: session.name,
    });
    await evaluateAndAwardBadges(proj.faculty.userId);
    await createNotification({
      userId: proj.faculty.userId,
      title: `Consultancy Approved: ${proj.title}`,
      message: `Your consultancy engagement with ${proj.clientOrganization} was approved.`,
      type: "INFO",
      link: "/faculty/consultancy",
    });
  } else if (parsed.data.entityType === "FDP") {
    const fdpPart = await prisma.fDPParticipation.update({
      where: { id: parsed.data.id },
      data: { verifiedByInstitution: true, status: "COMPLETED" },
      include: { faculty: true },
    });
    await evaluateAndAwardBadges(fdpPart.faculty.userId);
  } else if (parsed.data.entityType === "ACADEMIC") {
    await prisma.academicRecord.update({
      where: { id: parsed.data.id },
      data: { verifiedByInstitution: true },
    });
  }

  await logAudit({
    actorId: session.userId,
    actorRole: session.role,
    action: "INSTITUTION_APPROVAL_GRANTED",
    entityType: parsed.data.entityType,
    entityId: parsed.data.id,
  });

  res.json({ ok: true });
});

export default router;
