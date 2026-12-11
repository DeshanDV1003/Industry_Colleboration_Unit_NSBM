# NSBM Industry Collaboration Unit — Architecture Blueprint

> Platform for NSBM Green University's Industry Collaboration Unit (Faculty of Computing).
> Connects **Students**, **Lecturers**, **Industry partners** and **Admins** around career
> pathways, industry tasks, interview practice, CVs and internships.
>
> Unit lead: **Ms. Pavithra Subhashini**, Senior Lecturer, Department of Software Engineering
> and Computer Security, Faculty of Computing.

This document is the **rulebook** for the codebase. Every change must follow it.

---

## 1. Stack

| Layer      | Technology                                                        |
|------------|-------------------------------------------------------------------|
| API        | Node.js 22+ (TypeScript, ESM), Fastify 5, JWT bearer auth (`jose`) |
| Data       | PostgreSQL 17 through Prisma 6 (database `nsbm_icu`)              |
| Identity   | Own user store (PBKDF2 password hashes), roles: `Student`, `Lecturer`, `Industry`, `Admin`, `Registrar` |
| Web        | React 19, Vite, TypeScript, Tailwind CSS, TanStack Query, Zustand, React Router |

| Service | URL                     |
|---------|-------------------------|
| API     | http://localhost:5300   |
| Web     | http://localhost:5301   |

The API runs on Linux (or any OS with Node.js); production uses the container in `deploy/api`.

---

## 2. Solution layout

```
Code/
├─ start.bat                        one-click (Windows dev): dev database, API + web
├─ docker-compose.yml               production: PostgreSQL, API, nginx web
├─ docs/                            architecture + guides
├─ server/                          Node.js API
│  ├─ prisma/                       schema.prisma + migrations
│  ├─ scripts/dev-database.ts       local PostgreSQL (embedded, no install) on port 5433
│  ├─ src/
│  │  ├─ domain/                    entities' rules, enums, roles — no dependencies
│  │  ├─ application/               use cases, DTOs, validation, interfaces
│  │  ├─ infrastructure/            Prisma, identity, JWT, e-mail, AI, Excel, seeding
│  │  ├─ api/                       HTTP surface: Fastify app, routes, binding, auth, problems
│  │  ├─ config/settings.ts         settings from the environment, refuses unsafe values
│  │  ├─ shared/                    dates and text helpers
│  │  └─ main.ts                    composition root: migrate, seed, start
│  └─ test/                         vitest unit tests
├─ tests/api/regression_test.py     API regression suite (769 checks)
└─ web/                             React client (+ Playwright e2e)
```

### Dependency rule (never broken)

```
api ──► application ──► domain
 └────► infrastructure ──► application
```

* **domain** knows nothing about other layers.
* **application** depends only on domain and on *interfaces it owns* (`application/common/interfaces.ts`:
  clock, current user, identity, sessions, cache, performance monitor, AI interviewer, e-mail, report writer, demo data).
* **infrastructure** implements those interfaces.
* **api** is thin: it binds HTTP to a use case. No business logic in routes.

---

## 3. Backend conventions

### 3.1 Domain (`server/src/domain`)

```
enums.ts         every enumeration (persisted and serialized as its name)
roles.ts         role names used by route access rules and seeding
entities/        state rules that belong to one aggregate (e.g. AI interview session, partner content)
rules/           pure, stateless business rules (skill signals, streaks, venue clashes, pattern checks …)
domainRuleError.ts  raised when a rule is broken (→ 400 problem)
```

* Partner-authored, moderated content (tasks, vacancies, events) shares one moderation lifecycle
  (Pending → Approved/Rejected, resubmit on edit, can-be-edited / can-be-reviewed).

### 3.2 Application (`server/src/application`)

