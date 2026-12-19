import type { Difficulty } from "@prisma/client";
import { prisma } from "../lib/prisma";

export const PROFICIENCY_LABELS: Record<number, string> = {
  0: "Not Assessed",
  1: "Beginner",
  2: "Basic",
  3: "Intermediate",
  4: "Advanced",
  5: "Expert",
};

export const SCORING_METHODOLOGY = {
  title: "Evidence-Based Weighted Proficiency Rule",
  summary:
    "Skill proficiency (0.0 – 5.0) is computed strictly from valid platform assessments, weighting recent performance more heavily than historical averages.",
  formula:
    "Weighted Score = (0.60 × Latest Valid Score) + (0.40 × Historical Valid Mean); scaled by highest attempted difficulty tier (Beginner: 3.5 max, Intermediate: 4.5 max, Advanced: 5.0 max).",
  rules: [
    "Only valid COMPLETED (non-suspended) assessment attempts contribute to verified skills.",
    "Uploaded certificates are preserved as supporting evidence and never auto-grant proficiency.",
    "Unassessed skills remain at 0 (Not Assessed) in employer matching and radar comparisons.",
  ],
};

function getDifficultyCeiling(difficulty: Difficulty): number {
  switch (difficulty) {
    case "BEGINNER":
      return 3.5;
    case "INTERMEDIATE":
      return 4.5;
    case "ADVANCED":
      return 5.0;
  }
}

export async function recalculateVerifiedSkill(userId: string, skillId: string) {
  const validAttempts = await prisma.assessmentAttempt.findMany({
    where: {
      userId,
      status: { in: ["COMPLETED", "FLAGGED"] },
      submittedAt: { not: null },
      assessment: {
        targetSkillId: skillId,
      },
    },
    include: {
      assessment: {
        select: { difficulty: true, title: true },
      },
    },
    orderBy: { submittedAt: "asc" },
  });

  if (validAttempts.length === 0) {
    return prisma.verifiedSkill.upsert({
      where: { userId_skillId: { userId, skillId } },
      update: {
        proficiencyLevel: 0,
        latestScore: 0,
        averageScore: 0,
        assessmentCount: 0,
        verificationStatus: "NOT_ASSESSED",
        lastAssessedAt: null,
        progressHistory: [],
      },
      create: {
        userId,
        skillId,
        proficiencyLevel: 0,
        latestScore: 0,
        averageScore: 0,
        assessmentCount: 0,
        verificationStatus: "NOT_ASSESSED",
        progressHistory: [],
      },
    });
  }

  const scores = validAttempts.map((a) => a.percentage);
  const latest = validAttempts[validAttempts.length - 1];
  const latestScore = Number(latest.percentage.toFixed(1));
  const averageScore = Number(
    (scores.reduce((sum, s) => sum + s, 0) / scores.length).toFixed(1)
  );

  const highestCeiling = validAttempts.reduce((max, a) => {
    const c = getDifficultyCeiling(a.assessment.difficulty);
    return c > max ? c : max;
  }, 3.5);

  const weightedScore = 0.6 * latestScore + 0.4 * averageScore;
  const rawLevel =
    weightedScore >= 40
      ? (weightedScore / 100) * highestCeiling
      : Math.max(0.5, (weightedScore / 100) * 2.5);
  const proficiencyLevel = Number(Math.min(5, Math.max(0.5, rawLevel)).toFixed(1));

  const progressHistory = validAttempts.map((a) => ({
    attemptId: a.id,
    assessmentTitle: a.assessment.title,
    score: Number(a.percentage.toFixed(1)),
    difficulty: a.assessment.difficulty,
    date: (a.submittedAt ?? a.createdAt).toISOString(),
  }));

  return prisma.verifiedSkill.upsert({
    where: { userId_skillId: { userId, skillId } },
    update: {
      proficiencyLevel,
      latestScore,
      averageScore,
      assessmentCount: validAttempts.length,
      verificationStatus: "VERIFIED",
      lastAssessedAt: latest.submittedAt ?? latest.createdAt,
      progressHistory,
    },
    create: {
      userId,
      skillId,
      proficiencyLevel,
      latestScore,
      averageScore,
      assessmentCount: validAttempts.length,
      verificationStatus: "VERIFIED",
      lastAssessedAt: latest.submittedAt ?? latest.createdAt,
      progressHistory,
    },
  });
}
