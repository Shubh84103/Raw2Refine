import type { ActivityType, Prisma } from "@prisma/client";
import { prisma } from "../lib/prisma";

export async function ensurePortfolio(userId: string) {
  const existing = await prisma.portfolio.findUnique({
    where: { userId },
  });
  if (existing) return existing;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true, role: true },
  });

  return prisma.portfolio.create({
    data: {
      userId,
      headline:
        user?.role === "FACULTY"
          ? `${user.name} — Academician & Industry Collaborator`
          : `${user?.name ?? "Student"} — Verified Competency Portfolio`,
      summary:
        "Automatically synchronized with verified platform assessments, workshops, courses, and approved projects.",
      completenessScore: 25,
    },
  });
}

export async function addPortfolioActivityAndSync(params: {
  userId: string;
  activityType: ActivityType;
  title: string;
  organization?: string;
  description?: string;
  verified?: boolean;
  verifiedBy?: string;
  metadata?: Prisma.InputJsonValue;
  date?: Date;
}) {
  const portfolio = await ensurePortfolio(params.userId);

  const activity = await prisma.portfolioActivity.create({
    data: {
      portfolioId: portfolio.id,
      activityType: params.activityType,
      title: params.title,
      organization: params.organization,
      description: params.description,
      verified: params.verified ?? true,
      verifiedBy: params.verifiedBy,
      metadata: params.metadata,
      date: params.date ?? new Date(),
    },
  });

  await recalculatePortfolioCompleteness(params.userId);
  return activity;
}

export async function recalculatePortfolioCompleteness(userId: string) {
  const portfolio = await ensurePortfolio(userId);

  const [verifiedSkillCount, activityCount, badgeCount, studentProfile] =
    await Promise.all([
      prisma.verifiedSkill.count({
        where: { userId, verificationStatus: "VERIFIED" },
      }),
      prisma.portfolioActivity.count({
        where: { portfolioId: portfolio.id, verified: true },
      }),
      prisma.userBadge.count({ where: { userId } }),
      prisma.studentProfile.findUnique({
        where: { userId },
        include: { academicRecord: true },
      }),
    ]);

  let score = 20;
  if (studentProfile?.bio && studentProfile.careerInterests.length > 0) score += 15;
  if (studentProfile?.academicRecord) score += 15;
  score += Math.min(25, verifiedSkillCount * 5);
  score += Math.min(15, activityCount * 3);
  score += Math.min(10, badgeCount * 2);

  return prisma.portfolio.update({
    where: { id: portfolio.id },
    data: {
      completenessScore: Math.min(100, score),
    },
  });
}
