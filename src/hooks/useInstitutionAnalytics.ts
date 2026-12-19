"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "@/lib/apiClient";

export interface InstitutionAnalyticsData {
  institution: {
    id: string;
    name: string;
    code: string;
    location: string;
    website?: string | null;
    description?: string | null;
    placementMinCgpa: number;
    placementMinSkills: number;
    placementMinAvgProficiency: number;
    departments: Array<{
      id: string;
      name: string;
      code: string;
      headName?: string | null;
    }>;
  };
  summary: {
    totalStudents: number;
    totalFaculty: number;
    studentsWithAssessments: number;
    assessmentParticipationRate: number;
    avgSkillProficiency: number;
    avgPortfolioCompletion: number;
    totalStudentBadges: number;
    placementReadyCount: number;
    requiresImprovementCount: number;
    appliedStudentsCount: number;
    shortlistedStudentsCount: number;
    selectedStudentsCount: number;
    openJobsCount: number;
    fdpCompletedCount: number;
    fdpTotalRegistrations: number;
    researchProjectsCount: number;
    consultancyProjectsCount: number;
    facultyBadgeCount: number;
    totalFdpsAvailable: number;
    eventsCount: number;
  };
  departmentBreakdown: Array<{
    departmentId: string;
    departmentName: string;
    code: string;
    studentCount: number;
    facultyCount: number;
    readyCount: number;
    appliedCount: number;
    shortlistedCount: number;
    selectedCount: number;
    avgProficiency: number;
  }>;
  skillDistribution: Array<{
    skillId: string;
    skillName: string;
    category: string;
    assessedStudents: number;
    avgProficiency: number;
  }>;
  industryDemandAndGaps: Array<{
    skillId: string;
    skillName: string;
    category: string;
    jobCount: number;
    avgRequiredLevel: number;
    studentAvgLevel: number;
    gap: number;
  }>;
  studentReadinessList: Array<{
    studentId: string;
    userId: string;
    name: string;
    department: string;
    cgpa: number;
    verifiedSkillCount: number;
    avgProficiency: number;
    badgeCount: number;
    isPlacementReady: boolean;
  }>;
  facultyList: Array<{
    id: string;
    userId: string;
    name: string;
    email: string;
    department: string;
    designation: string;
    fdpCount: number;
    fdpCompleted: number;
    researchCount: number;
    consultancyCount: number;
    badgeCount: number;
  }>;
  events: Array<{
    id: string;
    title: string;
    type: string;
    hostName: string;
    scheduledAt: string;
    targetSkill?: { name: string } | null;
    registrations: Array<{ id: string; status: string }>;
  }>;
}

export function useInstitutionAnalytics() {
  const [data, setData] = useState<InstitutionAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    const res = await apiFetch("/api/institution/overview");
    if (res.ok) {
      const json = await res.json();
      setData(json.analytics ?? null);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, loading, reload };
}
