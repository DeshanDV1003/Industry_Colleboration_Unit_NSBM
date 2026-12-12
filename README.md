# NSBM Industry Collaboration Unit Platform

A career and industry platform for the Industry Collaboration Unit of the Faculty of Computing at NSBM Green University. It brings **students**, **lecturers**, **industry partners** and **admins** together around career pathways, industry tasks, interview practice, CVs and internships.

**Live demo:** https://industry-colleboration-unit-nsbm.vercel.app. Pick a demo portal on the sign-in page. All data in the demo is fictional.

> The demo runs on free hosting, so the first request after a quiet spell can take up to a minute while the API wakes up.

## Features

- **Students:** a skills profile, a career roadmap and readiness score, CV Studio, a portfolio, practice tasks and team simulations, and achievements
- **AI interviewer:** mock interviews with feedback, powered by Claude. This is optional and turned off when no API key is set.
- **Industry partners:** vacancies, industry tasks, candidate review, interviews and feedback on students
- **Lecturers:** mentoring, moderation and progress tracking for their students
- **The Unit:** events, venues, a calendar, announcements, research, a showcase, analytics, reports and an audit log
- Roles and permissions for Student, Lecturer, Industry, Admin and Registrar, with session limits, CSRF protection and rate limiting
- Excel exports, e-mail notifications, and layouts that work on a phone

## Tech stack

| Layer | Technology |
|---|---|
| Web | React 19, Vite, TypeScript, Tailwind CSS, TanStack Query, Zustand, React Router |
| API | Node.js 22, Fastify 5, TypeScript, Zod |
| Data | PostgreSQL 17 through Prisma 6 |
| Tests | Vitest (API), Playwright (end-to-end) |
| Hosting | Vercel (web), Render (API), Neon (database), with CI/CD on GitHub Actions |

## Getting started

**On Windows, with one click:** run `start.bat`. On the first run it installs the dependencies. Each time, it starts a local PostgreSQL that needs no install, the API and the web app, then opens:

| Service | URL |
|---|---|
| Web | http://localhost:5301 |
| API | http://localhost:5300 |
| Database viewer (Prisma Studio) | http://localhost:5555 |

**Starting it by hand:**

```bash
npm install --prefix server
npm install --prefix web
npm run db:dev --prefix server   # local PostgreSQL on port 5433
npm run dev --prefix server      # API
npm run dev --prefix web         # web app
```

**In production with Docker:** copy `.env.example` to `.env`, fill in every value, then run:

```bash
docker compose up -d
```

## Project layout

```
server/   Node.js API (Fastify, Prisma schema and migrations)
web/      React web app
deploy/   container files for the API and web
docs/     architecture, deployment and user guides
tests/    end-to-end tests
```

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Free hosting setup](docs/HOSTING-FREE.md)

## Author

Built by [Deshan Vimukthi](https://github.com/DeshanDV1003).
