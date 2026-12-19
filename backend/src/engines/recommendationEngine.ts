import { prisma } from "../lib/prisma";

export async function getRecommendationsForStudent(
  userId: string,
  targetSkillIds?: string[]
) {
  const verifiedSkills = await prisma.verifiedSkill.findMany({
    where: { userId },
    include: { skill: true },
  });

  const skillLevels = new Map(
    verifiedSkills.map((vs) => [vs.skillId, vs.proficiencyLevel])
  );

  let focusSkillIds = targetSkillIds ?? [];
  if (focusSkillIds.length === 0) {
    const allSkills = await prisma.skill.findMany({ select: { id: true } });
    focusSkillIds = allSkills
      .filter((s) => (skillLevels.get(s.id) ?? 0) < 3.5)
      .map((s) => s.id);
  }

  const [courses, assessments, workshops] = await Promise.all([
    prisma.course.findMany({
      where:
        focusSkillIds.length > 0
          ? { targetSkillId: { in: focusSkillIds } }
          : undefined,
      include: {
        targetSkill: { select: { id: true, name: true } },
        enrollments: {
          where: { userId },
          select: { status: true, progressPercent: true },
        },
      },
      take: 8,
    }),
    prisma.assessment.findMany({
      where:
        focusSkillIds.length > 0
          ? { targetSkillId: { in: focusSkillIds } }
          : undefined,
      include: {
        targetSkill: { select: { id: true, name: true } },
        _count: { select: { questions: true } },
      },
      take: 8,
    }),
    prisma.event.findMany({
      where: {
        status: { in: ["UPCOMING", "ONGOING"] },
        ...(focusSkillIds.length > 0
          ? {
              OR: [
                { targetSkillId: { in: focusSkillIds } },
                { targetSkillId: null },
              ],
            }
          : {}),
      },
      include: {
        targetSkill: { select: { id: true, name: true } },
        registrations: { where: { userId }, select: { status: true } },
      },
      orderBy: { scheduledAt: "asc" },
      take: 6,
    }),
  ]);

  return { courses, assessments, workshops };
}