```
common/
  errors.ts       NotFoundError, ForbiddenError, ValidationError, BusinessRuleError, BindingError
  validation.ts   declarative validators (same field keys and messages the web app expects)
  interfaces.ts   ports implemented by infrastructure; AppContext passed to every use case
  evidence/ moderation/ reports/ …  helpers shared by several features
features/<feature>/
  <useCase>.ts    one use case per file: input type, validator, handler
  <feature>Dtos.ts  response shapes for the feature
  *.ts            helpers shared by that feature's use cases only
```

Rules:

1. **One use case per file**. Nothing else goes in.
2. Use cases return DTOs, never database rows.
3. Validation is declarative and runs before the handler — handlers do not re-validate input shape.
4. Rule violations throw `BusinessRuleError`/`DomainRuleError`; missing data `NotFoundError`; role or ownership
   violations `ForbiddenError`.
5. Role access is declared on the route (`access`); ownership checks live in use cases.
6. When a projection needs a domain rule, load the data and apply the rule in memory rather than re-writing it in a query.

### 3.3 Infrastructure (`server/src/infrastructure`)

```
persistence/     Prisma client (UTC everywhere), request-scoped transactions
seed/            databaseSeeder (seed on start-up) + one seeder per area; seed/data/*.json is pure data
identity/        password hashing, sign-in lockout, server-side sessions (hashed tokens) and CSRF tokens
cache/           in-memory cache (TTL, size cap, single-flight) behind the Cache port
monitoring/      request, latency, database and process metrics; Prometheus text
email/           templates, senders (Off / File / Smtp), background dispatcher
ai/              Claude interviewer (Anthropic SDK), prompts and the strict feedback schema
reports/         Excel writer (exceljs)
services/        system clock, audit trail, hourly housekeeping, demo data reset
```

### 3.4 API (`server/src/api`)

```
app.ts           Fastify: helmet headers, cookies, CORS, request ids, rate limits, no-store caching, metrics and the
                 Activity audit trail per request, error → problem, health checks, /metrics
composition.ts   the services wired at start-up
http/            authentication (session cookie, CSRF, roles), session cookies, request binding (JsonReader, QueryReader), endpoint(), problem responses
routes/<feature>.ts  one file per feature; routes/index.ts registers them all under /api/v1
```

Error contract (all errors, RFC 7807):

```json
{ "status": 400, "title": "Validation failed", "detail": "...", "errors": { "Email": ["..."] } }
```

---

## 4. Web conventions (`web/`)

```
src/
  app/            App.tsx (providers), router.tsx, guards.tsx, layout/ (AppShell, Sidebar, Topbar, UserMenu)
                  — the only layer allowed to compose several features
  config/         brand.ts (name, colours, logo paths), navigation.ts (menu per role)
  components/
    ui/           design-system primitives: Button, Card, Badge, Input, Spinner, EmptyState …
    layout/       PageHeader and other feature-agnostic layout pieces
    brand/        BrandLogo
    evidence/     SkillEvidenceList, MatchMeter (match always shown with its responsible-use note)
    ModerationStatusBadge, ApplicationStatusBadge
    feedback/     Toaster + toast()
    ui/controlClass.ts  shared style for native inputs/selects/textareas (used with FormField)
  features/<feature>/
    api/          TanStack Query hooks + request functions for that feature only
    components/   components used only inside the feature
    pages/        route-level pages (default export)
    types.ts      feature types mirroring API DTOs
    index.ts      public surface — the only file other code may import from
  lib/            http client, cn(), formatters, download, queryKeys (shared query-key roots),
                  formErrors (maps API validation errors onto react-hook-form fields)
  types/          API enums shared by several features
  stores/         global client state only (auth, theme, ui)
  styles/         globals.css (NSBM design tokens + component classes)
```

Rules:

1. **Feature isolation** — a feature never imports another feature's internals; it may import
   another feature's `index.ts` only. Shared code is
   promoted to `components/`, `lib/` or `config/`.
