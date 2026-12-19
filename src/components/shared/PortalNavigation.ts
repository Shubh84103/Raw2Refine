import type { Role } from "@/types/portal";

export interface NavItem {
  label: string;
  href: string;
  iconName: string;
}

export const ROLE_NAV_ITEMS: Record<Role, NavItem[]> = {
  STUDENT: [
    { label: "Overview", href: "/student", iconName: "LayoutDashboard" },
    { label: "My Profile", href: "/student/profile", iconName: "UserCheck" },
    { label: "Assessments", href: "/student/assessments", iconName: "ClipboardCheck" },
    { label: "Verified Skills", href: "/student/skills", iconName: "Award" },
    { label: "Compare Skills", href: "/student/compare", iconName: "Radar" },
    { label: "My Portfolio", href: "/student/portfolio", iconName: "FolderGit2" },
    { label: "Opportunities", href: "/student/opportunities", iconName: "Briefcase" },
    { label: "Applications", href: "/student/applications", iconName: "FileCheck2" },
    { label: "Achievements & Badges", href: "/student/achievements", iconName: "Trophy" },
    { label: "Learning Recommendations", href: "/student/recommendations", iconName: "BookOpen" },
    { label: "Notifications", href: "/student/notifications", iconName: "Bell" },
    { label: "Settings", href: "/student/settings", iconName: "Settings" },
  ],
  EMPLOYER: [
    { label: "Overview", href: "/employer", iconName: "LayoutDashboard" },
    { label: "Company Profile", href: "/employer/profile", iconName: "Building2" },
    { label: "Job Management", href: "/employer/jobs", iconName: "Briefcase" },
    { label: "Post Opportunities", href: "/employer/post-job", iconName: "PlusCircle" },
    { label: "Skill Requirements", href: "/employer/benchmarks", iconName: "SlidersHorizontal" },
    { label: "Candidate Discovery", href: "/employer/candidates", iconName: "Users" },
    { label: "Applications", href: "/employer/applications", iconName: "FileCheck2" },
    { label: "Shortlisted Candidates", href: "/employer/shortlisted", iconName: "UserCheck" },
    { label: "Analytics", href: "/employer/analytics", iconName: "BarChart3" },
    { label: "Notifications", href: "/employer/notifications", iconName: "Bell" },
    { label: "Settings", href: "/employer/settings", iconName: "Settings" },
  ],
  FACULTY: [
    { label: "Overview", href: "/faculty", iconName: "LayoutDashboard" },
    { label: "Faculty Profile", href: "/faculty/profile", iconName: "UserCheck" },
    { label: "Skill Assessment", href: "/faculty/assessments", iconName: "ClipboardCheck" },
    { label: "FDPs", href: "/faculty/fdps", iconName: "GraduationCap" },
    { label: "Industrial Training", href: "/faculty/training", iconName: "Factory" },
    { label: "Workshops and Events", href: "/faculty/workshops", iconName: "Presentation" },
    { label: "Research Projects", href: "/faculty/research", iconName: "Microscope" },
    { label: "Consultancy", href: "/faculty/consultancy", iconName: "Handshake" },
    { label: "My Portfolio", href: "/faculty/portfolio", iconName: "FolderGit2" },
    { label: "Achievements", href: "/faculty/achievements", iconName: "Trophy" },
    { label: "Notifications", href: "/faculty/notifications", iconName: "Bell" },
  ],
  INSTITUTION: [
    { label: "Overview", href: "/institution", iconName: "LayoutDashboard" },
    { label: "Departments", href: "/institution/departments", iconName: "Layers" },
    { label: "Students", href: "/institution/students", iconName: "GraduationCap" },
    { label: "Faculty", href: "/institution/faculty", iconName: "Users" },
    { label: "Skill Analytics", href: "/institution/skills", iconName: "BarChart3" },
    { label: "Placement Readiness", href: "/institution/placement", iconName: "Target" },
    { label: "Industry Demand", href: "/institution/demand", iconName: "TrendingUp" },
    { label: "FDP and Training", href: "/institution/fdp", iconName: "BookOpen" },
    { label: "Research and Consultancy", href: "/institution/research", iconName: "Microscope" },
    { label: "Reports", href: "/institution/reports", iconName: "FileSpreadsheet" },
    { label: "Settings", href: "/institution/settings", iconName: "Settings" },
  ],
};

export const ROLE_META: Record<
  Role,
  { label: string; subtitle: string; badgeClass: string }
> = {
  STUDENT: {
    label: "Student Portal",
    subtitle: "Assessments, Verified Skills & Placements",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
  },
  EMPLOYER: {
    label: "Employer Portal",
    subtitle: "Benchmarks, Talent Discovery & Hiring",
    badgeClass: "bg-teal-50 text-teal-700 border-teal-200",
  },
  FACULTY: {
    label: "Faculty Portal",
    subtitle: "FDPs, Workshops & Industry Research",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  INSTITUTION: {
    label: "Institution Portal",
    subtitle: "Skill Analytics, Readiness & Governance",
    badgeClass: "bg-slate-100 text-slate-800 border-slate-300",
  },
};
