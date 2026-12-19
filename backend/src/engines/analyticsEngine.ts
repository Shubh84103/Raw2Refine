import { prisma } from "../lib/prisma";

export async function getInstitutionAnalytics(institutionId?: string) {
  const institution = institutionId
    ? await prisma.institutionProfile.findUnique({
        where: { id: institutionId },
        include: { departments: true },
      })
    : await prisma.institutionProfile.findFirst({
        include: { departments: true },
      });

  if (!institution) return null;

  const [
    students,
    faculty,
    skills,
    openJobs,
    applications,
    events,
    fdps,
    researchProjects,
    consultancyProjects,
  ] = await Promise.all([
    prisma.studentProfile.findMany({
      where: { institutionId: institution.id },
      include: {
        user: {
          include: {
            verifiedSkills: { include: { skill: true } },
            assessmentAttempts: {
              where: { status: { in: ["COMPLETED", "FLAGGED"] } },
            },
            userBadges: true,
            portfolio: true,
          },
        },
        department: true,
        academicRecord: true,
      },
    }),
    prisma.facultyProfile.findMany({
      where: { institutionId: institution.id },
      include: {
        user: { include: { userBadges: true } },
        department: true,
        fdpParticipations: { include: { fdp: true } },
        researchProjects: true,
        consultancyProjects: true,
      },
    }),
    prisma.skill.findMany({ orderBy: { name: "asc" } }),
    prisma.job.findMany({
      where: { status: "OPEN" },
      include: {
        employer: { select: { companyName: true } },
        requiredSkills: { include: { skill: true } },
      },
    }),
    prisma.application.findMany({
      where: { student: { institutionId: institution.id } },
      include: {
        student: { include: { department: true, user: { select: { name: true } } } },
        job: { select: { title: true, employer: { select: { companyName: true } } } },
      },
    }),
    prisma.event.findMany({
      where: {
        OR: [{ institutionId: institution.id }, { institutionId: null }],
      },
      include: {
        targetSkill: true,
        registrations: true,
      },
      orderBy: { scheduledAt: "desc" },
    }),
    prisma.fDP.findMany({ include: { participations: true } }),
    prisma.researchProject.findMany({
      where: { faculty: { institutionId: institution.id } },
    }),
    prisma.consultancyProject.findMany({
      where: { faculty: { institutionId: institution.id } },
    }),
  ]);

  let totalVerifiedSkillEntries = 0;
  let sumProficiency = 0;
  let studentsWithAssessments = 0;
  let totalPortfolioScore = 0;
  let totalStudentBadges = 0;
  let placementReadyCount = 0;

  const skillTotals = new Map<
    string,
    { sum: number; count: number; name: string; category: string }
  >();
  for (const sk of skills) {
    skillTotals.set(sk.id, {
      sum: 0,
      count: 0,
      name: sk.name,
      category: sk.category,
    });
  }

  const deptStatsMap = new Map<
    string,
    {
      departmentId: string;
      departmentName: string;
      code: string;
      studentCount: number;
      facultyCount: number;
      readyCount: number;
      appliedCount: number;
      shortlistedCount: number;
      selectedCount: number;
      proficiencySum: number;
      proficiencyCount: number;
    }
  >();

  for (const dept of institution.departments) {
    deptStatsMap.set(dept.id, {
      departmentId: dept.id,
      departmentName: dept.name,
      code: dept.code,
      studentCount: 0,
      facultyCount: 0,
      readyCount: 0,
      appliedCount: 0,
      shortlistedCount: 0,
      selectedCount: 0,
      proficiencySum: 0,
      proficiencyCount: 0,
    });
  }

  const studentReadinessList = students.map((st) => {
    const cgpa = st.academicRecord?.currentCgpa ?? 0;
    const verified = st.user.verifiedSkills.filter(
      (vs) => vs.verificationStatus === "VERIFIED"
    );
    const avgProf =
      verified.length > 0
        ? verified.reduce((acc, s) => acc + s.proficiencyLevel, 0) /
          verified.length
        : 0;

    const isReady =
      cgpa >= institution.placementMinCgpa &&
      verified.length >= institution.placementMinSkills &&
      avgProf >= institution.placementMinAvgProficiency;

    if (isReady) placementReadyCount += 1;
    if (st.user.assessmentAttempts.length > 0) studentsWithAssessments += 1;
    totalPortfolioScore += st.user.portfolio?.completenessScore ?? 0;
    totalStudentBadges += st.user.userBadges.length;

    for (const vs of verified) {
      totalVerifiedSkillEntries += 1;
      sumProficiency += vs.proficiencyLevel;
      const entry = skillTotals.get(vs.skillId);
      if (entry) {
        entry.sum += vs.proficiencyLevel;
        entry.count += 1;
      }
    }

    const ds = deptStatsMap.get(st.departmentId);
    if (ds) {
      ds.studentCount += 1;
      if (isReady) ds.readyCount += 1;
      ds.proficiencySum += avgProf;
      if (verified.length > 0) ds.proficiencyCount += 1;
    }

    return {
      studentId: st.id,
      userId: st.userId,
      name: st.user.name,
      department: st.department.name,
      cgpa,
      verifiedSkillCount: verified.length,
      avgProficiency: Number(avgProf.toFixed(2)),
      badgeCount: st.user.userBadges.length,
      isPlacementReady: isReady,
    };
  });

  for (const f of faculty) {
    const ds = deptStatsMap.get(f.departmentId);
    if (ds) ds.facultyCount += 1;
  }

  const appliedStudentIds = new Set<string>();
  const shortlistedStudentIds = new Set<string>();
  const selectedStudentIds = new Set<string>();

  for (const app of applications) {
    appliedStudentIds.add(app.studentId);
    const ds = deptStatsMap.get(app.student.departmentId);
    if (ds) ds.appliedCount += 1;

    if (["SHORTLISTED", "INTERVIEW", "SELECTED"].includes(app.status)) {
      shortlistedStudentIds.add(app.studentId);
      if (ds) ds.shortlistedCount += 1;
    }
    if (app.status === "SELECTED") {
      selectedStudentIds.add(app.studentId);
      if (ds) ds.selectedCount += 1;
    }
  }

  const demandMap = new Map<
    string,
    {
      skillId: string;
      skillName: string;
      category: string;
      jobCount: number;
      avgRequiredLevel: number;
      reqSum: number;
      studentAvgLevel: number;
      gap: number;
    }
  >();

  for (const job of openJobs) {
    for (const req of job.requiredSkills) {
      const existing = demandMap.get(req.skillId) ?? {
        skillId: req.skillId,
        skillName: req.skill.name,
        category: req.skill.category,
        jobCount: 0,
        avgRequiredLevel: 0,
        reqSum: 0,
        studentAvgLevel: 0,
        gap: 0,
      };
      existing.jobCount += 1;
      existing.reqSum += req.requiredLevel;
      demandMap.set(req.skillId, existing);
    }
  }

  const industryDemandAndGaps = Array.from(demandMap.values())
    .map((d) => {
      const avgRequiredLevel = Number((d.reqSum / d.jobCount).toFixed(1));
      const stStat = skillTotals.get(d.skillId);
      const studentAvgLevel =
        students.length > 0 && stStat
          ? Number((stStat.sum / students.length).toFixed(1))
          : 0;
      const gap = Number(
        Math.max(0, avgRequiredLevel - studentAvgLevel).toFixed(1)
      );
      return {
        skillId: d.skillId,
        skillName: d.skillName,
        category: d.category,
        jobCount: d.jobCount,
        avgRequiredLevel,
        studentAvgLevel,
        gap,
      };
    })
    .sort((a, b) => b.gap - a.gap || b.jobCount - a.jobCount);

  const skillDistribution = Array.from(skillTotals.entries()).map(
    ([skillId, data]) => ({
      skillId,
      skillName: data.name,
      category: data.category,
      assessedStudents: data.count,
      avgProficiency:
        data.count > 0 ? Number((data.sum / data.count).toFixed(2)) : 0,
    })
  );

  const fdpCompletedCount = faculty.reduce(
    (sum, f) =>
      sum + f.fdpParticipations.filter((p) => p.status === "COMPLETED").length,
    0
  );
  const fdpTotalRegistrations = faculty.reduce(
    (sum, f) => sum + f.fdpParticipations.length,
    0
  );
  const facultyBadgeCount = faculty.reduce(
    (sum, f) => sum + f.user.userBadges.length,
    0
  );

  const departmentBreakdown = Array.from(deptStatsMap.values()).map((d) => ({
    ...d,
    avgProficiency:
      d.proficiencyCount > 0
        ? Number((d.proficiencySum / d.proficiencyCount).toFixed(2))
        : 0,
  }));

  return {
    institution,
    summary: {
      totalStudents: students.length,
      totalFaculty: faculty.length,
      studentsWithAssessments,
      assessmentParticipationRate:
        students.length > 0
          ? Math.round((studentsWithAssessments / students.length) * 100)
          : 0,
      avgSkillProficiency:
        totalVerifiedSkillEntries > 0
          ? Number((sumProficiency / totalVerifiedSkillEntries).toFixed(2))
          : 0,
      avgPortfolioCompletion:
        students.length > 0
          ? Math.round(totalPortfolioScore / students.length)
          : 0,
      totalStudentBadges,
      placementReadyCount,
      requiresImprovementCount: students.length - placementReadyCount,
      appliedStudentsCount: appliedStudentIds.size,
      shortlistedStudentsCount: shortlistedStudentIds.size,
      selectedStudentsCount: selectedStudentIds.size,
      openJobsCount: openJobs.length,
      fdpCompletedCount,
      fdpTotalRegistrations,
      researchProjectsCount: researchProjects.length,
      consultancyProjectsCount: consultancyProjects.length,
      facultyBadgeCount,
      totalFdpsAvailable: fdps.length,
      eventsCount: events.length,
    },
    departmentBreakdown,
    skillDistribution,
    industryDemandAndGaps,
    studentReadinessList,
    facultyList: faculty.map((f) => ({
      id: f.id,
      userId: f.userId,
      name: f.user.name,
      email: f.user.email,
      department: f.department.name,
      designation: f.designation,
      fdpCount: f.fdpParticipations.length,
      fdpCompleted: f.fdpParticipations.filter((p) => p.status === "COMPLETED")
        .length,
      researchCount: f.researchProjects.length,
      consultancyCount: f.consultancyProjects.length,
      badgeCount: f.user.userBadges.length,
    })),
    events,
  };
}
