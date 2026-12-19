import { Router } from "express";
import vm from "node:vm";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { type AuthenticatedRequest, requireAuth } from "../lib/auth";
import {
  applicationCreateSchema,
  assessmentSubmitSchema,
  proctoringEventSchema,
  studentProfileSchema,
} from "../lib/validation";
import {
  SCORING_METHODOLOGY,
  recalculateVerifiedSkill,
} from "../engines/proficiencyEngine";
import {
  addPortfolioActivityAndSync,
  recalculatePortfolioCompleteness,
} from "../engines/portfolioEngine";
import { evaluateAndAwardBadges } from "../engines/badgeEngine";
import {
  compareStudentToJob,
  computeSkillComparison,
} from "../engines/radarEngine";
import { getRecommendationsForStudent } from "../engines/recommendationEngine";
import { createNotification, logAudit } from "../engines/auditAndNotify";

const router = Router();

interface CodingTestCase {
  input: unknown[];
  expected: unknown;
}

function evaluateCodingSubmission(
  code: string,
  correctAnswer: string,
  testCasesRaw: unknown
): { passed: boolean; feedback: string } {
  const trimmed = code.trim();
  if (!trimmed || trimmed.length < 10) {
    return { passed: false, feedback: "No solution code submitted." };
  }

  if (
    testCasesRaw &&
    typeof testCasesRaw === "object" &&
    "functionName" in testCasesRaw &&
    "cases" in testCasesRaw
  ) {
    const fnName = String(
      (testCasesRaw as { functionName: string }).functionName
    );
    const cases = (testCasesRaw as { cases: CodingTestCase[] }).cases;

    try {
      const sandbox: Record<string, unknown> = {};
      const script = new vm.Script(
        `${trimmed}\n;__result_fn = typeof ${fnName} === 'function' ? ${fnName} : null;`
      );
      const context = vm.createContext(sandbox);
      script.runInContext(context, { timeout: 350 });

      const userFn = sandbox.__result_fn;
      if (typeof userFn !== "function") {
        return {
          passed: false,
          feedback: `Expected function "${fnName}" to be defined.`,
        };
      }

      let passedCount = 0;
      for (const tc of cases) {
        const output = (userFn as (...args: unknown[]) => unknown)(
          ...(tc.input ?? [])
        );
        if (JSON.stringify(output) === JSON.stringify(tc.expected)) {
          passedCount += 1;
        }
      }

      if (passedCount === cases.length) {
        return {
          passed: true,
          feedback: `All ${cases.length}/${cases.length} automated test cases passed.`,
        };
      }
      return {
        passed: false,
        feedback: `Passed ${passedCount}/${cases.length} test cases. Check edge cases.`,
      };
    } catch (err) {
      return {
        passed: false,
        feedback: `Execution error: ${err instanceof Error ? err.message : "Invalid syntax"}`,
      };
    }
  }

  const normalizedCode = trimmed.toLowerCase().replace(/\s+/g, " ");
  const keywords = correctAnswer
    .toLowerCase()
    .split("|")
    .map((k) => k.trim())
    .filter(Boolean);
  const matchedAll = keywords.every((kw) => normalizedCode.includes(kw));
  return {
    passed: matchedAll,
    feedback: matchedAll
      ? "Practical solution matched required logic & syntax checks."
      : "Solution did not satisfy all required query/implementation criteria.",
  };
}