2. **Server state lives in TanStack Query**; Zustand only holds client state (session, theme, UI).
   Queries about the signed-in user's own data use keys starting with `ME` (`lib/queryKeys.ts`), so
   one invalidation refreshes them all when the user's learning context changes.
3. **No hard-coded colours** in components — use the CSS variables / Tailwind tokens from
   `styles/globals.css` and `tailwind.config.ts`.
4. **No inline API URLs** in components — every call goes through `features/<x>/api`.
5. Pages are lazy-loaded from `app/router.tsx`; navigation per role comes from `config/navigation.ts`.
   A menu item is flipped to `ready: true` in the same change that adds its route.
6. Colours come from CSS variables, so Tailwind opacity modifiers (`bg-primary/20`) do not work —
   use the `*-soft` tokens instead.

---

## 5. Brand

Source: nsbm.ac.lk design tokens.

| Token           | Hex       | Use                          |
|-----------------|-----------|------------------------------|
| NSBM Blue 600   | `#0B5CAD` | primary actions, links       |
| NSBM Blue 800   | `#0B3C70` | headers, sidebar emphasis    |
| NSBM Blue 950   | `#071E3A` | dark surfaces                |
| NSBM Green 600  | `#168550` | accent, success, progress    |
| NSBM Green 500  | `#1FA463` | gradients, highlights        |
| Neutral 50      | `#F5F8FC` | page background              |
| Neutral 900     | `#172232` | headings                     |

Brand gradient: `linear-gradient(120deg, #0A4A8C 0%, #1A6FD1 50%, #1FA463 100%)`.
Logo files live in `web/public/brand/`.

---

## 6. Feature map (from the IndustryReady feature guide)

| Portal    | Features                                                                                         |
|-----------|--------------------------------------------------------------------------------------------------|
| Student   | Dashboard, Career pathways, Skills baseline, Roadmap, Readiness & gaps, Task library, Task workbench, Knowledge check, Team simulation, Mentor center, Portfolio, Interview prep (soft skills), Technical interview, Interview report, CV studio, Career center (internships), Applications, Planner |
| Lecturer  | Student directory, Student insights, Task assignment, Support signals, Feedback notes, Interview review, Research analytics |
| Industry  | Industry challenges, Task skills, Vacancies (industry hub), Applications review, Shortlist/invite, Candidate review, Mentor replies |
| Admin     | Task approval, Vacancy approval, Research overview, Settings / demo reset, Users (create/edit any role, deactivate, reset passwords, CSV student import), Analytics, Reports, Audit log, Announcements to everyone or one group, Hall allocations (read-only) |
| Assistant Registrar | Venues (halls, labs, auditoriums, event halls), Hall allocations: lecture halls to cohorts (weekly repeats) and halls to partner or Unit events, with capacity, teaching-hours, hall and cohort clash checks |

### Build milestones

