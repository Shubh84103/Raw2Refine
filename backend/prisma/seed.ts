import { Prisma, PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Academia-Industry Collaboration Portal...");

  const existingUsers = await prisma.user.count();
  if (existingUsers > 0) {
    console.log(
      `Database already contains ${existingUsers} user(s); skipping seed to preserve existing records.`
    );
    return;
  }

  const demoPasswordHash = await bcrypt.hash("Demo@1234", 10);

  // 1. Skills (16 industry-relevant skills)
  const skillDefs = [
    { name: "Python", slug: "python", category: "Programming", description: "General-purpose programming, scripting, and data workflows." },
    { name: "React", slug: "react", category: "Web Development", description: "Modern component-based frontend UI engineering." },
    { name: "Node.js", slug: "nodejs", category: "Web Development", description: "Server-side JavaScript runtime and backend services." },
    { name: "SQL", slug: "sql", category: "DBMS and SQL", description: "Relational database querying, schema design, and indexing." },
    { name: "DSA", slug: "dsa", category: "Data Structures & Algorithms", description: "Algorithmic problem solving, trees, graphs, and complexity." },
    { name: "REST APIs", slug: "rest-apis", category: "Web Development", description: "HTTP API architecture, authentication, and integration." },
    { name: "Git", slug: "git", category: "Programming", description: "Version control workflows, branching, and code reviews." },
    { name: "Statistics", slug: "statistics", category: "Artificial Intelligence", description: "Probability, hypothesis testing, and statistical modeling." },
    { name: "Machine Learning", slug: "machine-learning", category: "Artificial Intelligence", description: "Supervised/unsupervised ML pipelines and model evaluation." },
    { name: "Data Visualization", slug: "data-visualization", category: "Artificial Intelligence", description: "Analytical dashboards and visual storytelling." },
    { name: "AWS", slug: "aws", category: "Cloud Computing", description: "Cloud compute, storage, IAM, and managed services." },
    { name: "Linux", slug: "linux", category: "Operating Systems", description: "Shell operations, processes, permissions, and system admin." },
    { name: "Networking", slug: "networking", category: "Computer Networks", description: "TCP/IP, DNS, HTTP, routing, and network security." },
    { name: "Docker", slug: "docker", category: "Cloud Computing", description: "Containerization, images, and reproducible deployments." },
    { name: "CI/CD", slug: "cicd", category: "Cloud Computing", description: "Automated build, test, and deployment pipelines." },
    { name: "Communication", slug: "communication", category: "Communication & Soft Skills", description: "Technical articulation, teamwork, and stakeholder presentation." },
  ];

  const skills: Record<string, { id: string; name: string }> = {};
  for (const sd of skillDefs) {
    const created = await prisma.skill.create({ data: sd });
    skills[sd.slug] = created;
  }

  // 2. Institutions (2) + Departments
  const inst1User = await prisma.user.create({
    data: {
      email: "admin@apex.edu",
      name: "Apex Institute Admin",
      passwordHash: demoPasswordHash,
      role: "INSTITUTION",
      isDemo: true,
    },
  });
  const inst1 = await prisma.institutionProfile.create({
    data: {
      userId: inst1User.id,
      name: "Apex Institute of Technology",
      code: "APEX-BLR",
      location: "Bengaluru, Karnataka",
      website: "https://apex-tech.edu.example",
      description:
        "Autonomous engineering institution focused on industry-aligned curricula, applied AI, and verified student competency.",
      placementMinCgpa: 7.2,
      placementMinSkills: 3,
      placementMinAvgProficiency: 2.8,
    },
  });

  const deptCSE = await prisma.department.create({
    data: { institutionId: inst1.id, name: "Computer Science & Engineering", code: "CSE", headName: "Dr. Meera Nair" },
  });
  const deptAIDS = await prisma.department.create({
    data: { institutionId: inst1.id, name: "Artificial Intelligence & Data Science", code: "AIDS", headName: "Dr. Ananya Sharma" },
  });
  const deptIT = await prisma.department.create({
    data: { institutionId: inst1.id, name: "Information Technology", code: "IT", headName: "Prof. Rajesh Iyer" },
  });

  const inst2User = await prisma.user.create({
    data: {
      email: "admin@horizon.edu",
      name: "Horizon University Admin",
      passwordHash: demoPasswordHash,
      role: "INSTITUTION",
      isDemo: true,
    },
  });
  const inst2 = await prisma.institutionProfile.create({
    data: {
      userId: inst2User.id,
      name: "Horizon Engineering University",
      code: "HORIZON-PUN",
      location: "Pune, Maharashtra",
      website: "https://horizon-eng.edu.example",
      description: "Research-led engineering university partnering with cloud and SaaS leaders.",
      placementMinCgpa: 7.0,
      placementMinSkills: 3,
      placementMinAvgProficiency: 2.5,
    },
  });
  const deptHCE = await prisma.department.create({
    data: { institutionId: inst2.id, name: "Computer Engineering", code: "CE", headName: "Prof. Vikram Deshmukh" },
  });
  const deptHCS = await prisma.department.create({
    data: { institutionId: inst2.id, name: "Cloud & Distributed Systems", code: "CDS", headName: "Dr. Kavita Rao" },
  });

  // 3. Employers (3)
  const emp1User = await prisma.user.create({
    data: { email: "hr@technova.io", name: "Rohan Kulkarni (TechNova)", passwordHash: demoPasswordHash, role: "EMPLOYER", isDemo: true },
  });
  const emp1 = await prisma.employerProfile.create({
    data: {
      userId: emp1User.id,
      companyName: "TechNova Solutions",
      industry: "Enterprise SaaS & FinTech",
      description: "High-growth SaaS engineering company building resilient full-stack cloud platforms.",
      website: "https://technova.io.example",
      location: "Bengaluru, India",
      contactEmail: "hr@technova.io",
      contactPhone: "+91-80-4100-2200",
      verified: true,
    },
  });

  const emp2User = await prisma.user.create({
    data: { email: "talent@cloudsphere.io", name: "Neha Kapoor (CloudSphere)", passwordHash: demoPasswordHash, role: "EMPLOYER", isDemo: true },
  });
  const emp2 = await prisma.employerProfile.create({
    data: {
      userId: emp2User.id,
      companyName: "CloudSphere Technologies",
      industry: "Cloud Infrastructure & DevOps",
      description: "Cloud-native infrastructure and Kubernetes automation provider.",
      website: "https://cloudsphere.io.example",
      location: "Hyderabad, India",
      contactEmail: "talent@cloudsphere.io",
      contactPhone: "+91-40-3300-8811",
      verified: true,
    },
  });

  const emp3User = await prisma.user.create({
    data: { email: "recruiting@databridge.ai", name: "Siddharth Verma (DataBridge)", passwordHash: demoPasswordHash, role: "EMPLOYER", isDemo: true },
  });
  const emp3 = await prisma.employerProfile.create({
    data: {
      userId: emp3User.id,
      companyName: "DataBridge Analytics",
      industry: "AI & Applied Machine Learning",
      description: "Applied ML and predictive analytics studio serving healthcare and supply-chain enterprises.",
      website: "https://databridge.ai.example",
      location: "Bengaluru / Remote",
      contactEmail: "recruiting@databridge.ai",
      contactPhone: "+91-80-5590-1010",
      verified: true,
    },
  });

  // 4. Faculty (5)
  const facultySpecs = [
    { email: "ananya.sharma@apex.edu", name: "Dr. Ananya Sharma", instId: inst1.id, deptId: deptAIDS.id, designation: "Associate Professor", qualifications: "Ph.D. in Machine Learning, IISc", teachingSubjects: ["Machine Learning", "Deep Learning", "Python Programming"], areasOfExpertise: ["Applied AI", "NLP", "Data Pipelines"], yearsExperience: 9, isDemo: true },
    { email: "rajesh.iyer@apex.edu", name: "Prof. Rajesh Iyer", instId: inst1.id, deptId: deptIT.id, designation: "Assistant Professor", qualifications: "M.Tech Cloud Systems, NIT Surathkal", teachingSubjects: ["Cloud Computing", "Operating Systems", "Computer Networks"], areasOfExpertise: ["AWS", "Docker", "DevOps"], yearsExperience: 7, isDemo: false },
    { email: "meera.nair@apex.edu", name: "Dr. Meera Nair", instId: inst1.id, deptId: deptCSE.id, designation: "Professor & HOD", qualifications: "Ph.D. Computer Science, IIT Madras", teachingSubjects: ["Data Structures & Algorithms", "Database Management Systems"], areasOfExpertise: ["Algorithms", "Distributed Databases"], yearsExperience: 14, isDemo: false },
    { email: "vikram@horizon.edu", name: "Prof. Vikram Deshmukh", instId: inst2.id, deptId: deptHCE.id, designation: "Associate Professor", qualifications: "M.E. Software Engineering", teachingSubjects: ["Web Technologies", "Software Architecture"], areasOfExpertise: ["React", "Node.js", "REST APIs"], yearsExperience: 8, isDemo: false },
    { email: "kavita.rao@horizon.edu", name: "Dr. Kavita Rao", instId: inst2.id, deptId: deptHCS.id, designation: "Professor", qualifications: "Ph.D. Organizational Communication", teachingSubjects: ["Technical Communication", "Engineering Leadership"], areasOfExpertise: ["Soft Skills", "Industry Readiness"], yearsExperience: 11, isDemo: false },
  ];

  const facultyProfiles = [];
  for (const f of facultySpecs) {
    const u = await prisma.user.create({
      data: { email: f.email, name: f.name, passwordHash: demoPasswordHash, role: "FACULTY", isDemo: f.isDemo },
    });
    const fp = await prisma.facultyProfile.create({
      data: {
        userId: u.id,
        institutionId: f.instId,
        departmentId: f.deptId,
        designation: f.designation,
        qualifications: f.qualifications,
        teachingSubjects: f.teachingSubjects,
        areasOfExpertise: f.areasOfExpertise,
        yearsExperience: f.yearsExperience,
        bio: `${f.designation} specializing in ${f.areasOfExpertise.join(", ")}.`,
      },
    });
    await prisma.portfolio.create({
      data: { userId: u.id, headline: `${f.name} — ${f.designation}`, summary: `Faculty portfolio synced with FDPs, industrial training, and research.`, completenessScore: 72 },
    });
    facultyProfiles.push({ user: u, profile: fp });
  }

  // 5. Students (10)
  const studentSpecs = [
    {
      email: "aarav.mehta@apex.edu", name: "Aarav Mehta", instId: inst1.id, deptId: deptCSE.id, year: 4, cgpa: 8.7, tenth: 92.4, twelfth: 90.8, city: "Bengaluru", isDemo: true,
      interests: ["Full-Stack Engineering", "Applied Machine Learning", "Backend Systems"],
      skills: [
        { slug: "react", level: 4.3, latest: 88, count: 2 },
        { slug: "nodejs", level: 3.9, latest: 82, count: 2 },
        { slug: "sql", level: 4.1, latest: 86, count: 2 },
        { slug: "dsa", level: 3.8, latest: 80, count: 1 },
        { slug: "rest-apis", level: 3.6, latest: 78, count: 1 },
        { slug: "git", level: 4.0, latest: 84, count: 1 },
        { slug: "python", level: 2.6, latest: 62, count: 1 },
        { slug: "communication", level: 4.0, latest: 85, count: 1 },
      ],
    },
    {
      email: "priya.nair@apex.edu", name: "Priya Nair", instId: inst1.id, deptId: deptAIDS.id, year: 4, cgpa: 9.1, tenth: 95.0, twelfth: 93.2, city: "Bengaluru", isDemo: false,
      interests: ["Data Science", "Machine Learning"],
      skills: [
        { slug: "python", level: 4.6, latest: 93, count: 2 },
        { slug: "machine-learning", level: 4.2, latest: 86, count: 2 },
        { slug: "statistics", level: 4.0, latest: 82, count: 1 },
        { slug: "sql", level: 3.8, latest: 79, count: 1 },
        { slug: "data-visualization", level: 3.7, latest: 78, count: 1 },
      ],
    },
    {
      email: "kabir.singh@apex.edu", name: "Kabir Singh", instId: inst1.id, deptId: deptIT.id, year: 4, cgpa: 8.2, tenth: 88.0, twelfth: 86.5, city: "Mysuru", isDemo: false,
      interests: ["Cloud Engineering", "DevOps"],
      skills: [
        { slug: "aws", level: 4.1, latest: 84, count: 2 },
        { slug: "linux", level: 4.3, latest: 88, count: 2 },
        { slug: "docker", level: 3.9, latest: 82, count: 1 },
        { slug: "networking", level: 3.6, latest: 75, count: 1 },
        { slug: "cicd", level: 3.5, latest: 74, count: 1 },
      ],
    },
    {
      email: "diya.patel@apex.edu", name: "Diya Patel", instId: inst1.id, deptId: deptCSE.id, year: 3, cgpa: 8.5, tenth: 91.0, twelfth: 89.0, city: "Ahmedabad", isDemo: false,
      interests: ["Backend Development", "Databases"],
      skills: [
        { slug: "nodejs", level: 4.2, latest: 86, count: 2 },
        { slug: "sql", level: 4.4, latest: 90, count: 2 },
        { slug: "dsa", level: 4.0, latest: 83, count: 2 },
        { slug: "rest-apis", level: 4.0, latest: 82, count: 1 },
        { slug: "docker", level: 3.1, latest: 68, count: 1 },
      ],
    },
    {
      email: "rohan.das@apex.edu", name: "Rohan Das", instId: inst1.id, deptId: deptAIDS.id, year: 3, cgpa: 7.6, tenth: 84.5, twelfth: 81.0, city: "Kolkata", isDemo: false,
      interests: ["AI Engineering", "Python"],
      skills: [
        { slug: "python", level: 3.2, latest: 70, count: 1 },
        { slug: "sql", level: 2.8, latest: 64, count: 1 },
        { slug: "dsa", level: 2.5, latest: 58, count: 1 },
      ],
    },
    {
      email: "sneha.reddy@apex.edu", name: "Sneha Reddy", instId: inst1.id, deptId: deptCSE.id, year: 4, cgpa: 8.9, tenth: 94.0, twelfth: 92.5, city: "Hyderabad", isDemo: false,
      interests: ["Full-Stack", "Cloud"],
      skills: [
        { slug: "react", level: 4.1, latest: 84, count: 2 },
        { slug: "nodejs", level: 3.7, latest: 78, count: 1 },
        { slug: "sql", level: 3.9, latest: 80, count: 1 },
        { slug: "aws", level: 3.4, latest: 72, count: 1 },
        { slug: "dsa", level: 3.8, latest: 79, count: 1 },
      ],
    },
    {
      email: "arjun.menon@apex.edu", name: "Arjun Menon", instId: inst1.id, deptId: deptIT.id, year: 3, cgpa: 7.1, tenth: 80.2, twelfth: 78.4, city: "Kochi", isDemo: false,
      interests: ["Web Development"],
      skills: [
        { slug: "react", level: 2.9, latest: 65, count: 1 },
        { slug: "git", level: 3.1, latest: 68, count: 1 },
      ],
    },
    {
      email: "ishita.joshi@apex.edu", name: "Ishita Joshi", instId: inst1.id, deptId: deptAIDS.id, year: 4, cgpa: 8.4, tenth: 90.2, twelfth: 88.8, city: "Jaipur", isDemo: false,
      interests: ["Data Analytics", "MLOps"],
      skills: [
        { slug: "python", level: 3.8, latest: 80, count: 2 },
        { slug: "statistics", level: 3.5, latest: 74, count: 1 },
        { slug: "data-visualization", level: 4.0, latest: 84, count: 1 },
        { slug: "sql", level: 3.6, latest: 76, count: 1 },
      ],
    },
    {
      email: "varun.kulkarni@horizon.edu", name: "Varun Kulkarni", instId: inst2.id, deptId: deptHCE.id, year: 4, cgpa: 8.6, tenth: 91.5, twelfth: 89.2, city: "Pune", isDemo: false,
      interests: ["Full-Stack", "DSA"],
      skills: [
        { slug: "react", level: 4.0, latest: 83, count: 1 },
        { slug: "nodejs", level: 3.8, latest: 80, count: 1 },
        { slug: "dsa", level: 4.1, latest: 85, count: 2 },
        { slug: "rest-apis", level: 3.7, latest: 77, count: 1 },
      ],
    },
    {
      email: "tanvi.bhat@horizon.edu", name: "Tanvi Bhat", instId: inst2.id, deptId: deptHCS.id, year: 3, cgpa: 7.9, tenth: 86.0, twelfth: 84.5, city: "Pune", isDemo: false,
      interests: ["Cloud Security", "Networking"],
      skills: [
        { slug: "linux", level: 3.7, latest: 78, count: 1 },
        { slug: "networking", level: 3.8, latest: 79, count: 1 },
        { slug: "aws", level: 3.2, latest: 70, count: 1 },
      ],
    },
  ];

  const students: Array<{ userId: string; studentId: string; name: string; email: string }> = [];
  for (let idx = 0; idx < studentSpecs.length; idx++) {
    const s = studentSpecs[idx];
    const u = await prisma.user.create({
      data: { email: s.email, name: s.name, passwordHash: demoPasswordHash, role: "STUDENT", isDemo: s.isDemo },
    });
    const sp = await prisma.studentProfile.create({
      data: {
        userId: u.id,
        institutionId: s.instId,
        departmentId: s.deptId,
        yearOfStudy: s.year,
        city: s.city,
        phone: `+91-98765-0010${idx}`,
        bio: `Final-year engineering student passionate about ${s.interests.join(" and ")}.`,
        careerInterests: s.interests,
        githubUrl: `https://github.com/${s.email.split("@")[0].replace(".", "-")}`,
        linkedinUrl: `https://linkedin.com/in/${s.email.split("@")[0].replace(".", "-")}`,
      },
    });
    await prisma.academicRecord.create({
      data: {
        studentId: sp.id,
        rollNumber: `APX2023${String(idx + 1).padStart(3, "0")}`,
        tenthPercentage: s.tenth,
        twelfthPercentage: s.twelfth,
        currentCgpa: s.cgpa,
        semester: s.year * 2,
        verifiedByInstitution: true,
      },
    });
    await prisma.portfolio.create({
      data: {
        userId: u.id,
        headline: `${s.name} — ${s.interests[0]} Candidate`,
        summary: `Verified skill portfolio backed by platform assessments and institutionally tracked workshops.`,
        completenessScore: 68 + Math.min(25, s.skills.length * 3),
      },
    });

    for (const sk of s.skills) {
      await prisma.verifiedSkill.create({
        data: {
          userId: u.id,
          skillId: skills[sk.slug].id,
          proficiencyLevel: sk.level,
          latestScore: sk.latest,
          averageScore: sk.latest - 2,
          assessmentCount: sk.count,
          verificationStatus: "VERIFIED",
          lastAssessedAt: new Date(Date.now() - 86400000 * (idx + 2)),
          progressHistory: [
            {
              attemptId: `seed-${idx}-${sk.slug}`,
              assessmentTitle: `${skills[sk.slug].name} Assessment`,
              score: sk.latest,
              difficulty: "INTERMEDIATE",
              date: new Date(Date.now() - 86400000 * (idx + 2)).toISOString(),
            },
          ],
        },
      });
    }

    students.push({ userId: u.id, studentId: sp.id, name: s.name, email: s.email });
  }

  // 6. Assessments & Questions across ALL 9 categories
  interface QuestionSeed {
    prompt: string;
    type: "MCQ" | "CODING";
    options?: string[];
    correctAnswer: string;
    starterCode?: string;
    testCases?: Prisma.InputJsonValue;
    topic: string;
    weight: number;
  }

  interface AssessmentSeed {
    title: string;
    slug: string;
    category: string;
    difficulty: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
    description: string;
    durationMinutes: number;
    isCodingPractical: boolean;
    skillSlug: string;
    questions: QuestionSeed[];
  }

  const assessmentConfigs: AssessmentSeed[] = [
    {
      title: "Python Programming & Problem Solving",
      slug: "python-programming-core",
      category: "Programming",
      difficulty: "INTERMEDIATE" as const,
      description: "Evaluate Python fundamentals, data structures, generators, and algorithmic thinking.",
      durationMinutes: 20,
      isCodingPractical: true,
      skillSlug: "python",
      questions: [
        {
          prompt: "What is the time complexity of checking membership (`x in my_set`) in a Python `set` on average?",
          type: "MCQ" as const,
          options: ["O(1)", "O(log n)", "O(n)", "O(n log n)"],
          correctAnswer: "O(1)",
          topic: "Data Structures",
          weight: 20,
        },
        {
          prompt: "Which keyword creates a generator function in Python that pauses execution and yields values lazily?",
          type: "MCQ" as const,
          options: ["return", "yield", "async", "defer"],
          correctAnswer: "yield",
          topic: "Language Mechanics",
          weight: 20,
        },
        {
          prompt: "What is the output of `[x**2 for x in range(4) if x % 2 == 0]`?",
          type: "MCQ" as const,
          options: ["[0, 4]", "[0, 1, 4, 9]", "[2, 4]", "[0, 2]"],
          correctAnswer: "[0, 4]",
          topic: "Comprehensions",
          weight: 20,
        },
        {
          prompt: "Practical Coding (JS Runner): Implement `countFrequency(arr)` returning an object mapping each string in `arr` to its occurrence count.",
          type: "CODING" as const,
          starterCode: "function countFrequency(arr) {\n  // Return frequency map object\n  const map = {};\n  for (const item of arr) {\n    map[item] = (map[item] || 0) + 1;\n  }\n  return map;\n}",
          correctAnswer: "countFrequency",
          testCases: {
            functionName: "countFrequency",
            cases: [
              { input: [["ml", "ai", "ml"]], expected: { ml: 2, ai: 1 } },
              { input: [["sql"]], expected: { sql: 1 } },
            ],
          },
          topic: "Applied Problem Solving",
          weight: 40,
        },
      ],
    },
    {
      title: "DSA Core & Coding Challenge",
      slug: "dsa-core-coding",
      category: "Data Structures and Algorithms",
      difficulty: "ADVANCED" as const,
      description: "Test mastery of arrays, hash maps, trees, time complexity, and live coding execution.",
      durationMinutes: 25,
      isCodingPractical: true,
      skillSlug: "dsa",
      questions: [
        {
          prompt: "Which traversal of a Binary Search Tree yields elements in sorted ascending order?",
          type: "MCQ" as const,
          options: ["Preorder", "Inorder", "Postorder", "Level-order"],
          correctAnswer: "Inorder",
          topic: "Trees",
          weight: 20,
        },
        {
          prompt: "What is the worst-case time complexity of QuickSort when the pivot is consistently the smallest element?",
          type: "MCQ" as const,
          options: ["O(n log n)", "O(n)", "O(n^2)", "O(log n)"],
          correctAnswer: "O(n^2)",
          topic: "Sorting & Complexity",
          weight: 20,
        },
        {
          prompt: "Which data structure is used by Breadth-First Search (BFS) on a graph?",
          type: "MCQ" as const,
          options: ["Stack", "Queue", "Min-Heap", "Trie"],
          correctAnswer: "Queue",
          topic: "Graphs",
          weight: 20,
        },
        {
          prompt: "Coding Challenge: Implement `twoSumSorted(nums, target)` that takes a sorted array `nums` and returns the 0-based indices `[i, j]` of two numbers summing to `target`.",
          type: "CODING" as const,
          starterCode: "function twoSumSorted(nums, target) {\n  let l = 0, r = nums.length - 1;\n  while (l < r) {\n    const sum = nums[l] + nums[r];\n    if (sum === target) return [l, r];\n    if (sum < target) l++;\n    else r--;\n  }\n  return [];\n}",
          correctAnswer: "twoSumSorted",
          testCases: {
            functionName: "twoSumSorted",
            cases: [
              { input: [[2, 7, 11, 15], 9], expected: [0, 1] },
              { input: [[1, 3, 4, 8], 11], expected: [1, 3] },
            ],
          },
          topic: "Two Pointers",
          weight: 40,
        },
      ],
    },
    {
      title: "Relational Databases & SQL Mastery",
      slug: "dbms-sql-mastery",
      category: "DBMS and SQL",
      difficulty: "INTERMEDIATE" as const,
      description: "Covers ACID properties, normalization, indexing, joins, and aggregation queries.",
      durationMinutes: 20,
      isCodingPractical: true,
      skillSlug: "sql",
      questions: [
        {
          prompt: "Which SQL clause filters groups created by `GROUP BY`?",
          type: "MCQ" as const,
          options: ["WHERE", "HAVING", "ORDER BY", "DISTINCT"],
          correctAnswer: "HAVING",
          topic: "SQL Querying",
          weight: 25,
        },
        {
          prompt: "What does the 'I' in ACID database transactions stand for?",
          type: "MCQ" as const,
          options: ["Integrity", "Isolation", "Indexing", "Idempotency"],
          correctAnswer: "Isolation",
          topic: "Transactions",
          weight: 25,
        },
        {
          prompt: "Which normal form removes transitive dependencies between non-key attributes?",
          type: "MCQ" as const,
          options: ["1NF", "2NF", "3NF", "UNF"],
          correctAnswer: "3NF",
          topic: "Normalization",
          weight: 25,
        },
        {
          prompt: "Practical SQL Query: Write a SQL query selecting `department_id` and `COUNT(*)` from `students` grouped by `department_id`.",
          type: "CODING" as const,
          starterCode: "SELECT department_id, COUNT(*) AS total\nFROM students\nGROUP BY department_id;",
          correctAnswer: "select|department_id|count|from students|group by",
          topic: "SQL Aggregation",
          weight: 25,
        },
      ],
    },
    {
      title: "Full-Stack React & REST APIs",
      slug: "web-react-rest",
      category: "Web Development",
      difficulty: "ADVANCED" as const,
      description: "Modern React hooks, state lifecycle, HTTP semantics, and REST API design.",
      durationMinutes: 20,
      isCodingPractical: false,
      skillSlug: "react",
      questions: [
        {
          prompt: "Which React hook is primarily used to synchronize a component with an external system or API?",
          type: "MCQ" as const,
          options: ["useState", "useEffect", "useReducer", "useId"],
          correctAnswer: "useEffect",
          topic: "React Hooks",
          weight: 25,
        },
        {
          prompt: "Which HTTP status code indicates a resource was successfully created?",
          type: "MCQ" as const,
          options: ["200 OK", "201 Created", "204 No Content", "304 Not Modified"],
          correctAnswer: "201 Created",
          topic: "REST Architecture",
          weight: 25,
        },
        {
          prompt: "In React lists, why should stable unique `key` props be used instead of array indices when items reorder?",
          type: "MCQ" as const,
          options: [
            "To help reconciliation match DOM nodes & preserve state",
            "To disable strict mode warnings only",
            "To speed up CSS compilation",
            "To bypass Virtual DOM",
          ],
          correctAnswer: "To help reconciliation match DOM nodes & preserve state",
          topic: "Reconciliation",
          weight: 25,
        },
        {
          prompt: "Which HTTP method is idempotent and replaces an entire existing resource?",
          type: "MCQ" as const,
          options: ["POST", "PUT", "CONNECT", "TRACE"],
          correctAnswer: "PUT",
          topic: "REST Architecture",
          weight: 25,
        },
      ],
    },
    {
      title: "Machine Learning & AI Foundations",
      slug: "ml-ai-foundations",
      category: "Artificial Intelligence",
      difficulty: "ADVANCED" as const,
      description: "Supervised learning, overfitting mitigation, validation metrics, and model evaluation.",
      durationMinutes: 20,
      isCodingPractical: true,
      skillSlug: "machine-learning",
      questions: [
        {
          prompt: "Which metric is most informative when evaluating a binary classifier on a highly imbalanced fraud dataset?",
          type: "MCQ" as const,
          options: ["Raw Accuracy", "F1-Score / PR-AUC", "Mean Squared Error", "R-Squared"],
          correctAnswer: "F1-Score / PR-AUC",
          topic: "Model Evaluation",
          weight: 25,
        },
        {
          prompt: "What does L2 (Ridge) regularization primarily prevent in linear/neural models?",
          type: "MCQ" as const,
          options: ["Underfitting", "Overfitting via large weights", "Data leakage", "Missing labels"],
          correctAnswer: "Overfitting via large weights",
          topic: "Regularization",
          weight: 25,
        },
        {
          prompt: "Why do we split data into training, validation, and held-out test sets?",
          type: "MCQ" as const,
          options: [
            "To tune hyperparameters without leaking test performance",
            "To increase dataset size threefold",
            "To eliminate feature scaling",
            "To convert unsupervised tasks to supervised",
          ],
          correctAnswer: "To tune hyperparameters without leaking test performance",
          topic: "Validation Strategy",
          weight: 25,
        },
        {
          prompt: "Coding Evaluation: Implement `accuracy(yTrue, yPred)` returning the classification accuracy rounded to 2 decimals (e.g. `0.75`).",
          type: "CODING" as const,
          starterCode: "function accuracy(yTrue, yPred) {\n  let correct = 0;\n  for (let i = 0; i < yTrue.length; i++) {\n    if (yTrue[i] === yPred[i]) correct++;\n  }\n  return Number((correct / yTrue.length).toFixed(2));\n}",
          correctAnswer: "accuracy",
          testCases: {
            functionName: "accuracy",
            cases: [
              { input: [[1, 0, 1, 1], [1, 0, 0, 1]], expected: 0.75 },
              { input: [[1, 1], [1, 1]], expected: 1 },
            ],
          },
          topic: "ML Metrics Implementation",
          weight: 25,
        },
      ],
    },
    {
      title: "Cloud Architecture, AWS & Docker",
      slug: "cloud-aws-docker",
      category: "Cloud Computing",
      difficulty: "INTERMEDIATE" as const,
      description: "IAM least privilege, VPC basics, containerization, and cloud deployment.",
      durationMinutes: 15,
      isCodingPractical: false,
      skillSlug: "aws",
      questions: [
        {
          prompt: "Which AWS service manages fine-grained permissions and roles for cloud resources?",
          type: "MCQ" as const,
          options: ["AWS IAM", "Amazon S3", "AWS CloudFront", "Amazon Route53"],
          correctAnswer: "AWS IAM",
          topic: "Cloud Security",
          weight: 34,
        },
        {
          prompt: "In Docker, which file defines instructions to build a container image?",
          type: "MCQ" as const,
          options: ["Dockerfile", "package.lock", "nginx.conf", "kube.yaml"],
          correctAnswer: "Dockerfile",
          topic: "Containers",
          weight: 33,
        },
        {
          prompt: "What is the key benefit of Multi-AZ deployment for a production database?",
          type: "MCQ" as const,
          options: [
            "High availability and automated failover across availability zones",
            "Automatic SQL query optimization",
            "Zero network latency worldwide",
            "Free storage tier expansion",
          ],
          correctAnswer: "High availability and automated failover across availability zones",
          topic: "Resilience",
          weight: 33,
        },
      ],
    },
    {
      title: "Computer Networks & Protocols",
      slug: "computer-networks-core",
      category: "Computer Networks",
      difficulty: "INTERMEDIATE" as const,
      description: "OSI/TCP-IP layers, DNS resolution, TLS handshakes, and subnetting.",
      durationMinutes: 15,
      isCodingPractical: false,
      skillSlug: "networking",
      questions: [
        {
          prompt: "Which protocol provides reliable, ordered, congestion-controlled byte delivery?",
          type: "MCQ" as const,
          options: ["UDP", "TCP", "ICMP", "ARP"],
          correctAnswer: "TCP",
          topic: "Transport Layer",
          weight: 34,
        },
        {
          prompt: "What is the default port for HTTPS traffic?",
          type: "MCQ" as const,
          options: ["22", "80", "443", "5432"],
          correctAnswer: "443",
          topic: "Application Protocols",
          weight: 33,
        },
        {
          prompt: "What does DNS resolve?",
          type: "MCQ" as const,
          options: [
            "Human-readable domain names to IP addresses",
            "MAC addresses to CPU cycles",
            "SQL queries to JSON",
            "TLS certificates to passwords",
          ],
          correctAnswer: "Human-readable domain names to IP addresses",
          topic: "DNS",
          weight: 33,
        },
      ],
    },
    {
      title: "Operating Systems & Linux Internals",
      slug: "os-linux-internals",
      category: "Operating Systems",
      difficulty: "INTERMEDIATE" as const,
      description: "Processes vs threads, scheduling, virtual memory, and Linux permissions.",
      durationMinutes: 15,
      isCodingPractical: false,
      skillSlug: "linux",
      questions: [
        {
          prompt: "What do threads within the same process share?",
          type: "MCQ" as const,
          options: [
            "Address space (heap and code) and open file descriptors",
            "Separate virtual memory pages only",
            "CPU register values",
            "Stack frames",
          ],
          correctAnswer: "Address space (heap and code) and open file descriptors",
          topic: "Concurrency",
          weight: 34,
        },
        {
          prompt: "Which Linux command changes file access permissions?",
          type: "MCQ" as const,
          options: ["chmod", "grep", "df", "top"],
          correctAnswer: "chmod",
          topic: "Linux CLI",
          weight: 33,
        },
        {
          prompt: "Which condition is NOT one of the four Coffman conditions for deadlock?",
          type: "MCQ" as const,
          options: ["Mutual Exclusion", "Hold and Wait", "Preemption Allowed", "Circular Wait"],
          correctAnswer: "Preemption Allowed",
          topic: "Deadlocks",
          weight: 33,
        },
      ],
    },
    {
      title: "Technical Communication & Workplace Readiness",
      slug: "communication-soft-skills",
      category: "Communication and Soft Skills",
      difficulty: "BEGINNER" as const,
      description: "Structured engineering communication, code review etiquette, and stakeholder updates.",
      durationMinutes: 15,
      isCodingPractical: false,
      skillSlug: "communication",
      questions: [
        {
          prompt: "When communicating a project delay to an industry stakeholder, what is the best practice?",
          type: "MCQ" as const,
          options: [
            "Flag the blocker early with root cause, impact, and mitigation options",
            "Wait until the deadline passes before mentioning it",
            "Blame external teams without proposing next steps",
            "Ignore status updates",
          ],
          correctAnswer: "Flag the blocker early with root cause, impact, and mitigation options",
          topic: "Stakeholder Management",
          weight: 50,
        },
        {
          prompt: "In a constructive pull-request review, feedback should focus on:",
          type: "MCQ" as const,
          options: [
            "Specific code behavior, maintainability, and actionable suggestions",
            "Personal critiques of the author",
            "Rewriting everything without explanation",
            "Approving without reading",
          ],
          correctAnswer: "Specific code behavior, maintainability, and actionable suggestions",
          topic: "Team Collaboration",
          weight: 50,
        },
      ],
    },
  ];

  const createdAssessments: Record<string, string> = {};
  for (const cfg of assessmentConfigs) {
    const a = await prisma.assessment.create({
      data: {
        title: cfg.title,
        slug: cfg.slug,
        category: cfg.category,
        difficulty: cfg.difficulty,
        description: cfg.description,
        durationMinutes: cfg.durationMinutes,
        passingScore: 60,
        isCodingPractical: cfg.isCodingPractical,
        targetSkillId: skills[cfg.skillSlug].id,
        questions: {
          create: cfg.questions.map((q, idx) => ({
            prompt: q.prompt,
            type: q.type,
            options: q.options ?? undefined,
            correctAnswer: q.correctAnswer,
            starterCode: q.starterCode,
            testCases: q.testCases ?? undefined,
            topic: q.topic,
            weight: q.weight,
            orderIndex: idx + 1,
          })),
        },
      },
    });
    createdAssessments[cfg.slug] = a.id;
  }

  // Seed sample historical attempts for Aarav Mehta
  await prisma.assessmentAttempt.create({
    data: {
      userId: students[0].userId,
      assessmentId: createdAssessments["web-react-rest"],
      startedAt: new Date(Date.now() - 86400000 * 6),
      submittedAt: new Date(Date.now() - 86400000 * 6 + 900000),
      score: 88,
      maxScore: 100,
      percentage: 88,
      passed: true,
      status: "COMPLETED",
      proctoringConsent: true,
      topicBreakdown: [
        { topic: "React Hooks", earned: 25, max: 25, percentage: 100 },
        { topic: "REST Architecture", earned: 50, max: 50, percentage: 100 },
        { topic: "Reconciliation", earned: 13, max: 25, percentage: 52 },
      ],
    },
  });
  await prisma.assessmentAttempt.create({
    data: {
      userId: students[0].userId,
      assessmentId: createdAssessments["dbms-sql-mastery"],
      startedAt: new Date(Date.now() - 86400000 * 3),
      submittedAt: new Date(Date.now() - 86400000 * 3 + 850000),
      score: 86,
      maxScore: 100,
      percentage: 86,
      passed: true,
      status: "COMPLETED",
      proctoringConsent: true,
      topicBreakdown: [
        { topic: "SQL Querying", earned: 25, max: 25, percentage: 100 },
        { topic: "Transactions", earned: 25, max: 25, percentage: 100 },
        { topic: "Normalization", earned: 25, max: 25, percentage: 100 },
        { topic: "SQL Aggregation", earned: 11, max: 25, percentage: 44 },
      ],
    },
  });

  // 7. Jobs (7 job listings with dynamic skill benchmarks)
  const jobSpecs = [
    {
      employerId: emp1.id,
      title: "Full-Stack Developer",
      description: "Build customer-facing SaaS dashboards in React/Next.js and scalable Node.js APIs backed by PostgreSQL.",
      qualifications: "B.Tech / B.E. in CSE/IT, strong portfolio of verified coding & SQL assessments.",
      jobType: "FULL_TIME" as const,
      location: "Bengaluru (Hybrid)",
      salaryRange: "12 – 16 LPA",
      experienceReq: "0 – 1 Years",
      minCgpa: 7.5,
      skills: [
        { slug: "react", level: 4.0, weight: 1.5 },
        { slug: "nodejs", level: 3.5, weight: 1.2 },
        { slug: "sql", level: 3.5, weight: 1.2 },
        { slug: "rest-apis", level: 4.0, weight: 1.0 },
        { slug: "dsa", level: 3.5, weight: 1.2 },
        { slug: "git", level: 3.0, weight: 0.8 },
      ],
    },
    {
      employerId: emp1.id,
      title: "Backend Developer",
      description: "Architect distributed microservices, optimize PostgreSQL queries, and maintain containerized API gateways.",
      qualifications: "Strong foundations in algorithms, relational databases, and RESTful service design.",
      jobType: "FULL_TIME" as const,
      location: "Bengaluru",
      salaryRange: "11 – 15 LPA",
      experienceReq: "0 – 2 Years",
      minCgpa: 7.5,
      skills: [
        { slug: "nodejs", level: 4.0, weight: 1.5 },
        { slug: "sql", level: 4.0, weight: 1.5 },
        { slug: "rest-apis", level: 4.0, weight: 1.2 },
        { slug: "dsa", level: 4.0, weight: 1.2 },
        { slug: "docker", level: 3.0, weight: 0.8 },
      ],
    },
    {
      employerId: emp3.id,
      title: "Data Scientist",
      description: "Develop predictive demand-forecasting models, run statistical experiments, and present visual insights.",
      qualifications: "Verified proficiency in Python, Machine Learning, Statistics, and SQL.",
      jobType: "FULL_TIME" as const,
      location: "Bengaluru / Remote",
      salaryRange: "14 – 18 LPA",
      experienceReq: "0 – 1 Years",
      minCgpa: 7.8,
      skills: [
        { slug: "python", level: 4.0, weight: 1.5 },
        { slug: "statistics", level: 3.5, weight: 1.2 },
        { slug: "machine-learning", level: 4.0, weight: 1.8 },
        { slug: "sql", level: 3.5, weight: 1.0 },
        { slug: "data-visualization", level: 3.5, weight: 1.0 },
      ],
    },
    {
      employerId: emp3.id,
      title: "AI/ML Engineer",
      description: "Train, evaluate, and productionize ML pipelines in Python with clean API and Docker packaging.",
      qualifications: "B.Tech CSE/AI&DS with verified Machine Learning and Python assessment scores.",
      jobType: "PLACEMENT" as const,
      location: "Bengaluru",
      salaryRange: "15 – 20 LPA",
      experienceReq: "Fresher / Capstone",
      minCgpa: 7.5,
      skills: [
        { slug: "python", level: 4.5, weight: 1.6 },
        { slug: "machine-learning", level: 4.5, weight: 2.0 },
        { slug: "dsa", level: 3.5, weight: 1.0 },
        { slug: "sql", level: 3.0, weight: 0.8 },
        { slug: "docker", level: 3.0, weight: 0.8 },
      ],
    },
    {
      employerId: emp2.id,
      title: "Cloud Engineer",
      description: "Manage multi-region AWS workloads, Linux infrastructure, container orchestration, and CI/CD automation.",
      qualifications: "Hands-on familiarity with AWS, Linux, Networking, and Docker.",
      jobType: "FULL_TIME" as const,
      location: "Hyderabad",
      salaryRange: "10 – 14 LPA",
      experienceReq: "0 – 1 Years",
      minCgpa: 7.0,
      skills: [
        { slug: "aws", level: 4.0, weight: 1.5 },
        { slug: "linux", level: 4.0, weight: 1.4 },
        { slug: "networking", level: 3.5, weight: 1.2 },
        { slug: "docker", level: 4.0, weight: 1.4 },
        { slug: "cicd", level: 3.5, weight: 1.0 },
      ],
    },
    {
      employerId: emp2.id,
      title: "Site Reliability Intern",
      description: "6-month internship monitoring cloud latency, automating Linux runbooks, and supporting CI/CD pipelines.",
      qualifications: "Pre-final or final year engineering students.",
      jobType: "INTERNSHIP" as const,
      location: "Hyderabad / Hybrid",
      salaryRange: "40,000 / month",
      experienceReq: "Internship",
      minCgpa: 7.0,
      skills: [
        { slug: "linux", level: 3.5, weight: 1.4 },
        { slug: "networking", level: 3.5, weight: 1.2 },
        { slug: "python", level: 3.0, weight: 1.0 },
        { slug: "docker", level: 3.0, weight: 1.2 },
      ],
    },
    {
      employerId: emp1.id,
      title: "Frontend Engineering Intern",
      description: "Work with design engineers to ship accessible React UI modules and integrate REST endpoints.",
      qualifications: "Strong React fundamentals and collaborative Git workflow.",
      jobType: "INTERNSHIP" as const,
      location: "Bengaluru",
      salaryRange: "35,000 / month",
      experienceReq: "Internship",
      minCgpa: 7.0,
      skills: [
        { slug: "react", level: 3.5, weight: 1.6 },
        { slug: "rest-apis", level: 3.0, weight: 1.2 },
        { slug: "git", level: 3.0, weight: 1.0 },
        { slug: "communication", level: 3.5, weight: 1.0 },
      ],
    },
  ];

  const createdJobs = [];
  for (const j of jobSpecs) {
    const job = await prisma.job.create({
      data: {
        employerId: j.employerId,
        title: j.title,
        description: j.description,
        qualifications: j.qualifications,
        jobType: j.jobType,
        location: j.location,
        salaryRange: j.salaryRange,
        experienceReq: j.experienceReq,
        minCgpa: j.minCgpa,
        deadline: new Date(Date.now() + 86400000 * 45),
        status: "OPEN",
        requiredSkills: {
          create: j.skills.map((sk) => ({
            skillId: skills[sk.slug].id,
            requiredLevel: sk.level,
            weight: sk.weight,
          })),
        },
      },
    });
    createdJobs.push(job);
  }

  // 8. Sample Applications
  await prisma.application.createMany({
    data: [
      {
        jobId: createdJobs[0].id, // Full-Stack at TechNova
        studentId: students[0].studentId, // Aarav
        status: "SHORTLISTED",
        matchScoreSnapshot: 96,
        coverNote: "Verified React 4.3/5, SQL 4.1/5, and Node.js 3.9/5 via platform assessments.",
        employerNotes: "Strong match across all full-stack benchmarks. Schedule technical round.",
      },
      {
        jobId: createdJobs[6].id, // Frontend Intern at TechNova
        studentId: students[0].studentId,
        status: "INTERVIEW",
        matchScoreSnapshot: 100,
        coverNote: "Excited to contribute to TechNova's React component library.",
      },
      {
        jobId: createdJobs[2].id, // Data Scientist at DataBridge
        studentId: students[1].studentId, // Priya
        status: "SHORTLISTED",
        matchScoreSnapshot: 98,
        coverNote: "Specialized in Python & Applied ML with 9.1 CGPA.",
      },
      {
        jobId: createdJobs[4].id, // Cloud Engineer at CloudSphere
        studentId: students[2].studentId, // Kabir
        status: "UNDER_REVIEW",
        matchScoreSnapshot: 95,
        coverNote: "Hands-on AWS & Linux verified competencies.",
      },
      {
        jobId: createdJobs[1].id, // Backend at TechNova
        studentId: students[3].studentId, // Diya
        status: "SELECTED",
        matchScoreSnapshot: 97,
        coverNote: "Strong database design and algorithmic problem solving.",
      },
    ],
  });

  // 9. Badges (Mastery vs Participation)
  const badgeDefs = [
    { slug: "coding-champion", name: "Coding Champion", description: "Scored 80%+ on a practical coding assessment.", icon: "Code2", category: "MASTERY" as const, roleTarget: "STUDENT", criteriaText: "Score >= 80% in a practical coding assessment." },
    { slug: "dsa-achiever", name: "DSA Achiever", description: "Demonstrated strong Data Structures & Algorithms mastery.", icon: "Cpu", category: "MASTERY" as const, roleTarget: "STUDENT", criteriaText: "Reach Verified DSA proficiency >= 3.5/5.", requiredSkillId: skills["dsa"].id, requiredMinLevel: 3.5 },
    { slug: "database-master", name: "Database Master", description: "Verified proficiency in relational databases and SQL.", icon: "Database", category: "MASTERY" as const, roleTarget: "STUDENT", criteriaText: "Reach Verified SQL proficiency >= 4.0/5.", requiredSkillId: skills["sql"].id, requiredMinLevel: 4.0 },
    { slug: "react-developer", name: "React Developer", description: "Verified frontend engineering capability in React.", icon: "Layout", category: "MASTERY" as const, roleTarget: "STUDENT", criteriaText: "Reach Verified React proficiency >= 3.8/5.", requiredSkillId: skills["react"].id, requiredMinLevel: 3.8 },
    { slug: "ai-ml-specialist", name: "AI/ML Specialist", description: "Verified Machine Learning proficiency through platform assessment.", icon: "BrainCircuit", category: "MASTERY" as const, roleTarget: "STUDENT", criteriaText: "Reach Verified Machine Learning proficiency >= 3.5/5.", requiredSkillId: skills["machine-learning"].id, requiredMinLevel: 3.5 },
    { slug: "communication-skills-achiever", name: "Communication Skills Achiever", description: "Verified technical communication & collaboration readiness.", icon: "MessageSquareCheck", category: "MASTERY" as const, roleTarget: "STUDENT", criteriaText: "Reach Verified Communication proficiency >= 3.5/5.", requiredSkillId: skills["communication"].id, requiredMinLevel: 3.5 },
    { slug: "consistent-learner", name: "Consistent Learner", description: "Passed 3 or more verified platform assessments.", icon: "Flame", category: "PARTICIPATION" as const, roleTarget: "STUDENT", criteriaText: "Pass at least 3 verified assessments." },
    { slug: "project-builder", name: "Project Builder", description: "Documented a verified technical capstone or industry project.", icon: "FolderGit2", category: "PARTICIPATION" as const, roleTarget: "STUDENT", criteriaText: "Have at least 1 verified project in your portfolio." },
    { slug: "hackathon-participant", name: "Hackathon Participant", description: "Verified participation in an industry or campus hackathon.", icon: "Trophy", category: "PARTICIPATION" as const, roleTarget: "STUDENT", criteriaText: "Verified attendance at a Hackathon event." },
    { slug: "workshop-achiever", name: "Workshop Achiever", description: "Completed a faculty or industry-led technical workshop.", icon: "Presentation", category: "PARTICIPATION" as const, roleTarget: "STUDENT", criteriaText: "Verified completion of a technical workshop." },
    { slug: "internship-completed", name: "Internship Completed", description: "Completed a verified industry internship.", icon: "Briefcase", category: "PARTICIPATION" as const, roleTarget: "STUDENT", criteriaText: "Have a verified internship recorded in portfolio." },
    { slug: "fdp-excellence", name: "FDP Excellence", description: "Completed an industry-aligned Faculty Development Program.", icon: "GraduationCap", category: "PARTICIPATION" as const, roleTarget: "FACULTY", criteriaText: "Complete at least 1 FDP." },
    { slug: "industry-research-fellow", name: "Industry Research Fellow", description: "Led an institutionally approved industry research or consultancy project.", icon: "Microscope", category: "PARTICIPATION" as const, roleTarget: "FACULTY", criteriaText: "Have an approved research or consultancy project." },
  ];

  const createdBadges: Record<string, string> = {};
  for (const b of badgeDefs) {
    const created = await prisma.badge.create({ data: b });
    createdBadges[b.slug] = created.id;
  }

  // Award earned badges for Aarav & Dr. Ananya
  await prisma.userBadge.createMany({
    data: [
      { userId: students[0].userId, badgeId: createdBadges["react-developer"], evidenceSummary: "Verified React proficiency 4.3/5 across 2 assessments." },
      { userId: students[0].userId, badgeId: createdBadges["database-master"], evidenceSummary: "Verified SQL proficiency 4.1/5 across 2 assessments." },
      { userId: students[0].userId, badgeId: createdBadges["dsa-achiever"], evidenceSummary: "Verified DSA proficiency 3.8/5." },
      { userId: students[0].userId, badgeId: createdBadges["communication-skills-achiever"], evidenceSummary: "Verified Communication proficiency 4.0/5." },
      { userId: students[0].userId, badgeId: createdBadges["project-builder"], evidenceSummary: "Verified capstone project: Smart Campus Energy Optimizer." },
      { userId: students[1].userId, badgeId: createdBadges["ai-ml-specialist"], evidenceSummary: "Verified Machine Learning proficiency 4.2/5." },
      { userId: facultyProfiles[0].user.id, badgeId: createdBadges["fdp-excellence"], evidenceSummary: "Completed FDP on Production MLOps & Generative AI." },
      { userId: facultyProfiles[0].user.id, badgeId: createdBadges["industry-research-fellow"], evidenceSummary: "Approved industry-sponsored research with DataBridge Analytics." },
    ],
  });

  // 10. Courses, Workshops & Events, FDPs, Research & Consultancy
  await prisma.course.createMany({
    data: [
      { title: "Applied Machine Learning Systems", provider: "NexusBridge Academy", category: "Artificial Intelligence", targetSkillId: skills["machine-learning"].id, difficulty: "INTERMEDIATE", durationHours: 24, description: "End-to-end supervised learning, feature engineering, and validation workflows." },
      { title: "Cloud Native AWS & Docker Bootcamp", provider: "CloudSphere Learn", category: "Cloud Computing", targetSkillId: skills["aws"].id, difficulty: "INTERMEDIATE", durationHours: 18, description: "Deploy containerized web services on AWS ECS/EC2 with IAM best practices." },
      { title: "Python for Data Science & Engineering", provider: "DataBridge Studio", category: "Programming", targetSkillId: skills["python"].id, difficulty: "BEGINNER", durationHours: 16, description: "Master Python data structures, NumPy, and clean algorithmic scripting." },
      { title: "Statistical Modeling & Experimentation", provider: "Apex Analytics Lab", category: "Artificial Intelligence", targetSkillId: skills["statistics"].id, difficulty: "INTERMEDIATE", durationHours: 14, description: "Hypothesis testing, confidence intervals, and A/B testing for ML teams." },
      { title: "Production Docker & CI/CD Pipelines", provider: "CloudSphere Learn", category: "Cloud Computing", targetSkillId: skills["docker"].id, difficulty: "INTERMEDIATE", durationHours: 12, description: "Multi-stage Docker builds, container networking, and GitHub Actions." },
    ],
  });

  const mlWorkshop = await prisma.event.create({
    data: {
      title: "Applied Machine Learning & Feature Engineering Workshop",
      type: "WORKSHOP",
      description: "Hands-on industry-aligned workshop designed to close the ML skill gap identified by DataBridge Analytics hiring benchmarks.",
      category: "Artificial Intelligence",
      targetSkillId: skills["machine-learning"].id,
      organizerId: facultyProfiles[0].user.id,
      institutionId: inst1.id,
      hostName: "Dr. Ananya Sharma (Apex AI Lab) & DataBridge Mentors",
      scheduledAt: new Date(Date.now() + 86400000 * 3),
      durationHours: 6,
      venueOrLink: "Apex Innovation Auditorium + Zoom Hybrid",
      capacity: 80,
      status: "UPCOMING",
    },
  });

  const cloudWorkshop = await prisma.event.create({
    data: {
      title: "Cloud Infrastructure & Containerization Bootcamp",
      type: "INDUSTRIAL_TRAINING",
      description: "Practical industrial training with CloudSphere engineers on Docker, Linux, and AWS deployment.",
      category: "Cloud Computing",
      targetSkillId: skills["aws"].id,
      organizerId: facultyProfiles[1].user.id,
      institutionId: inst1.id,
      hostName: "Prof. Rajesh Iyer & CloudSphere Technologies",
      scheduledAt: new Date(Date.now() + 86400000 * 7),
      durationHours: 8,
      venueOrLink: "IT Block Lab 302",
      capacity: 60,
      status: "UPCOMING",
    },
  });

  const hackathonEvent = await prisma.event.create({
    data: {
      title: "National Academia-Industry FinTech Hackathon 2026",
      type: "HACKATHON",
      description: "24-hour collaborative hackathon judged by TechNova and DataBridge engineering leads.",
      category: "Web Development",
      targetSkillId: skills["react"].id,
      organizerId: inst1User.id,
      institutionId: inst1.id,
      hostName: "Apex Institute & TechNova Solutions",
      scheduledAt: new Date(Date.now() - 86400000 * 12),
      durationHours: 24,
      venueOrLink: "Main Innovation Center",
      capacity: 200,
      status: "COMPLETED",
    },
  });

  await prisma.eventRegistration.createMany({
    data: [
      { eventId: mlWorkshop.id, userId: students[1].userId, status: "ATTENDED", verifiedById: facultyProfiles[0].user.id, verifiedAt: new Date() },
      { eventId: mlWorkshop.id, userId: students[4].userId, status: "REGISTERED" },
      { eventId: cloudWorkshop.id, userId: students[0].userId, status: "REGISTERED" },
      { eventId: hackathonEvent.id, userId: students[0].userId, status: "COMPLETED", verifiedById: facultyProfiles[0].user.id, verifiedAt: new Date(Date.now() - 86400000 * 11) },
    ],
  });

  // Portfolio activities for Aarav
  const aaravPortfolio = await prisma.portfolio.findUnique({ where: { userId: students[0].userId } });
  if (aaravPortfolio) {
    await prisma.portfolioActivity.createMany({
      data: [
        {
          portfolioId: aaravPortfolio.id,
          activityType: "PROJECT",
          title: "Smart Campus Energy Optimizer (React + Node.js + PostgreSQL)",
          organization: "Apex CSE Capstone",
          description: "Full-stack telemetry platform tracking hostel energy usage with real-time alerts.",
          verified: true,
          verifiedBy: "Dr. Meera Nair",
          date: new Date(Date.now() - 86400000 * 20),
        },
        {
          portfolioId: aaravPortfolio.id,
          activityType: "INTERNSHIP",
          title: "Software Engineering Summer Intern",
          organization: "FinEdge Systems",
          description: "Built RESTful microservices and optimized PostgreSQL reporting queries by 38%.",
          verified: true,
          verifiedBy: "Industry Mentor Verification",
          date: new Date(Date.now() - 86400000 * 45),
        },
        {
          portfolioId: aaravPortfolio.id,
          activityType: "ASSESSMENT",
          title: "Completed Full-Stack React & REST APIs (88%)",
          organization: "NexusBridge Assessment Engine",
          description: "React verified at proficiency 4.3/5.0.",
          verified: true,
          verifiedBy: "Platform Assessment Engine",
          date: new Date(Date.now() - 86400000 * 6),
        },
      ],
    });
  }

  // FDPs
  const fdp1 = await prisma.fDP.create({
    data: {
      title: "Production MLOps & Generative AI Curriculum Design",
      organizer: "DataBridge Analytics & AICTE Industry Cell",
      domain: "Artificial Intelligence",
      mode: "HYBRID",
      startDate: new Date(Date.now() - 86400000 * 30),
      endDate: new Date(Date.now() - 86400000 * 25),
      durationHours: 40,
      description: "Bridging academic ML syllabi with real-world feature stores, evaluation pipelines, and deployment.",
      targetSkillId: skills["machine-learning"].id,
      status: "COMPLETED",
    },
  });
  const fdp2 = await prisma.fDP.create({
    data: {
      title: "Cloud-Native Architecture & Kubernetes for Faculty",
      organizer: "CloudSphere Technologies",
      domain: "Cloud Computing",
      mode: "ONLINE",
      startDate: new Date(Date.now() + 86400000 * 5),
      endDate: new Date(Date.now() + 86400000 * 10),
      durationHours: 30,
      description: "Hands-on lab modules for teaching Docker, AWS, and CI/CD in undergraduate programs.",
      targetSkillId: skills["aws"].id,
      status: "OPEN",
    },
  });

  await prisma.fDPParticipation.createMany({
    data: [
      { fdpId: fdp1.id, facultyId: facultyProfiles[0].profile.id, status: "COMPLETED", verifiedByInstitution: true, completionDate: new Date(Date.now() - 86400000 * 24) },
      { fdpId: fdp2.id, facultyId: facultyProfiles[1].profile.id, status: "REGISTERED", verifiedByInstitution: false },
    ],
  });

  await prisma.researchProject.createMany({
    data: [
      {
        facultyId: facultyProfiles[0].profile.id,
        title: "Predictive Supply-Chain Anomaly Detection using Graph ML",
        sponsorType: "INDUSTRY_SPONSORED",
        sponsorName: "DataBridge Analytics",
        domain: "Machine Learning",
        summary: "Joint academia-industry research developing real-time anomaly scoring on logistics graphs.",
        status: "APPROVED",
        approvedByInstitution: true,
        evidenceNote: "Phase-1 benchmark paper & dataset pipeline approved.",
      },
      {
        facultyId: facultyProfiles[1].profile.id,
        title: "Zero-Downtime Container Migration Benchmarks",
        sponsorType: "INDUSTRY_SPONSORED",
        sponsorName: "CloudSphere Technologies",
        domain: "Cloud Infrastructure",
        summary: "Evaluating live stateful container migration across regional edge clusters.",
        status: "SUBMITTED_FOR_APPROVAL",
        approvedByInstitution: false,
        evidenceNote: "Submitted telemetry report for institutional sign-off.",
      },
    ],
  });

  await prisma.consultancyProject.create({
    data: {
      facultyId: facultyProfiles[0].profile.id,
      clientOrganization: "TechNova Solutions",
      title: "Automated Code Quality & Skill Rubric Calibration",
      domain: "Software Engineering & AI",
      scope: "Designing automated rubric benchmarks aligning college assessments with entry-level engineering hiring.",
      status: "APPROVED",
      approvedByInstitution: true,
      deliverableNote: "Delivered calibration rubric v1.2.",
    },
  });

  // Notifications for demo users
  await prisma.notification.createMany({
    data: [
      {
        userId: students[0].userId,
        title: "Shortlisted by TechNova Solutions!",
        message: "You were shortlisted for Full-Stack Developer with a 96% verified skill match.",
        type: "APPLICATION",
        link: "/student/applications",
      },
      {
        userId: students[0].userId,
        title: "Skill Gap Alert: Machine Learning",
        message: "DataBridge Analytics is hiring AI/ML Engineers. Register for the upcoming ML Workshop or take the ML assessment.",
        type: "WORKSHOP",
        link: "/student/compare",
      },
      {
        userId: inst1User.id,
        title: "Industry Skill Gap Detected: Machine Learning",
        message: "Open jobs from DataBridge Analytics require ML (4.2 avg), while current student average is 0.4. Consider scheduling workshops.",
        type: "INFO",
        link: "/institution/demand",
      },
      {
        userId: facultyProfiles[0].user.id,
        title: "Upcoming Workshop: Applied ML",
        message: "Students are registering for your Applied Machine Learning & Feature Engineering Workshop.",
        type: "WORKSHOP",
        link: "/faculty/workshops",
      },
    ],
  });

  console.log("Seed completed successfully!");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
