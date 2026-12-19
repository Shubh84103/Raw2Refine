import { prisma } from "../lib/prisma";
import { createNotification, logAudit } from "./auditAndNotify";

export async function evaluateAndAwardBadges(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, name: true },
  });
  if (!user) return [];

  const [
    allBadges,
    existingUserBadges,
    verifiedSkills,
    completedAttempts,
    verifiedEvents,
    portfolioActivities,
    facultyProfile,
  ] = await Promise.all([
    prisma.badge.findMany(),
    prisma.userBadge.findMany({ where: { userId }, select: { badgeId: true } }),
    prisma.verifiedSkill.findMany({
      where: { userId, verificationStatus: "VERIFIED" },
      include: { skill: true },
    }),
    prisma.assessmentAttempt.findMany({
      where: { userId, status: { in: ["COMPLETED", "FLAGGED"] }, passed: true },
      include: { assessment: true },
    }),
    prisma.eventRegistration.findMany({
      where: { userId, status: { in: ["ATTENDED", "COMPLETED"] } },
      include: { event: true },
    }),
    prisma.portfolioActivity.findMany({
      where: { portfolio: { userId }, verified: true },
    }),
    prisma.facultyProfile.findUnique({
      where: { userId },
      include: {
        fdpParticipations: { where: { status: "COMPLETED" } },
        researchProjects: { where: { status: { in: ["APPROVED", "COMPLETED"] } } },
        consultancyProjects: { where: { status: { in: ["APPROVED", "COMPLETED"] } } },
      },
    }),
  ]);

  const ownedIds = new Set(existingUserBadges.map((ub) => ub.badgeId));
  const newlyAwarded: Array<{ badgeName: string; badgeId: string }> = [];

  for (const badge of allBadges) {
    if (ownedIds.has(badge.id)) continue;
    if (badge.roleTarget !== "ALL" && badge.roleTarget !== user.role) continue;

    let qualified = false;
    let evidenceSummary = "";

    if (badge.category === "MASTERY" && badge.requiredSkillId) {
      const matchedSkill = verifiedSkills.find(
        (vs) => vs.skillId === badge.requiredSkillId
      );
      const minLevel = badge.requiredMinLevel ?? 3.5;
      if (matchedSkill && matchedSkill.proficiencyLevel >= minLevel) {
        qualified = true;
        evidenceSummary = `Verified ${matchedSkill.skill.name} proficiency ${matchedSkill.proficiencyLevel}/5 across ${matchedSkill.assessmentCount} assessment(s).`;
      }
    } else if (badge.slug === "coding-champion") {
      const highCoding = completedAttempts.find(
        (a) => a.assessment.isCodingPractical && a.percentage >= 80
      );
      if (highCoding) {
        qualified = true;
        evidenceSummary = `Scored ${highCoding.percentage}% on practical coding assessment "${highCoding.assessment.title}".`;
      }
    } else if (badge.slug === "consistent-learner") {
      if (completedAttempts.length >= 3) {
        qualified = true;
        evidenceSummary = `Passed ${completedAttempts.length} verified platform assessments.`;
      }
    } else if (badge.slug === "workshop-achiever") {
      const workshops = verifiedEvents.filter(
        (e) => e.event.type === "WORKSHOP" || e.event.type === "INDUSTRIAL_TRAINING"
      );
      if (workshops.length >= 1) {
        qualified = true;
        evidenceSummary = `Verified completion of "${workshops[0].event.title}".`;
      }
    } else if (badge.slug === "hackathon-participant") {
      const hack = verifiedEvents.find((e) => e.event.type === "HACKATHON");
      if (hack) {
        qualified = true;
        evidenceSummary = `Verified participation in "${hack.event.title}".`;
      }
    } else if (badge.slug === "project-builder") {
      const proj = portfolioActivities.find((a) => a.activityType === "PROJECT");
      if (proj) {
        qualified = true;
        evidenceSummary = `Verified project record: "${proj.title}".`;
      }
    } else if (badge.slug === "internship-completed") {
      const intern = portfolioActivities.find((a) => a.activityType === "INTERNSHIP");
      if (intern) {
        qualified = true;
        evidenceSummary = `Verified internship: "${intern.title}".`;
      }
    } else if (badge.slug === "fdp-excellence" && facultyProfile) {
      if (facultyProfile.fdpParticipations.length >= 1) {
        qualified = true;
        evidenceSummary = `Completed ${facultyProfile.fdpParticipations.length} Faculty Development Program(s).`;
      }
    } else if (badge.slug === "industry-research-fellow" && facultyProfile) {
      if (
        facultyProfile.researchProjects.length >= 1 ||
        facultyProfile.consultancyProjects.length >= 1
      ) {
        qualified = true;
        evidenceSummary = `Approved industry research or consultancy engagement.`;
      }
    }

    if (qualified) {
      await prisma.userBadge.create({
        data: {
          userId,
          badgeId: badge.id,
          verificationStatus: "VERIFIED",
          evidenceSummary,
        },
      });
      ownedIds.add(badge.id);
      newlyAwarded.push({ badgeName: badge.name, badgeId: badge.id });

      await createNotification({
        userId,
        title: `New Badge Earned: ${badge.name}`,
        message: `${badge.description} (${evidenceSummary})`,
        type: "BADGE",
        link:
          user.role === "FACULTY"
            ? "/faculty/achievements"
            : "/student/achievements",
      });

      await logAudit({
        actorId: userId,
        actorRole: user.role,
        action: "BADGE_AWARDED",
        entityType: "UserBadge",
        entityId: badge.id,
        details: { badgeName: badge.name, category: badge.category, evidenceSummary },
      });
    }
  }

  return newlyAwarded;
}
