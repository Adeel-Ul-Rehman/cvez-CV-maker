# CVez — Free AI CV Builder & Job Matcher

![CVez Preview](public/cvez-preview.webp)

**CVez** is a full-stack, mobile-first Resume & CV builder built with **Next.js 14**, **Neon PostgreSQL**, **Tailwind CSS**, and multi-model AI (**Gemini + Groq + HuggingFace** fallback). Users can create ATS-compliant resumes across **108+ templates**, optimize content with AI, export pixel-accurate files (**PDF, Word `.docx`, PNG, JPG**), and receive **CV-matched job alerts**.

---

## Core Features

### 1. 108+ Free CV Templates (50/50 Photo & No-Photo)
- **54 Photo & 54 No-Photo Layouts** spanning **Simple**, **ATS**, **Business**, **Modern**, **Creative**, **USA**, **UK**, **EU (Europass)**, **Asian**, **Academic**, **Technical**, and **Minimal** designs.
- Zero hardcoded candidate lines: every heading, section, skill format (`tags`, `detailed`, `bullets`, `paragraph`), color, spacing scale, and font family (`Inter`, `Plus Jakarta Sans`, `Georgia`, `Merriweather`, `Roboto`, `Lato`) adapts cleanly.
- **Pure-Node `.docx` Template Importer** in the Admin Panel (`/admin/templates/import`) parses Word OOXML layouts directly without external native binaries.

### 2. Mobile-First Wizard & Live Split Editor
- **10-Step Guided Wizard** (`/cv/[id]/wizard`) with bottom mobile tab toggle (**Edit Step / Live Preview**) and AI auto-fill (**Paste Resume / Notes to Auto-Fill**).
- **Real-Time Live Editor** (`/cv/[id]/editor`) with instant A4/Letter preview, undo/redo history, 1-click **Fit 1 Page** optimizer, drag-and-drop section reordering, live **CV Strength Meter**, and mobile slide-over preview drawer.
- **Version History & Public Sharing**: Automatic snapshots on updates (`/cv/[id]/versions`) and optional unauthenticated share links (`/cv/public/[slug]`).

### 3. Multi-Model AI Co-Pilot
Cascading resilient fallback chain (**Gemini → Groq → HuggingFace**) with strict prompt privacy (user credentials, IDs, emails, and roles are never sent to AI models):
- `/api/ai/parse-resume` — Parses raw notes, LinkedIn text, or old resumes directly into structured CV sections.
- `/api/ai/improve-summary` — Generates tailored professional summaries.
- `/api/ai/improve-bullets` — Refines experience bullets into measurable STAR statements.
- `/api/ai/improve-skills` — Suggests missing role-specific skills.
- `/api/ai/suggest-strengths` & `/api/ai/ats-check` — Evaluates ATS score and readability.
- `/api/ai/job-match` — Compares CV content against any pasted job description.
- `/api/ai/template-recommend` & `/api/ai/template-search` — Semantic template recommendations.

### 4. CV-Matched Job Finder & Email/In-App Alerts
- **Dedicated Jobs Hub (`/jobs`)**:
  - Simple **Job Alerts ON/OFF** and **Email Notifications ON/OFF** toggles.
  - Select an **Active CV** to automatically extract role, city/country, and skills, or fine-tune role/location overrides and **Remote Only** filters.
  - Hybrid multi-source fetching from free public boards (**Remotive**, **Arbeitnow**, **RemoteOK**, **The Muse**) plus optional **RapidAPI JSearch (`/search-v2`)** for local city jobs.
  - **In-Tool Notification Bell** in the navbar + **HTML Email Digests** linking straight into `/jobs?jobId=...` to read full job descriptions and **Apply Directly ↗**, with persistent save & delete support.
  - Scheduled **Vercel Cron** endpoint (`/api/cron/job-alerts`) running daily at `08:00 UTC`.

### 5. High-Fidelity Multi-Format Export Engine
- **PDF (`/api/cv/[id]/export/pdf`)**: Headless Chromium (`@sparticuz/chromium` on Vercel / local Chrome/Edge in dev) with exact A4/Letter pagination and `printBackground: true`.
- **Editable Microsoft Word (`/api/cv/[id]/export/docx`)**: Native OOXML paragraphs, tables, borders, and embedded raster photos.
- **Retina Images (`/api/cv/[id]/export/png`, `jpg`)**: Full-page 2x DPI captures.

