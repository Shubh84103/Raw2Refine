import { prisma } from "../lib/prisma";

export type SkillComparisonStatus =
  | "Meets Requirement"
  | "Needs Improvement"
  | "Not Assessed";

export interface RadarSkillAxis {
  skillId: string;
  skillName: string;
  category: string;
  studentLevel: number;
  requiredLevel: number;
  gap: number;
  weight: number;
  status: SkillComparisonStatus;
}

export interface JobComparisonResult {
  jobId: string;
  jobTitle: string;
  companyName: string;
  overallMatchPercentage: number;
  axes: RadarSkillAxis[];
  strongestSkills: RadarSkillAxis[];
  missingSkills: RadarSkillAxis[];
  improvementAreas: RadarSkillAxis[];
}

export function computeSkillComparison(
  job: {
    id: string;
    title: string;
    employer: { companyName: string };
    requiredSkills: Array<{
      skillId: string;
      requiredLevel: number;
      weight: number;
      skill: { id: string; name: string; category: string };
    }>;
  },
  verifiedSkills: Array<{
    skillId: string;
    proficiencyLevel: number;
    verificationStatus: string;
  }>
): JobComparisonResult {
  const skillMap = new Map<string, number>();
  for (const vs of verifiedSkills) {
    if (vs.verificationStatus === "VERIFIED") {
      skillMap.set(vs.skillId, vs.proficiencyLevel);
    }
  }

  let totalWeight = 0;
  let weightedScoreSum = 0;

  const axes: RadarSkillAxis[] = job.requiredSkills.map((req) => {
    const studentLevel = Number((skillMap.get(req.skillId) ?? 0).toFixed(1));
    const requiredLevel = Number(req.requiredLevel.toFixed(1));
    const gap = Number(Math.max(0, requiredLevel - studentLevel).toFixed(1));

    let status: SkillComparisonStatus = "Meets Requirement";
    if (studentLevel === 0) {
      status = "Not Assessed";
    } else if (studentLevel < requiredLevel) {
      status = "Needs Improvement";
    }

    const ratio = requiredLevel > 0 ? Math.min(1, studentLevel / requiredLevel) : 1;
    const w = req.weight > 0 ? req.weight : 1;
    totalWeight += w;
    weightedScoreSum += ratio * w;

    return {
      skillId: req.skillId,
      skillName: req.skill.name,
      category: req.skill.category,
      studentLevel,
      requiredLevel,
      gap,
      weight: w,
      status,
    };
  });

  const overallMatchPercentage =
    totalWeight > 0 ? Math.round((weightedScoreSum / totalWeight) * 100) : 0;

  const strongestSkills = axes
    .filter((a) => a.status === "Meets Requirement")
    .sort((a, b) => b.studentLevel - a.studentLevel);

  const missingSkills = axes.filter((a) => a.status === "Not Assessed");

  const improvementAreas = axes
    .filter((a) => a.status === "Needs Improvement")
    .sort((a, b) => b.gap - a.gap);

  return {
    jobId: job.id,
    jobTitle: job.title,
    companyName: job.employer.companyName,
    overallMatchPercentage,
    axes,
    strongestSkills,
    missingSkills,
    improvementAreas,
  };
}

export async function compareStudentToJob(studentUserId: string, jobId: string) {
  const [job, verifiedSkills] = await Promise.all([
    prisma.job.findUnique({
      where: { id: jobId },
      include: {
        employer: { select: { companyName: true } },
        requiredSkills: {
          include: { skill: { select: { id: true, name: true, category: true } } },
        },
      },
    }),
    prisma.verifiedSkill.findMany({
      where: { userId: studentUserId },
      select: { skillId: true, proficiencyLevel: true, verificationStatus: true },
    }),
  ]);

  if (!job) return null;
  return computeSkillComparison(job, verifiedSkills);
}