| # | Milestone                                   |
|---|---------------------------------------------|
| 1 | Foundation: solution, auth, roles, branded shell, login, role dashboards — **done** |
| 2 | Catalogue: career paths, skills, roadmap, baseline, student overview — **done**   |
| 3 | Industry tasks: create → approve → library → workbench → knowledge check — **done** |
| 4 | Vacancies & applications: create → approve → match → apply → track; readiness; candidate review — **done** |
| 5 | Interviews: soft skills (+ follow-ups, optional voice/camera), technical, report + practice log — **done** |
| 6 | CV studio + keyword finder, planner, mentor center, partner reviews, team simulation, portfolio — **done** |
| 7 | Lecturer directory/insights, support signals, notes, assignments, interview review, research analytics, admin settings + demo reset — **done** |
| 8 | Year calendar: admin plans events, task releases, career-plan milestones, interview drives; every role sees its own view with personal dates merged — **done** |
| 9 | Notifications centre (bell, page, written in the same save as the change) + live weekly digest on every dashboard — **done** |
| 10 | Industry events & hackathons: partner hosting with Unit approval, registration and places, teams with join codes, attendance, verifiable certificates (public /verify page), on the calendar — **done** |
| 11 | AI interviewer (Claude behind `IAiInterviewer`, follow-ups, rubric feedback via structured outputs, consent, private to the student) + on-device camera coaching (MediaPipe: framing, facing the camera, light, steadiness; pace and filler words) — no recording, no cheating or emotion scoring — **done** |
| 12 | Skill badges (requested from practice evidence, reviewed by lecturers, verification codes), weekly practice streaks, roadmap levels, opt-in public profile card (/card/:slug) — **done** |
| 13 | Public showcase homepage at / (live aggregate stats, career paths, open internships, public events, opt-in student profiles) + rate-limited partner enquiry form with honeypot and admin inbox — **done** |
| 14 | Playwright end-to-end suite (web/e2e): public pages, sign-in and role guards, every sidebar page per portal, student journey, cross-portal approvals, calendar, events, badges, AI interviewer state — **done** |
| 15 | Assistant Registrar portal: venues, hall allocation for lectures (cohort = programme + year) and events, clash and capacity rules (`VenueBookingRules`), everyone affected notified (cohort, registered students, host company, admins); students see their halls on the calendar; admin announcements to everyone or one group — **done** |
| 16 | User management: admin creates and edits accounts for every role (account + role profile saved in one transaction), deactivates/reactivates (open sessions stop at once via a token check; never yourself or the last admin), resets passwords, imports a cohort from CSV with a per-row report; everyone can change their own password; demo reset restores exactly the seeded accounts — **done** |
| 17 | Reports & exports: hall timetable (admin, registrar), event attendance and internship applications (admin), student participation as counts, never a ranking (admin, lecturers). Each report is one `ReportTable` served as JSON for preview and printing (save as PDF from the print dialog) or as a typed, filterable Excel file (`IReportFileWriter`, ClosedXML) — **done** |
| 18 | Audit log: `IAuditTrail` records approvals, account changes, password resets (never the password), hall allocations, announcements, calendar changes, partner application decisions, certificates and demo resets in the same save as the change; append-only (no edit/delete endpoint, kept through demo resets); admin page with area, search (incl. account e-mail), date filters, paging and Excel export — **done** |
| 19 | Deployment readiness: no secrets in committed settings (environment / user-secrets), the API refuses unsafe settings at start-up, real deployments seed no demo data and get their first admin from Bootstrap settings, UTC timestamps sent with `Z`, forwarded-headers support for the rate limiter, `/health/live` and `/health/ready`, security headers and HSTS, demo UI compiled out of production builds, Dockerfiles + docker-compose (PostgreSQL, API, nginx web) and [DEPLOYMENT.md](DEPLOYMENT.md) — **done** |
| 20 | E-mail notifications: a background `EmailDispatcher` treats the notifications table as an outbox (only committed notifications are e-mailed, one batched e-mail per person per cycle, failed sends retried), weekly digest on Monday mornings (Asia/Colombo), welcome e-mail for new accounts (never the password), security alerts always sent, calendar broadcasts kept in-app, per-person opt-out on a new My settings page, admin test e-mail. Senders: SMTP (MailKit), File (.eml inbox under `App_Data/mail` in development) or Off — **done** |
| 21 | Forgot-password self-service: e-mailed single-use links (1 hour, invalidated by any password change), identical answer and timing whether or not the address has an account (links queued and sent in the background), token never stored or logged, rate-limited endpoints, security alert and audit entry after a reset, Forgot/Reset password pages; demo reset restores the demo passwords — **done** |
| 22 | Analytics dashboard (admin, lecturers): weekly students practising and practice by kind, internship pipeline by company, event attendance, hall use for the next four weeks, roadmap progress by career path. Aggregates only; rates over fewer than 3 people are withheld (`PrivacyRules.MinGroupSize`). Hand-built SVG/HTML charts on validated colour tokens (`--viz-*`, separate light and dark steps), hover values, a table view on every chart — **done** |
| 23 | Production security and monitoring: server-side sessions in httpOnly SameSite=Strict cookies (hashed tokens, idle and absolute timeouts, revoked on sign-out, password change or reset and deactivation), CSRF tokens, account lockout, signed-in devices in My settings and "sign out everywhere" for admins; Security and Activity audit areas with IP addresses; no-store responses, an ETag on the public homepage, an in-memory cache for public and catalogue data; request ids, slow-request logging, System health page and Prometheus `/metrics` — **done** |