---

## Security & Architecture Highlights

- **Auth & Sessions**: HTTP-only `cv_access` + rotating `cv_refresh` JWT cookies, Google OAuth 2.0 with PKCE state verification, timing-safe OTP & `CRON_SECRET` comparisons, and CSRF origin checks in [middleware.ts](file:///e:/Cv_maker/middleware.ts).
- **XSS, SSRF & Upload Protection ([lib/security.ts](file:///e:/Cv_maker/lib/security.ts))**: HTML escaping (`escapeHtml`), unsafe third-party job HTML stripping (`stripUnsafeHtmlToText`), external URL scheme/private-IP blocking (`isSafeExternalUrl`, `isPrivateOrInternalHost`), strict raster-only upload magic-byte checks (rejecting SVG script payloads), and sanitized internal redirects.
- **Database Ownership**: Every CV, job match, notification, and version query enforces `WHERE user_id = ${authUser.userId}` with atomic Neon Postgres transactions.

---

## Project Structure

```text
├── app/
│   ├── (app)/               # Authenticated workspace (dashboard, jobs, templates, wizard, editor, account, about)
│   ├── (auth)/              # Sign in, register, OTP verify, password reset
│   ├── admin/               # Admin control plane & .docx template importer
│   ├── api/                 # Auth, CV CRUD, Exports, AI, Jobs, Notifications, Cron, Admin APIs
│   └── cv/public/[slug]/    # Public CV share view
├── components/
│   ├── cv-templates/        # React CV renderers & template collections (108+ designs)
│   ├── features/            # AI modals, CV section editors, mobile preview drawer
│   ├── layout/              # Navbar, notification bell, sidebar, mobile bottom nav, footer
│   └── ui/                  # Shared accessible UI primitives
├── db/
│   ├── schema.sql           # Core Postgres schema
│   └── migrations/          # Incremental SQL migrations (up to 007_job_alerts.sql)
├── lib/
│   ├── ai/                  # Gemini / Groq / HuggingFace cascading providers
│   ├── auth/                # JWT, cookies, OTP, password hashing, middleware guards
│   ├── cv/                  # Zod schemas, sample profiles, strength meter, 1-page optimizer
│   ├── docx/                # Native .docx export builders
│   ├── export/              # Chromium PDF/Image & HTML renderer
│   └── jobs/                # CV profile extractor, relevance scorer, hybrid job fetcher & alerts
├── public/                  # Static logos, sample photos, template assets & thumbnails
├── scripts/                 # Database migrate, seed, and thumbnail upload CLI scripts
└── templates/               # Static template registry & 108+ definitions
```

---

## Local Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment variables**:
   Copy `.env.example` to `.env` and fill in your credentials (`DATABASE_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, SMTP credentials, optional AI keys, optional `RAPIDAPI_KEY`, and `CRON_SECRET`):
   ```bash
   cp .env.example .env
   ```

3. **Run database migrations & seed defaults**:
   ```bash
   npm run migrate
   npm run seed
   ```

4. **Start the development server**:
   ```bash
   npm run dev
   ```

---

## Vercel Deployment Notes

- **`vercel.json`**: Configures 60s max duration / 1024MB memory for Chromium export routes and schedules `/api/cron/job-alerts` daily (`0 8 * * *`).
- **Environment Variables in Vercel**:
  - Set `NEXT_PUBLIC_APP_URL` as **Type: `Config`** (`https://your-domain.vercel.app`).
  - Set `DATABASE_URL`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `SMTP_*`, `GEMINI_API_KEY`, `GROQ_API_KEY`, `CRON_SECRET`, and `RAPIDAPI_KEY` as **Type: `Secret`**.

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts Next.js development server |
| `npm run build` | Type-checks, lints, and builds the production app |
| `npm run start` | Runs the compiled production server |
| `npm run migrate` | Applies pending SQL migrations in `db/migrations/` |
| `npm run seed` | Seeds admin account and default template records |
| `npm run upload-thumbnails` | Uploads template preview images to Cloudinary |

---

## Creator

Built by **Adeel Ul Rehman** — Computer Science Undergraduate at UET Lahore.
- **Portfolio**: https://adeel-portfolio-eight.vercel.app/
- **LinkedIn**: https://linkedin.com/in/adeel-ul-rehman-73a088294
- **GitHub**: https://github.com/Adeel-Ul-Rehman
