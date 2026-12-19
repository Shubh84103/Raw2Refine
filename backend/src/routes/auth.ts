import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import {
  clearSessionCookie,
  getDashboardPathForRole,
  hashPassword,
  resolveSession,
  setSessionCookie,
  verifyPassword,
} from "../lib/auth";
import { loginSchema, registerSchema } from "../lib/validation";
import { ensurePortfolio } from "../engines/portfolioEngine";
import { createNotification, logAudit } from "../engines/auditAndNotify";

const router = Router();

router.post("/login", async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid email or password format" });
      return;
    }

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email.toLowerCase().trim() },
    });

    if (!user) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      res.status(401).json({ error: "Invalid email or password" });
      return;
    }

    const token = await setSessionCookie(res, {
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    await logAudit({
      actorId: user.id,
      actorRole: user.role,
      action: "USER_LOGIN",
      entityType: "User",
      entityId: user.id,
    });

    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        avatarUrl: user.avatarUrl,
      },
      token,
      redirectTo: getDashboardPathForRole(user.role),
    });
  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ error: "Unable to process login" });
  }
});

router.get("/demo", async (_req, res) => {
  try {
    const demoUsers = await prisma.user.findMany({
      where: { isDemo: true },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        avatarUrl: true,
        studentProfile: {
          select: {
            institution: { select: { name: true } },
            department: { select: { name: true } },
          },
        },
        employerProfile: { select: { companyName: true, industry: true } },
        facultyProfile: {
          select: {
            designation: true,
            institution: { select: { name: true } },
          },
        },
        institutionProfile: { select: { name: true, location: true } },
      },
      orderBy: [{ role: "asc" }, { name: "asc" }],
    });

    res.json({ accounts: demoUsers });
  } catch (err) {
    console.error("Demo list error:", err);
    res.status(500).json({ error: "Failed to load demo accounts" });
  }
});

const demoSwitchSchema = z.object({
  userId: z.string().optional(),
  role: z.enum(["STUDENT", "EMPLOYER", "FACULTY", "INSTITUTION"]).optional(),
});

router.post("/demo", async (req, res) => {
  try {
    const parsed = demoSwitchSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid demo switch payload" });
      return;
    }

    const user = parsed.data.userId
      ? await prisma.user.findFirst({
          where: { id: parsed.data.userId, isDemo: true },
        })
      : parsed.data.role
        ? await prisma.user.findFirst({
            where: { role: parsed.data.role, isDemo: true },
            orderBy: { createdAt: "asc" },
          })
        : null;

    if (!user) {
      res.status(404).json({ error: "Demo account not found" });
      return;
    }

    const token = await setSessionCookie(res, {
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    await logAudit({
      actorId: user.id,
      actorRole: user.role,
      action: "DEMO_LOGIN_SWITCH",
      entityType: "User",
      entityId: user.id,
    });

    res.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        avatarUrl: user.avatarUrl,
      },
      token,
      redirectTo: getDashboardPathForRole(user.role),
    });
  } catch (err) {
    console.error("Demo switch error:", err);
    res.status(500).json({ error: "Unable to switch demo account" });
  }
});

router.post("/register", async (req, res) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? "Invalid registration data",
      });
      return;
    }

    const email = parsed.data.email.toLowerCase().trim();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      res
        .status(409)
        .json({ error: "An account with this email already exists" });
      return;
    }

    const passwordHash = await hashPassword(parsed.data.password);
    const defaultInstitution = parsed.data.institutionId
      ? await prisma.institutionProfile.findUnique({
          where: { id: parsed.data.institutionId },
          include: { departments: true },
        })
      : await prisma.institutionProfile.findFirst({
          include: { departments: true },
        });

    const user = await prisma.user.create({
      data: {
        name: parsed.data.name.trim(),
        email,
        passwordHash,
        role: parsed.data.role,
        isDemo: false,
      },
    });

    if (user.role === "STUDENT") {
      if (!defaultInstitution || defaultInstitution.departments.length === 0) {
        res
          .status(400)
          .json({ error: "No institution/department available for registration" });
        return;
      }
      const deptId =
        parsed.data.departmentId ?? defaultInstitution.departments[0].id;
      const sp = await prisma.studentProfile.create({
        data: {
          userId: user.id,
          institutionId: defaultInstitution.id,
          departmentId: deptId,
          yearOfStudy: 3,
          careerInterests: ["Software Engineering"],
        },
      });
      await prisma.academicRecord.create({
        data: {
          studentId: sp.id,
          tenthPercentage: 85,
          twelfthPercentage: 84,
          currentCgpa: 8.0,
          semester: 5,
        },
      });
      await ensurePortfolio(user.id);
    } else if (user.role === "EMPLOYER") {
      await prisma.employerProfile.create({
        data: {
          userId: user.id,
          companyName: parsed.data.organizationName || `${user.name} Corp`,
          industry: "Technology",
          description: "Employer organization registered on the portal.",
          location: "Bengaluru, India",
          contactEmail: user.email,
        },
      });
    } else if (user.role === "FACULTY") {
      if (!defaultInstitution || defaultInstitution.departments.length === 0) {
        res
          .status(400)
          .json({ error: "No institution available for faculty registration" });
        return;
      }
      const deptId =
        parsed.data.departmentId ?? defaultInstitution.departments[0].id;
      await prisma.facultyProfile.create({
        data: {
          userId: user.id,
          institutionId: defaultInstitution.id,
          departmentId: deptId,
          designation: "Assistant Professor",
          qualifications: "M.Tech / Ph.D.",
          teachingSubjects: ["Software Engineering"],
          areasOfExpertise: ["Applied Computing"],
        },
      });
      await ensurePortfolio(user.id);
    } else if (user.role === "INSTITUTION") {
      const code = `INST-${Date.now().toString().slice(-5)}`;
      const inst = await prisma.institutionProfile.create({
        data: {
          userId: user.id,
          name: parsed.data.organizationName || `${user.name} Institute`,
          code,
          location: "India",
          description: "Registered academic institution.",
        },
      });
      await prisma.department.create({
        data: {
          institutionId: inst.id,
          name: "Computer Science & Engineering",
          code: "CSE",
          headName: user.name,
        },
      });
    }

    await createNotification({
      userId: user.id,
      title: "Welcome to NexusBridge Portal",
      message:
        "Your account is ready. Explore verified assessments, opportunities, and collaboration tools.",
      type: "SYSTEM",
    });

    await logAudit({
      actorId: user.id,
      actorRole: user.role,
      action: "USER_REGISTERED",
      entityType: "User",
      entityId: user.id,
    });

    const token = await setSessionCookie(res, {
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    res.status(201).json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
      token,
      redirectTo: getDashboardPathForRole(user.role),
    });
  } catch (err) {
    console.error("Registration error:", err);
    res.status(500).json({ error: "Unable to create account" });
  }
});

router.post("/logout", (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

router.get("/me", async (req, res) => {
  const session = await resolveSession(req);
  if (!session) {
    res.status(401).json({ user: null });
    return;
  }

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      avatarUrl: true,
      isDemo: true,
      studentProfile: {
        include: {
          institution: { select: { id: true, name: true } },
          department: { select: { id: true, name: true } },
          academicRecord: true,
        },
      },
      employerProfile: true,
      facultyProfile: {
        include: {
          institution: { select: { id: true, name: true } },
          department: { select: { id: true, name: true } },
        },
      },
      institutionProfile: {
        include: { departments: true },
      },
    },
  });

  if (!user) {
    res.status(401).json({ user: null });
    return;
  }

  res.json({ user });
});

export default router;