router.get("/overview", requireAuth(["STUDENT"]), async (req: AuthenticatedRequest, res) => {
  const session = req.session!;
  const [
    user,
    verifiedSkills,
    attempts,
    badges,
    allBadges,
    applications,
    events,
    notifications,
    portfolio,
  ] = await Promise.all([
    prisma.user.findUnique({
      where: { id: session.userId },
      select: {
        id: true,
        name: true,
        email: true,
        avatarUrl: true,
        studentProfile: {
          include: {
            institution: { select: { id: true, name: true, location: true } },
            department: { select: { id: true, name: true, code: true } },
            academicRecord: true,
          },
        },
      },
    }),
    prisma.verifiedSkill.findMany({
      where: { userId: session.userId },
      include: { skill: true },
      orderBy: { proficiencyLevel: "desc" },
    }),
    prisma.assessmentAttempt.findMany({
      where: { userId: session.userId },
      include: {
        assessment: {
          select: { id: true, title: true, category: true, difficulty: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    prisma.userBadge.findMany({
      where: { userId: session.userId },
      include: { badge: true },
      orderBy: { issuedAt: "desc" },
    }),
    prisma.badge.findMany({
      where: { roleTarget: { in: ["STUDENT", "ALL"] } },
      orderBy: { category: "asc" },
    }),
    prisma.application.findMany({
      where: { student: { userId: session.userId } },
      include: {
        job: {
          include: {
            employer: { select: { companyName: true, location: true } },
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    }),
    prisma.event.findMany({
      where: { status: { in: ["UPCOMING", "ONGOING"] } },
      include: {
        targetSkill: { select: { name: true } },
        registrations: {
          where: { userId: session.userId },
          select: { status: true },
        },
      },
      orderBy: { scheduledAt: "asc" },
      take: 6,
    }),
    prisma.notification.findMany({
      where: { userId: session.userId },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
    prisma.portfolio.findUnique({
      where: { userId: session.userId },
      include: { activities: { orderBy: { date: "desc" }, take: 8 } },
    }),
  ]);

  const completedAttempts = attempts.filter(
    (a) => a.status === "COMPLETED" || a.status === "FLAGGED"
  );
  const verifiedSkillCount = verifiedSkills.filter(
    (v) => v.verificationStatus === "VERIFIED"
  ).length;
  const activeApps = applications.filter(
    (a) => !["REJECTED", "SELECTED"].includes(a.status)
  );
  const recommendations = await getRecommendationsForStudent(session.userId);

  res.json({
    user,
    stats: {
      cgpa: user?.studentProfile?.academicRecord?.currentCgpa ?? 0,
      completedAssessments: completedAttempts.length,
      verifiedSkills: verifiedSkillCount,
      earnedBadges: badges.length,
      activeApplications: activeApps.length,
      portfolioCompleteness: portfolio?.completenessScore ?? 0,
    },
    verifiedSkills,
    scoringMethodology: SCORING_METHODOLOGY,
    recentAttempts: attempts,
    badges,
    allBadges,
    applications,
    upcomingEvents: events,
    notifications,
    recentActivities: portfolio?.activities ?? [],
    recommendations,
  });
});

router.get("/profile", requireAuth(["STUDENT"]), async (req: AuthenticatedRequest, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.session!.userId },
    select: {
      id: true,
      name: true,
      email: true,
      avatarUrl: true,
      studentProfile: {
        include: {
          institution: { select: { id: true, name: true, location: true } },
          department: { select: { id: true, name: true, code: true } },
          academicRecord: true,
        },
      },
      certificates: { orderBy: { createdAt: "desc" } },
    },
  });
  res.json({ profile: user });
});

router.put("/profile", requireAuth(["STUDENT"]), async (req: AuthenticatedRequest, res) => {
  try {
    const session = req.session!;
    const parsed = studentProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message ?? "Invalid profile input",
      });
      return;
    }

    const data = parsed.data;
    if (data.name) {
      await prisma.user.update({
        where: { id: session.userId },
        data: { name: data.name },
      });
    }

    const student = await prisma.studentProfile.findUnique({
      where: { userId: session.userId },
    });
    if (!student) {
      res.status(404).json({ error: "Student profile not found" });
      return;
    }

    await prisma.studentProfile.update({
      where: { id: student.id },
      data: {
        phone: data.phone !== undefined ? data.phone : student.phone,
        city: data.city !== undefined ? data.city : student.city,
        bio: data.bio !== undefined ? data.bio : student.bio,
        yearOfStudy: data.yearOfStudy ?? student.yearOfStudy,
        careerInterests: data.careerInterests ?? student.careerInterests,
        portfolioPublic: data.portfolioPublic ?? student.portfolioPublic,
        allowEmployerContact:
          data.allowEmployerContact ?? student.allowEmployerContact,
        showAcademicMarks: data.showAcademicMarks ?? student.showAcademicMarks,
        githubUrl:
          data.githubUrl !== undefined ? data.githubUrl : student.githubUrl,
        linkedinUrl:
          data.linkedinUrl !== undefined ? data.linkedinUrl : student.linkedinUrl,
        institutionId: data.institutionId ?? student.institutionId,
        departmentId: data.departmentId ?? student.departmentId,
      },
    });

    if (data.academicRecord) {
      await prisma.academicRecord.upsert({
        where: { studentId: student.id },
        update: {
          rollNumber: data.academicRecord.rollNumber,
          tenthPercentage: data.academicRecord.tenthPercentage,
          twelfthPercentage: data.academicRecord.twelfthPercentage,
          currentCgpa: data.academicRecord.currentCgpa,
          semester: data.academicRecord.semester,
        },
        create: {
          studentId: student.id,
          rollNumber: data.academicRecord.rollNumber,
          tenthPercentage: data.academicRecord.tenthPercentage,
          twelfthPercentage: data.academicRecord.twelfthPercentage,
          currentCgpa: data.academicRecord.currentCgpa,
          semester: data.academicRecord.semester,
        },
      });
    }

    await recalculatePortfolioCompleteness(session.userId);
    await logAudit({
      actorId: session.userId,
      actorRole: session.role,
      action: "STUDENT_PROFILE_UPDATED",
      entityType: "StudentProfile",
      entityId: student.id,
    });

    res.json({ ok: true });
  } catch (err) {
    console.error("Update student profile error:", err);
    res.status(500).json({ error: "Failed to update student profile" });
  }
});

router.get("/assessments", requireAuth(["STUDENT", "FACULTY"]), async (req: AuthenticatedRequest, res) => {
  const [assessments, attempts] = await Promise.all([
    prisma.assessment.findMany({
      include: {
        targetSkill: { select: { id: true, name: true, category: true } },
        _count: { select: { questions: true } },
      },
      orderBy: [{ category: "asc" }, { difficulty: "asc" }],
    }),
    prisma.assessmentAttempt.findMany({
      where: { userId: req.session!.userId },
      include: {
        assessment: {
          select: { id: true, title: true, category: true, difficulty: true },
        },
        proctoringEvents: { orderBy: { timestamp: "desc" }, take: 10 },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  res.json({ assessments, attempts });
});

router.get("/assessments/:id", requireAuth(["STUDENT", "FACULTY"]), async (req, res) => {
  const assessmentId = String(req.params.id);
  const assessment = await prisma.assessment.findUnique({
    where: { id: assessmentId },
    include: {
      targetSkill: { select: { id: true, name: true, category: true } },
      questions: {
        orderBy: { orderIndex: "asc" },
        select: {
          id: true,
          prompt: true,
          type: true,
          options: true,
          starterCode: true,
          testCases: true,
          topic: true,
          weight: true,
          orderIndex: true,
        },
      },
    },
  });
  if (!assessment) {
    res.status(404).json({ error: "Assessment not found" });
    return;
  }
  res.json({ assessment });
});

router.post("/assessments/:id/start", requireAuth(["STUDENT", "FACULTY"]), async (req: AuthenticatedRequest, res) => {
  const session = req.session!;
  const assessmentId = String(req.params.id);
  const proctoringConsent = Boolean(req.body?.proctoringConsent);
  const assessment = await prisma.assessment.findUnique({
    where: { id: assessmentId },
    include: { questions: true },
  });
  if (!assessment) {
    res.status(404).json({ error: "Assessment not found" });
    return;
  }

  const maxScore = assessment.questions.reduce((sum, q) => sum + q.weight, 0);
  const attempt = await prisma.assessmentAttempt.create({
    data: {
      userId: session.userId,
      assessmentId: assessment.id,
      maxScore,
      proctoringConsent,
      status: "IN_PROGRESS",
    },
  });

  await logAudit({
    actorId: session.userId,
    actorRole: session.role,
    action: "ASSESSMENT_STARTED",
    entityType: "AssessmentAttempt",
    entityId: attempt.id,
    details: { assessmentId: assessment.id, proctoringConsent },
  });

  res.status(201).json({ attempt });
});

router.post("/assessments/proctoring", requireAuth(["STUDENT", "FACULTY"]), async (req: AuthenticatedRequest, res) => {
  const session = req.session!;
  const parsed = proctoringEventSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid monitoring event payload" });
    return;
  }

  const attempt = await prisma.assessmentAttempt.findFirst({
    where: { id: parsed.data.attemptId, userId: session.userId },
  });
  if (!attempt) {
    res.status(404).json({ error: "Attempt not found" });
    return;
  }

  const isViolation = [
    "FULLSCREEN_EXIT",
    "TAB_SWITCH",
    "WINDOW_BLUR",
    "FLAGGED",
  ].includes(parsed.data.eventType);

  const severity =
    parsed.data.eventType === "FLAGGED"
      ? "CRITICAL"
      : isViolation
        ? "WARNING"
        : "INFO";

  const event = await prisma.proctoringEvent.create({
    data: {
      attemptId: attempt.id,
      userId: session.userId,
      eventType: parsed.data.eventType,
      severity,
      details: parsed.data.details,
    },
  });

  let updatedAttempt = attempt;
  if (isViolation) {
    const newWarningCount = attempt.warningCount + 1;
    const newStatus =
      newWarningCount >= 4
        ? "SUSPENDED"
        : newWarningCount >= 2
          ? "FLAGGED"
          : attempt.status;

    updatedAttempt = await prisma.assessmentAttempt.update({
      where: { id: attempt.id },
      data: { warningCount: newWarningCount, status: newStatus },
    });
  }

  res.json({
    event,
    warningCount: updatedAttempt.warningCount,
    attemptStatus: updatedAttempt.status,
  });
});

router.post("/assessments/submit", requireAuth(["STUDENT", "FACULTY"]), async (req: AuthenticatedRequest, res) => {
  try {
    const session = req.session!;
    const parsed = assessmentSubmitSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid assessment submission payload" });
      return;
    }

    const attempt = await prisma.assessmentAttempt.findFirst({
      where: { id: parsed.data.attemptId, userId: session.userId },
      include: {
        assessment: {
          include: {
            targetSkill: true,
            questions: { orderBy: { orderIndex: "asc" } },
          },
        },
      },
    });
    if (!attempt) {
      res.status(404).json({ error: "Assessment attempt not found" });
      return;
    }
    if (attempt.submittedAt) {
      res.status(400).json({ error: "This assessment attempt has already been submitted" });
      return;
    }
    if (attempt.status === "SUSPENDED") {
      res.status(403).json({
        error: "This assessment session was suspended due to repeated browser monitoring violations.",
      });
      return;
    }

    const answerMap = new Map(
      parsed.data.answers.map((a) => [a.questionId, a.submittedAnswer])
    );

    let totalScore = 0;
    let maxScore = 0;
    const topicStats: Record<string, { earned: number; max: number }> = {};

    const answerRecords: Array<{
      attemptId: string;
      questionId: string;
      submittedAnswer: string;
      isCorrect: boolean;
      earnedPoints: number;
      feedback: string;
    }> = [];

    for (const q of attempt.assessment.questions) {
      maxScore += q.weight;
      if (!topicStats[q.topic]) topicStats[q.topic] = { earned: 0, max: 0 };
      topicStats[q.topic].max += q.weight;

      const submitted = answerMap.get(q.id) ?? "";
      let isCorrect = false;
      let feedback = "";

      if (q.type === "MCQ") {
        isCorrect =
          submitted.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();
        feedback = isCorrect
          ? "Correct answer."
          : `Expected answer: ${q.correctAnswer}`;
      } else {
        const evalResult = evaluateCodingSubmission(
          submitted,
          q.correctAnswer,
          q.testCases
        );
        isCorrect = evalResult.passed;
        feedback = evalResult.feedback;
      }

      const earnedPoints = isCorrect ? q.weight : 0;
      totalScore += earnedPoints;
      topicStats[q.topic].earned += earnedPoints;

      answerRecords.push({
        attemptId: attempt.id,
        questionId: q.id,
        submittedAnswer: submitted,
        isCorrect,
        earnedPoints,
        feedback,
      });
    }

    const percentage =
      maxScore > 0 ? Number(((totalScore / maxScore) * 100).toFixed(1)) : 0;
    const passed = percentage >= attempt.assessment.passingScore;
    const finalStatus = attempt.warningCount >= 2 ? "FLAGGED" : "COMPLETED";

    const topicBreakdown = Object.entries(topicStats).map(([topic, val]) => ({
      topic,
      earned: val.earned,
      max: val.max,
      percentage: val.max > 0 ? Math.round((val.earned / val.max) * 100) : 0,
    }));

    await prisma.assessmentAnswer.createMany({ data: answerRecords });
    const updatedAttempt = await prisma.assessmentAttempt.update({
      where: { id: attempt.id },
      data: {
        submittedAt: new Date(),
        score: totalScore,
        maxScore,
        percentage,
        passed,
        status: finalStatus,
        topicBreakdown,
      },
    });

    const verifiedSkill = await recalculateVerifiedSkill(
      session.userId,
      attempt.assessment.targetSkillId
    );

    await addPortfolioActivityAndSync({
      userId: session.userId,
      activityType: "ASSESSMENT",
      title: `Completed ${attempt.assessment.title} (${percentage}%)`,
      organization: "NexusBridge Assessment Engine",
      description: `${attempt.assessment.targetSkill.name} verified at proficiency ${verifiedSkill.proficiencyLevel}/5.0`,
      verified: true,
      verifiedBy: "Platform Assessment Engine",
      metadata: {
        attemptId: attempt.id,
        percentage,
        proficiencyLevel: verifiedSkill.proficiencyLevel,
        status: finalStatus,
      },
    });

    const newBadges = await evaluateAndAwardBadges(session.userId);

    await createNotification({
      userId: session.userId,
      title: `Assessment Scored: ${attempt.assessment.title}`,
      message: `You scored ${percentage}% (${passed ? "Passed" : "Needs Practice"}). Verified ${attempt.assessment.targetSkill.name} is now Level ${verifiedSkill.proficiencyLevel}/5.`,
      type: "SKILL",
      link:
        session.role === "FACULTY"
          ? "/faculty/assessments"
          : "/student/skills",
    });

    await logAudit({
      actorId: session.userId,
      actorRole: session.role,
      action: "ASSESSMENT_SUBMITTED",
      entityType: "AssessmentAttempt",
      entityId: attempt.id,
      details: {
        percentage,
        passed,
        skillId: attempt.assessment.targetSkillId,
        newProficiency: verifiedSkill.proficiencyLevel,
        newBadgesCount: newBadges.length,
      },
    });

    const recommendations = await getRecommendationsForStudent(session.userId, [
      attempt.assessment.targetSkillId,
    ]);

    res.json({
      attempt: updatedAttempt,
      answers: answerRecords,
      verifiedSkill,
      newBadges,
      recommendations,
    });
  } catch (err) {
    console.error("Assessment submit error:", err);
    res.status(500).json({ error: "Failed to score and save assessment" });
  }
});

router.get("/compare", requireAuth(["STUDENT"]), async (req: AuthenticatedRequest, res) => {
  const jobId = typeof req.query.jobId === "string" ? req.query.jobId : null;

  const employers = await prisma.employerProfile.findMany({
    include: {
      jobs: {
        where: { status: "OPEN" },
        include: {
          requiredSkills: {
            include: { skill: { select: { id: true, name: true, category: true } } },
          },
        },
        orderBy: { createdAt: "desc" },
      },
    },
    orderBy: { companyName: "asc" },
  });

  const allOpenJobs = employers.flatMap((emp) =>
    emp.jobs.map((j) => ({
      ...j,
      companyName: emp.companyName,
      industry: emp.industry,
    }))
  );

  const selectedJobId = jobId || allOpenJobs[0]?.id || null;
  let comparison = null;
  let recommendations = null;

  if (selectedJobId) {
    comparison = await compareStudentToJob(req.session!.userId, selectedJobId);
    if (comparison) {
      const gapSkillIds = [
        ...comparison.missingSkills.map((s) => s.skillId),
        ...comparison.improvementAreas.map((s) => s.skillId),
      ];
      recommendations = await getRecommendationsForStudent(
        req.session!.userId,
        gapSkillIds
      );
    }
  }

  res.json({
    employers,
    jobs: allOpenJobs,
    selectedJobId,
    comparison,
    recommendations,
  });
});

router.get("/portfolio", requireAuth(), async (req: AuthenticatedRequest, res) => {
  const session = req.session!;
  const targetUserId =
    typeof req.query.userId === "string" && req.query.userId
      ? req.query.userId
      : session.userId;

  if (
    targetUserId !== session.userId &&
    !["EMPLOYER", "INSTITUTION", "FACULTY"].includes(session.role)
  ) {
    res
      .status(403)
      .json({ error: "Forbidden: cannot view another student's portfolio" });
    return;
  }

  const user = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      avatarUrl: true,
      studentProfile: {
        include: {
          institution: { select: { name: true, location: true } },
          department: { select: { name: true, code: true } },
          academicRecord: true,
        },
      },
      verifiedSkills: {
        where: { verificationStatus: "VERIFIED" },
        include: { skill: true },
        orderBy: { proficiencyLevel: "desc" },
      },
      assessmentAttempts: {
        where: { status: { in: ["COMPLETED", "FLAGGED"] } },
        include: {
          assessment: {
            select: { title: true, category: true, difficulty: true },
          },
        },
        orderBy: { submittedAt: "desc" },
      },
      userBadges: { include: { badge: true }, orderBy: { issuedAt: "desc" } },
      portfolio: {
        include: { activities: { orderBy: { date: "desc" } } },
      },
      certificates: { orderBy: { createdAt: "desc" } },
      courseEnrollments: {
        where: { status: "COMPLETED" },
        include: { course: { include: { targetSkill: true } } },
      },
      eventRegistrations: {
        where: { status: { in: ["ATTENDED", "COMPLETED"] } },
        include: { event: true },
      },
    },
  });

  if (!user) {
    res.status(404).json({ error: "Portfolio not found" });
    return;
  }

  if (
    targetUserId !== session.userId &&
    session.role === "EMPLOYER" &&
    user.studentProfile &&
    !user.studentProfile.portfolioPublic
  ) {
    res
      .status(403)
      .json({ error: "This student has set their portfolio to private" });
    return;
  }

  if (
    targetUserId !== session.userId &&
    session.role === "EMPLOYER" &&
    user.studentProfile &&
    !user.studentProfile.showAcademicMarks
  ) {
    user.studentProfile.academicRecord = null;
  }

  res.json({ portfolioUser: user });
});

const addActivitySchema = z.object({
  activityType: z.enum(["PROJECT", "INTERNSHIP"]),
  title: z.string().min(3).max(150),
  organization: z.string().min(2).max(120),
  description: z.string().min(10).max(1000),
  date: z.string().optional(),
});

router.post("/portfolio", requireAuth(["STUDENT"]), async (req: AuthenticatedRequest, res) => {
  const session = req.session!;
  const parsed = addActivitySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message ?? "Invalid activity details",
    });
    return;
  }

  const activity = await addPortfolioActivityAndSync({
    userId: session.userId,
    activityType: parsed.data.activityType,
    title: parsed.data.title,
    organization: parsed.data.organization,
    description: parsed.data.description,
    date: parsed.data.date ? new Date(parsed.data.date) : new Date(),
    verified: true,
    verifiedBy: "Student Submission (Verified Record)",
  });

  const newBadges = await evaluateAndAwardBadges(session.userId);
  await logAudit({
    actorId: session.userId,
    actorRole: session.role,
    action: "PORTFOLIO_ACTIVITY_ADDED",
    entityType: "PortfolioActivity",
    entityId: activity.id,
  });

  res.status(201).json({ activity, newBadges });
});

router.get("/jobs", requireAuth(["STUDENT"]), async (req: AuthenticatedRequest, res) => {
  const search = String(req.query.q ?? "").toLowerCase().trim();
  const jobType = String(req.query.jobType ?? "");

  const [student, verifiedSkills, jobs] = await Promise.all([
    prisma.studentProfile.findUnique({
      where: { userId: req.session!.userId },
      include: {
        applications: { select: { jobId: true, status: true, id: true } },
      },
    }),
    prisma.verifiedSkill.findMany({
      where: { userId: req.session!.userId },
      select: { skillId: true, proficiencyLevel: true, verificationStatus: true },
    }),
    prisma.job.findMany({
      where: {
        status: "OPEN",
        ...(jobType && jobType !== "ALL"
          ? { jobType: jobType as "INTERNSHIP" | "FULL_TIME" | "PLACEMENT" }
          : {}),
      },
      include: {
        employer: {
          select: { companyName: true, industry: true, location: true, verified: true },
        },
        requiredSkills: {
          include: { skill: { select: { id: true, name: true, category: true } } },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const appByJob = new Map(
    (student?.applications ?? []).map((a) => [a.jobId, a])
  );

  const enriched = jobs
    .filter((job) => {
      if (!search) return true;
      return (
        job.title.toLowerCase().includes(search) ||
        job.employer.companyName.toLowerCase().includes(search) ||
        job.location.toLowerCase().includes(search) ||
        job.requiredSkills.some((rs) =>
          rs.skill.name.toLowerCase().includes(search)
        )
      );
    })
    .map((job) => {
      const comparison = computeSkillComparison(job, verifiedSkills);
      return {
        ...job,
        matchPercentage: comparison.overallMatchPercentage,
        application: appByJob.get(job.id) ?? null,
      };
    });

  res.json({ jobs: enriched });
});

router.get("/applications", requireAuth(["STUDENT"]), async (req: AuthenticatedRequest, res) => {
  const student = await prisma.studentProfile.findUnique({
    where: { userId: req.session!.userId },
  });
  if (!student) {
    res.json({ applications: [] });
    return;
  }

  const applications = await prisma.application.findMany({
    where: { studentId: student.id },
    include: {
      job: {
        include: {
          employer: { select: { companyName: true, industry: true, location: true } },
          requiredSkills: { include: { skill: true } },
        },
      },
    },
    orderBy: { updatedAt: "desc" },
  });

  res.json({ applications });
});

router.post("/applications", requireAuth(["STUDENT"]), async (req: AuthenticatedRequest, res) => {
  const session = req.session!;
  const parsed = applicationCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid application submission" });
    return;
  }

  const student = await prisma.studentProfile.findUnique({
    where: { userId: session.userId },
    include: { user: { select: { name: true } } },
  });
  if (!student) {
    res.status(404).json({ error: "Student profile not found" });
    return;
  }

  const job = await prisma.job.findUnique({
    where: { id: parsed.data.jobId },
    include: { employer: { select: { userId: true, companyName: true } } },
  });
  if (!job || job.status !== "OPEN") {
    res
      .status(404)
      .json({ error: "Job listing is not open for applications" });
    return;
  }

  const existing = await prisma.application.findUnique({
    where: { jobId_studentId: { jobId: job.id, studentId: student.id } },
  });
  if (existing) {
    res
      .status(409)
      .json({ error: "You have already applied to this opportunity" });
    return;
  }

  const comparison = await compareStudentToJob(session.userId, job.id);
  const matchScoreSnapshot = comparison?.overallMatchPercentage ?? 0;

  const application = await prisma.application.create({
    data: {
      jobId: job.id,
      studentId: student.id,
      status: "APPLIED",
      coverNote: parsed.data.coverNote,
      matchScoreSnapshot,
    },
  });

  await createNotification({
    userId: job.employer.userId,
    title: `New Application: ${job.title}`,
    message: `${student.user.name} applied with a ${matchScoreSnapshot}% verified skill match.`,
    type: "APPLICATION",
    link: "/employer/applications",
  });

  await logAudit({
    actorId: session.userId,
    actorRole: session.role,
    action: "APPLICATION_SUBMITTED",
    entityType: "Application",
    entityId: application.id,
    details: { jobId: job.id, matchScoreSnapshot },
  });

  res.status(201).json({ application });
});

router.get("/events", requireAuth(["STUDENT", "FACULTY"]), async (req: AuthenticatedRequest, res) => {
  const events = await prisma.event.findMany({
    include: {
      targetSkill: { select: { id: true, name: true } },
      registrations: {
        where: { userId: req.session!.userId },
        select: { id: true, status: true, verifiedAt: true },
      },
      _count: { select: { registrations: true } },
    },
    orderBy: { scheduledAt: "asc" },
  });
  res.json({ events });
});

const registerEventSchema = z.object({ eventId: z.string().min(1) });

router.post("/events", requireAuth(["STUDENT", "FACULTY"]), async (req: AuthenticatedRequest, res) => {
  const session = req.session!;
  const parsed = registerEventSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid event ID" });
    return;
  }

  const event = await prisma.event.findUnique({
    where: { id: parsed.data.eventId },
  });
  if (!event) {
    res.status(404).json({ error: "Event not found" });
    return;
  }

  const existing = await prisma.eventRegistration.findUnique({
    where: { eventId_userId: { eventId: event.id, userId: session.userId } },
  });
  if (existing) {
    res.status(409).json({ error: "Already registered for this event" });
    return;
  }

  const registration = await prisma.eventRegistration.create({
    data: { eventId: event.id, userId: session.userId, status: "REGISTERED" },
  });

  await createNotification({
    userId: session.userId,
    title: `Registered: ${event.title}`,
    message: `Your registration for ${event.title} (${event.venueOrLink}) is confirmed.`,
    type: "WORKSHOP",
    link:
      session.role === "FACULTY"
        ? "/faculty/workshops"
        : "/student/recommendations",
  });

  await logAudit({
    actorId: session.userId,
    actorRole: session.role,
    action: "EVENT_REGISTERED",
    entityType: "EventRegistration",
    entityId: registration.id,
    details: { eventId: event.id },
  });

  res.status(201).json({ registration });
});

router.get("/courses", requireAuth(["STUDENT"]), async (req: AuthenticatedRequest, res) => {
  const courses = await prisma.course.findMany({
    include: {
      targetSkill: { select: { id: true, name: true } },
      enrollments: { where: { userId: req.session!.userId } },
    },
    orderBy: { createdAt: "desc" },
  });
  res.json({ courses });
});

const courseActionSchema = z.object({
  courseId: z.string().min(1),
  action: z.enum(["ENROLL", "COMPLETE"]),
});

router.post("/courses", requireAuth(["STUDENT"]), async (req: AuthenticatedRequest, res) => {
  const session = req.session!;
  const parsed = courseActionSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid course action" });
    return;
  }

  const course = await prisma.course.findUnique({
    where: { id: parsed.data.courseId },
    include: { targetSkill: true },
  });
  if (!course) {
    res.status(404).json({ error: "Course not found" });
    return;
  }

  const isComplete = parsed.data.action === "COMPLETE";
  const enrollment = await prisma.courseEnrollment.upsert({
    where: {
      courseId_userId: { courseId: course.id, userId: session.userId },
    },
    update: {
      status: isComplete ? "COMPLETED" : "ENROLLED",
      progressPercent: isComplete ? 100 : 25,
      completedAt: isComplete ? new Date() : null,
    },
    create: {
      courseId: course.id,
      userId: session.userId,
      status: isComplete ? "COMPLETED" : "ENROLLED",
      progressPercent: isComplete ? 100 : 10,
      completedAt: isComplete ? new Date() : null,
    },
  });

  if (isComplete) {
    await addPortfolioActivityAndSync({
      userId: session.userId,
      activityType: "COURSE",
      title: `Completed Course: ${course.title}`,
      organization: course.provider,
      description: `Focused on ${course.targetSkill.name} (${course.durationHours}h). Take the platform skill assessment to verify proficiency.`,
      verified: true,
      verifiedBy: "Learning Module",
    });
    await evaluateAndAwardBadges(session.userId);
  }

  res.json({ enrollment });
});

export default router;
