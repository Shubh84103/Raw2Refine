export type Role = "STUDENT" | "EMPLOYER" | "FACULTY" | "INSTITUTION";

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

export const PROFICIENCY_LABELS: Record<number, string> = {
  0: "Not Assessed",
  1: "Beginner",
  2: "Basic",
  3: "Intermediate",
  4: "Advanced",
  5: "Expert",
};

export function getProficiencyLabel(level: number): string {
  if (level <= 0) return PROFICIENCY_LABELS[0];
  const rounded = Math.min(5, Math.max(1, Math.round(level)));
  return PROFICIENCY_LABELS[rounded] ?? "Not Assessed";
}

export function getDashboardPathForRole(role: Role): string {
  switch (role) {
    case "STUDENT":
      return "/student";
    case "EMPLOYER":
      return "/employer";
    case "FACULTY":
      return "/faculty";
    case "INSTITUTION":
      return "/institution";
  }
}
