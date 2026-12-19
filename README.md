# NexusBridge — Academia–Industry Collaboration Portal

A unified, full-stack collaboration portal linking **Students**, **Employers**, **Faculty / Academicians**, and **Institutions** across verified skill assessments, dynamic role-benchmark radar comparisons, FDPs, workshops, and placements.

---

## Quick Start (3 Commands — Local Prototype)

No external PostgreSQL or cloud account is required to run locally:

1. **Install frontend & backend dependencies:**
   ```bash
   npm run setup
   ```

2. **Initialize the local database & seed demo data:**
   ```bash
   npm run db:init
   ```

3. **Start the local database, backend API (`:4000`), and frontend (`:3000`) together:**
   ```bash
   npm run dev
   ```

Open **[http://localhost:3000](http://localhost:3000)** in your browser.

---

## Demo Login Credentials (Password: `Demo@1234`)

You can also use the **One-Click Demo Portals** on `/login` or the **Demo Role Switcher** in the top bar:

| Role | Email | Dashboard |
| :--- | :--- | :--- |
| **Student** | `aarav.mehta@apex.edu` | `/student` |
| **Employer** | `hr@technova.io` (also `talent@cloudsphere.io`, `recruiting@databridge.ai`) | `/employer` |
| **Faculty** | `ananya.sharma@apex.edu` | `/faculty` |
| **Institution** | `admin@apex.edu` (also `admin@horizon.edu`) | `/institution` |

---

## Local Architecture

- **Frontend (`/` — `src/`):** Next.js (App Router), React, TypeScript, Tailwind CSS, Recharts, Lucide React (`http://localhost:3000`).
- **Backend (`/backend` — `backend/src/`):** Standalone Node.js + Express + TypeScript REST API (`http://localhost:4000`), JWT HTTP-only cookies + Bearer auth, RBAC, Zod validation, and all 7 domain engines (`proficiencyEngine`, `radarEngine`, `portfolioEngine`, `badgeEngine`, `recommendationEngine`, `analyticsEngine`, `auditAndNotify`).
- **Database (`/backend/prisma`):** PostgreSQL via Prisma ORM (30 models, 15 enums). Runs locally using an embedded PGlite PostgreSQL server (`scripts/local-pg.ts` on `127.0.0.1:54329`, data stored in `.local-pg-data/`), or any standard PostgreSQL `DATABASE_URL`.
- **File Storage:** Local disk storage (`backend/uploads/`) with MIME & 5 MB size validation and authenticated download checks.

---

## Environment Variables

Copy `.env.example` → `.env` and `backend/.env.example` → `backend/.env` if setting up on a new machine:

- **Root (`.env`):**
  - `NEXT_PUBLIC_API_BASE_URL="http://localhost:4000"`
  - `NEXT_PUBLIC_APP_NAME="NexusBridge — Academia-Industry Collaboration Portal"`
- **Backend (`backend/.env`):**
  - `PORT=4000`
  - `NODE_ENV=development`
  - `FRONTEND_ORIGINS="http://localhost:3000"`
  - `DATABASE_URL="postgresql://postgres:postgres@127.0.0.1:54329/academia_industry_portal?schema=public"`
  - `DIRECT_URL="postgresql://postgres:postgres@127.0.0.1:54329/academia_industry_portal?schema=public"`
  - `JWT_SECRET="replace-with-strong-random-32-char-secret"`
  - `STORAGE_PROVIDER="local"`
  - `LOCAL_UPLOAD_DIR="./uploads"`
