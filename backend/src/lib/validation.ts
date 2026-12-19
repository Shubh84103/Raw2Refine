import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const registerSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  password: z.string().min(6).max(100),
  role: z.enum(["STUDENT", "EMPLOYER", "FACULTY", "INSTITUTION"]),
  organizationName: z.string().min(2).max(120).optional(),
  institutionId: z.string().optional(),
  departmentId: z.string().optional(),
});

export const studentProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  phone: z.string().max(30).optional().nullable(),
  city: z.string().max(80).optional().nullable(),
  bio: z.string().max(600).optional().nullable(),
  yearOfStudy: z.coerce.number().int().min(1).max(6).optional(),
  careerInterests: z.array(z.string().min(1)).optional(),
  portfolioPublic: z.boolean().optional(),
  allowEmployerContact: z.boolean().optional(),
  showAcademicMarks: z.boolean().optional(),
  githubUrl: z.string().max(250).optional().nullable(),
  linkedinUrl: z.string().max(250).optional().nullable(),
  institutionId: z.string().optional(),
  departmentId: z.string().optional(),
  academicRecord: z
    .object({
      rollNumber: z.string().max(50).optional().nullable(),
      tenthPercentage: z.coerce.number().min(0).max(100),
      twelfthPercentage: z.coerce.number().min(0).max(100),
      currentCgpa: z.coerce.number().min(0).max(10),
      semester: z.coerce.number().int().min(1).max(12).default(6),
    })
    .optional(),
});

export const employerProfileSchema = z.object({
  companyName: z.string().min(2).max(120),
  industry: z.string().min(2).max(100),
  description: z.string().min(10).max(1500),
  website: z.string().max(250).optional().nullable(),
  location: z.string().min(2).max(120),
  contactEmail: z.string().email(),
  contactPhone: z.string().max(30).optional().nullable(),
});

export const jobCreateSchema = z.object({
  title: z.string().min(3).max(120),
  description: z.string().min(15).max(3000),
  qualifications: z.string().min(5).max(1000),
  jobType: z.enum(["INTERNSHIP", "FULL_TIME", "PLACEMENT"]),
  location: z.string().min(2).max(120),
  salaryRange: z.string().max(100).optional().nullable(),
  experienceReq: z.string().max(100).default("0-1 years"),
  minCgpa: z.coerce.number().min(0).max(10).default(6.5),
  deadline: z.string().min(4),
  status: z.enum(["OPEN", "CLOSED", "DRAFT"]).default("OPEN"),
  requiredSkills: z
    .array(
      z.object({
        skillId: z.string().min(1),
        requiredLevel: z.coerce.number().min(1).max(5),
        weight: z.coerce.number().min(0.5).max(5).default(1),
      })
    )
    .min(1, "At least one required skill benchmark must be specified"),
});

export const applicationCreateSchema = z.object({
  jobId: z.string().min(1),
  coverNote: z.string().max(1500).optional(),
});

export const applicationStatusSchema = z.object({
  status: z.enum([
    "APPLIED",
    "UNDER_REVIEW",
    "SHORTLISTED",
    "INTERVIEW",
    "SELECTED",
    "REJECTED",
  ]),
  employerNotes: z.string().max(1000).optional().nullable(),
});

export const assessmentSubmitSchema = z.object({
  attemptId: z.string().min(1),
  answers: z.array(
    z.object({
      questionId: z.string().min(1),
      submittedAnswer: z.string(),
    })
  ),
});

export const proctoringEventSchema = z.object({
  attemptId: z.string().min(1),
  eventType: z.enum([
    "CAMERA_GRANTED",
    "CAMERA_DENIED",
    "FULLSCREEN_ENTERED",
    "FULLSCREEN_EXIT",
    "TAB_SWITCH",
    "WINDOW_BLUR",
    "WARNING_ISSUED",
    "FLAGGED",
  ]),
  details: z.string().max(500).optional(),
});

export const eventCreateSchema = z.object({
  title: z.string().min(4).max(150),
  type: z.enum(["WORKSHOP", "SEMINAR", "HACKATHON", "INDUSTRIAL_TRAINING"]),
  description: z.string().min(10).max(2000),
  category: z.string().min(2).max(80),
  targetSkillId: z.string().optional().nullable(),
  hostName: z.string().min(2).max(120),
  scheduledAt: z.string().min(4),
  durationHours: z.coerce.number().int().min(1).max(200).default(4),
  venueOrLink: z.string().min(2).max(200),
  capacity: z.coerce.number().int().min(5).max(1000).default(60),
});

export const facultyProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  designation: z.string().min(2).max(100),
  qualifications: z.string().min(2).max(300),
  teachingSubjects: z.array(z.string().min(1)),
  areasOfExpertise: z.array(z.string().min(1)),
  yearsExperience: z.coerce.number().int().min(0).max(60),
  bio: z.string().max(800).optional().nullable(),
});