## 7. Responsible-use principles (from the guide)

* The platform never makes hiring or suitability decisions — people do.
* Match percentages count skill overlap only; they are labelled as such in the UI.
* Practice signals are not proof of skill; the UI says so where they appear.
* Camera/voice features are optional, nothing is recorded, text-only is always available.

---

## 8. Running locally

```
start.bat                      # installs dependencies (first run), starts the dev database, API and web
```

Manual (Node.js 22+):

```
npm install --prefix server
npm run db:dev --prefix server        # local PostgreSQL on :5433 (keeps running)
npm run dev --prefix server           # API :5300, applies migrations + seeds demo data
npm run dev --prefix web              # Web :5301
```

Settings come from environment variables (see `server/src/config/settings.ts`); in development a `server/.env`
file is read. A minimal one:

```
NODE_ENV=development
DATABASE_URL=postgresql://icu:icu-local-dev@localhost:5433/nsbm_icu?schema=public
```

In development, e-mails are written as `.eml` files to `server/App_Data/mail` (open them in any mail app); nothing is sent.
Deploying to a server: see [DEPLOYMENT.md](DEPLOYMENT.md).

New migration (after editing `server/prisma/schema.prisma`):

```
npm run prisma:migrate:dev --prefix server -- --name <Name>
```

Regression check (API running, demo mode on). Resets demo data, walks every portal's journeys and
role permissions, resets again, and exits non-zero on any failure:

```
python tests/api/regression_test.py
```

Unit tests (domain rules, AI interview flow with a fake AI, prompt/schema builder, reports, CSV import …):

```
npm test --prefix server
```

Browser end-to-end tests (Playwright, runs in the installed Microsoft Edge; starts the API and web servers if
they are not running). They reset the demo data before and after, so only run them against a demo database:

```
npm run test:e2e --prefix web          # all journeys
npm run test:e2e:report --prefix web   # open the HTML report (traces and screenshots of failures)
```

AI interviewer (optional). Without a key the page says it is not set up and points to the standard practice.
The key is never stored in source control: set the `ANTHROPIC_API_KEY` environment variable (or put it in
`server/.env`, which is git-ignored). `Anthropic__Model` defaults to `claude-opus-5-5`.
Only the student's typed answers are sent; camera coaching runs entirely in the browser. Its MediaPipe runtime is
copied into `web/public/mediapipe/` on `npm install`; the face model is loaded from Google's published URL unless
`VITE_FACE_MODEL_URL` points to a self-hosted copy.

Demo accounts (fictional, seeded by `seed/peopleSeeder.ts`):

| Role     | Email               | Password     |
|----------|---------------------|--------------|
| Admin    | icu.head@nsbm.demo  | Admin@123    |
| Lecturer | lecturer@nsbm.demo  | Lecturer@123 |
| Student  | student@nsbm.demo   | Student@123  |
| Industry | partner@nsbm.demo   | Industry@123 |
| Registrar | registrar@nsbm.demo (Assistant Registrar) | Registrar@123 |
| Industry | partner2@nsbm.demo (Serendib Software Labs), partner3@nsbm.demo (Ceylon QualityFirst) | Industry@123 |

Demo sign-in (`POST /api/v1/auth/demo-login`) is controlled by `Demo__Enabled` (on by default only when `NODE_ENV=development`);
the web shows demo controls when `VITE_DEMO_MODE=true` in `web/.env`.
