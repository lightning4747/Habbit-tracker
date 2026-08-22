# Implementation Roadmap & Task Plan

This document defines the sequential implementation phases for the habit-tracking application, detailing goals, tasks, required source-of-truth documents, execution modes, worker scopes, and definitions of done.

---

## Roadmap Overview

```text
Phase 1: Project Setup & Database Schema Foundation
  │
  ▼
Phase 2: Shared Contracts & Core Domain Models
  │
  ▼
Phase 3: Backend Infrastructure & Module Setup
  │
  ▼
Phase 4: Authentication, Authorization & User Sessions
  │
  ▼
Phase 5: Core Domain Modules (Habit, Goal, Tracking)
  │
  ▼
Phase 6: Frontend SPA Setup & UI Component Layer
  │
  ▼
Phase 7: Analytics Engine & Heatmap Visualizations
  │
  ▼
Phase 8: Security Hardening, Verification & CI/CD Pipeline
  │
  ▼
Phase 9: Production Deployment & Observability Setup
```

---

## Phase 1: Project Setup & Database Schema Foundation

### Goal
Initialize monorepo/package layout, set up local PostgreSQL development environment via Docker Compose, and implement database tables using Drizzle ORM.

### Features / Tasks
- Initialize repository dependencies, TypeScript configuration, and ESLint/Prettier tooling.
- Configure Docker Compose (`docker-compose.yml`) for local PostgreSQL database instance.
- Define Drizzle ORM schema for `users`, `user_sessions`, `goals`, `habits`, `occurrences`, and `occurrence_logs`.
- Configure migration scripts (`drizzle-kit generate` / `drizzle-kit migrate`) and database connection handles.

### Required Source-of-Truth Docs
- Refer to `docs/DB-DESIGN.md` before implementation for table definitions, constraints, and indexes.
- Refer to `docs/Tech-stack.md` before implementation for package and ORM selections.

### Required Skills
- `.agents/skills/postgresql-table-design/SKILL.md`

### Execution Mode
`Single Worker` (Contract Foundation)

### Dependencies / Prerequisites
None.

### Definition of Done
- `docker-compose up -d` starts local PostgreSQL instance cleanly.
- `drizzle-kit generate` produces clean PostgreSQL migrations.
- Database connection connects cleanly and applies migrations (`pnpm run migrate`).
- `pnpm typecheck` passes with zero schema type errors.

---

## Phase 2: Shared Contracts & Core Domain Models

### Goal
Implement pure domain models, Value Objects, and shared TypeScript DTO interfaces across backend and frontend.

### Features / Tasks
- Implement pure domain aggregate entities: `Habit`, `Occurrence`, `Goal`, `User`.
- Implement `Schedule` strategy models (Daily and Weekly schedule rules).
- Define shared API request/response DTOs and Zod validation schemas.

### Required Source-of-Truth Docs
- Refer to `docs/ARCHITECTURE.md` Section 3 & 4 for Clean Architecture domain model boundaries.
- Refer to `docs/API_SPECIFICATION.md` Section 1 & 2 for request/response JSON payload schemas.
- Refer to `docs/Requirements/FUNCTIONAL_REQUIREMENTS.md` Section 3 & 4 for occurrence and schedule rules.

### Execution Mode
`Contract-First Parallel` (Shared DTO contracts committed first)

### Dependencies / Prerequisites
Phase 1 (Database Schema Foundation).

### Definition of Done
- Domain entities validate state invariants (`pending`, `completed`, `skipped`) in pure unit tests.
- Zod pipes validate DTO contracts cleanly.
- `pnpm test:unit` passes with 95%+ domain test coverage.

---

## Phase 3: Backend Infrastructure & NestJS Core Setup

### Goal
Establish the NestJS backend application shell, dependency injection modules, global pipes, filters, and interceptors.

### Features / Tasks
- Configure NestJS app instance, Express adapter, and CORS settings.
- Implement global `ZodValidationPipe`, exception filters, and Pino structured logging interceptor.
- Setup base repository interfaces (`IBaseRepository`) and Drizzle ORM database context module.
- Setup `@nestjs/schedule` module for background cron tasks.

### Required Source-of-Truth Docs
- Refer to `docs/ARCHITECTURE.md` Section 3.2 for NestJS framework integration constructs.
- Refer to `docs/OBSERVABILITY.md` Section 2 for Pino structured logging and redaction rules.

### Required Skills
- `.agents/skills/nestjs-best-practices/SKILL.md`

### Execution Mode
`Single Worker`

### Dependencies / Prerequisites
Phase 2 (Shared Contracts & Core Domain Models).

### Definition of Done
- NestJS application starts cleanly on `http://localhost:3000`.
- Health check endpoints `GET /api/health` and `GET /api/health/readiness` return `200 OK`.
- `pnpm typecheck` and `pnpm lint` pass cleanly.

---

## Phase 4: Authentication, Authorization & User Sessions

### Goal
Implement secure user registration, Argon2id credential verification, dual-token JWT/cookie strategy, user context guards, and password recovery / account reset flow.

### Features / Tasks
- Implement `AuthModule`, `AuthService`, and `AuthController`.
- Implement Argon2id password hashing and constant-time password comparison.
- Implement 15-minute Access JWT generation and 30-day `HttpOnly` Refresh Token cookie handling.
- Implement `user_sessions` refresh token hash storage and token rotation logic on `POST /api/auth/refresh`.
- Implement `JwtAuthGuard`, Passport JWT strategy, and `@CurrentUser()` decorator.
- **Password Recovery & Account Reset**: Implement request reset endpoint (`POST /api/auth/forgot-password`), short-lived single-use hashed reset tokens (`reset_token_hash`, 15-min expiry), reset password endpoint (`POST /api/auth/reset-password`), and session invalidation (purging existing `user_sessions` rows upon password update).
- **Email Delivery Adapter Interface**: Define email sender interface (`IEmailService`) with mock/console implementation for local/testing environments (email provider selection marked as an evaluation dependency).
- **Automated Security Tests**: Add unit and integration tests covering the complete password reset lifecycle and security failure cases (invalid/expired tokens, timing-safe enumeration prevention, rate-limit enforcement, session invalidation).

### Required Source-of-Truth Docs
- MUST refer to `docs/SECURITY.md` before implementation for password security, rate limiting, and reset token security.
- MUST refer to `docs/AUTHENTICATION_AND_AUTHORIZATION.md` before implementation for dual-token lifecycle, session invalidation, and cookie security settings (`Secure; HttpOnly; SameSite=Strict`).
- Refer to `docs/API_SPECIFICATION.md` Section 2 for auth endpoint contracts.
- Refer to `docs/Requirements/FUNCTIONAL_REQUIREMENTS.md` Section 17 for authentication requirements.

### Required Skills
- `.agents/skills/nestjs-best-practices/SKILL.md`

### Execution Mode
`Single Worker` (Critical Security Isolation)

### Dependencies / Prerequisites
Phase 3 (Backend Infrastructure & NestJS Core Setup).

### Definition of Done
- `POST /api/auth/register`, `/login`, `/refresh`, `/logout`, `/forgot-password`, and `/reset-password` execute per specification.
- Password reset token is single-use, expires in 15 minutes, and invalidates active user refresh sessions upon successful reset.
- Unit and integration test suite covers successful reset, expired token rejection, user enumeration prevention, and session invalidation.
- Refresh token cookie returns with `HttpOnly; Secure; SameSite=Strict` flags.
- Private endpoints reject requests without a valid Bearer JWT (`401 Unauthorized`).
- Sensitive fields (`password_hash`, `refresh_token_hash`, `reset_token_hash`) are sanitized from responses and Pino logs.

---

## Phase 4B: Optional / Deferred External Auth Providers (OAuth / OIDC)

### Goal
Evaluate and optionally support external OAuth/OIDC login providers (e.g. Google OAuth) without replacing or altering the application's primary username/password authentication system.

### Features / Tasks
- Evaluate free-tier OAuth/OIDC provider limits, security trade-offs, and architecture compatibility before any implementation.
- If approved via an Architecture Decision Record (ADR), implement external provider passport strategy (e.g., `google-oauth20`) mapping authenticated external profiles to local `users` entities.
- Ensure external auth flows issue the application's standard 15-minute Access JWT and 30-day Refresh Token cookie without bypassing local session management or user data isolation.

### Required Source-of-Truth Docs
- MUST refer to `docs/SECURITY.md` and `docs/AUTHENTICATION_AND_AUTHORIZATION.md` for session mapping and token issuance rules.
- Refer to `docs/Tech-stack.md` for provider exclusions and trade-off evaluation rules.

### Required Skills
- `.agents/skills/nestjs-best-practices/SKILL.md`

### Execution Mode
`Single Worker` (Deferred / Non-Critical Path)

### Dependencies / Prerequisites
Phase 4 (Core Authentication & Password Recovery).

### Definition of Done
- Free-tier provider limits and architectural trade-offs are documented and approved.
- External provider integration (if implemented) maps profiles to internal `users` records without degrading local password authentication or user data isolation.

---

## Phase 5: Core Domain Backend Modules (Habit, Goal, Tracking)

### Goal
Implement business logic controllers, application services, and repository implementations for Habits, Goals, and Occurrences.

### Features / Tasks
- **Habit Module**: Implement CRUD endpoints, schedule configuration validation, and active status state.
- **Goal Module**: Implement goal grouping endpoints and habit assignment management.
- **Tracking / Occurrence Module**: Implement occurrence query endpoints, 1-tap completion (`POST /api/occurrences/:id/complete`), manual skip (`POST /api/occurrences/:id/skip`), and undo (`POST /api/occurrences/:id/undo`).
- **Auto-Skip Cron Task**: Implement scheduled background task transitioning expired `pending` occurrences to `skipped`.

### Required Source-of-Truth Docs
- Refer to `docs/ARCHITECTURE.md` Section 2 & 6 for module responsibilities and sequence data flows.
- Refer to `docs/API_SPECIFICATION.md` Section 3, 4 & 5 for REST route definitions.
- Refer to `docs/DB-DESIGN.md` Section 3 & 4 for query parameters and `WHERE user_id = $userId` isolation rules.
- MUST refer to `docs/SECURITY.md` for IDOR prevention and user resource isolation rules.

### Required Skills
- `.agents/skills/nestjs-best-practices/SKILL.md`
- `.agents/skills/postgresql-table-design/SKILL.md`

### Execution Mode
`Parallel Workers` (Non-overlapping module file boundaries)

### Parallel Worker Assignments & Scopes
* **Backend Worker A (Habit & Goal)**: `src/modules/habit/`, `src/modules/goal/`
* **Backend Worker B (Tracking & Scheduler)**: `src/modules/tracking/`, `src/jobs/`

### Dependencies / Prerequisites
Phase 4 (Authentication, Authorization & User Sessions).

### Definition of Done
- Habit, Goal, and Occurrence endpoints pass integration tests via Supertest.
- Scheduled auto-skip cron task transitions past pending occurrences to skipped via Application Service methods.
- Attempting to access another user's resources returns `404 Not Found`.

---

## Phase 6: Frontend SPA Setup & UI Component Layer

### Goal
Build the static React SPA frontend shell, authentication state management, dashboard UI, habit tracking views, and SEO meta configuration.

### Features / Tasks
- Configure Vite build setup, React Router, Tailwind CSS, and shadcn/ui primitives.
- Build authentication views (Register, Login) and JWT memory / cookie token management.
- Build Dashboard / Today's View (`GET /api/occurrences/today`) with 1-tap completion, skip, and undo.
- Build Habit and Goal management views (creation modals, edit, active toggles).
- **SEO Configuration**: Configure page titles, meta descriptions, Open Graph metadata, canonical URLs, static `robots.txt`, and `sitemap.xml`. Add `noindex, nofollow` meta tags to prevent authenticated application pages from being indexed by search engines.

### Required Source-of-Truth Docs
- Refer to `docs/Tech-stack.md` Section 2 & 3 for Vite/React SPA conventions and SSR/Next.js exclusions.
- Refer to `docs/ARCHITECTURE.md` Section 1.1 for SPA deployment boundary.
- Refer to `docs/API_SPECIFICATION.md` for backend endpoint shapes.
- Refer to `docs/Requirements/FUNCTIONAL_REQUIREMENTS.md` Section 12 for Dashboard UI interaction requirements.
- MUST refer to `docs/SECURITY.md` Section 6 for frontend token handling and XSS prevention.

### Required Skills
- `.agents/skills/vercel-react-best-practices/SKILL.md`

### Execution Mode
`Parallel Workers` (Frontend UI independent from backend development)

### Parallel Worker Assignments & Scopes
* **Frontend Worker A (Auth & Shell)**: `src/features/auth/`, `src/components/layout/`
* **Frontend Worker B (Dashboard & Tracking)**: `src/features/dashboard/`, `src/features/tracking/`
* **Frontend Worker C (Habit & Goal Management)**: `src/features/habits/`, `src/features/goals/`

### Dependencies / Prerequisites
Phase 2 (Shared Contracts) & Phase 5 (Core Backend APIs).

### Definition of Done
- User can register, login, view today's scheduled habits, and perform 1-tap completion / skip / undo.
- Light/Dark theme switching functions smoothly.
- Static `robots.txt` and `sitemap.xml` are served correctly; authenticated app pages enforce `noindex, nofollow`.
- `pnpm build` generates a clean Vite bundle with zero TypeScript/lint errors.

---

## Phase 7: Analytics Engine & Heatmap Visualizations

### Goal
Implement streak calculation engines, consistency metric aggregators, and contribution heatmap chart visualizations.

### Features / Tasks
- **Backend Analytics Module**: Implement `StreakEngine` (habit & goal streaks), `ConsistencyCalculator` (30-day, 90-day, all-time), and contribution heatmap data aggregation APIs.
- **Frontend Visualization**: Build GitHub-style yearly contribution heatmap grid and habit/goal analytics detail views.

### Required Source-of-Truth Docs
- Refer to `docs/Requirements/FUNCTIONAL_REQUIREMENTS.md` Section 6, 7, 9 & 10 for streak rules, consistency formulas, and heatmap display specs.
- Refer to `docs/API_SPECIFICATION.md` Section 6 for analytics endpoint contracts.
- Refer to `docs/ARCHITECTURE.md` Section 2 for Analytics module isolation boundaries.

### Required Skills
- `.agents/skills/nestjs-best-practices/SKILL.md`
- `.agents/skills/vercel-react-best-practices/SKILL.md`

### Execution Mode
`Parallel Workers`

### Parallel Worker Assignments & Scopes
* **Backend Worker (Analytics API)**: `src/modules/analytics/`
* **Frontend Worker (Heatmap & Detail Views)**: `src/features/analytics/`, `src/components/charts/`

### Dependencies / Prerequisites
Phase 5 (Core Domain Backend) & Phase 6 (Frontend SPA).

### Definition of Done
- Streaks break accurately when scheduled requirements are skipped or unfulfilled.
- Contribution heatmap accurately renders completion percentages per date cell.
- Habit and Goal detail views display 30-day, 90-day, and overall consistency stats correctly.

---

## Phase 8: Security Hardening, Verification & CI/CD Pipeline

### Goal
Configure automated security scanning, end-to-end testing suites, Nginx security headers, and GitHub Actions CI pipelines.

### Features / Tasks
- Implement Playwright E2E tests for critical user journeys (Register -> Create Habit -> Complete -> Check Analytics).
- Configure NestJS `@nestjs/throttler` rate limiting (10 req/min on `/api/auth/*`).
- Configure Nginx reverse proxy configuration with TLS 1.3/1.2, CSP headers, and request body size caps (100KB).
- Create GitHub Actions workflow (`.github/workflows/ci.yml`) enforcing pipeline stages (`install -> lint -> typecheck -> test -> security scan -> build`).

### Required Source-of-Truth Docs
- MUST refer to `docs/SECURITY.md` for OWASP mitigations, rate limiting, and security checklist verification.
- MUST refer to `docs/TESTING_STRATEGY.md` for E2E testing scenarios and coverage thresholds (95% domain, 80% app).
- Refer to `docs/CI_CD.md` for GitHub Actions workflow stage order.
- Refer to `docs/DEPLOYMENT.md` for Nginx proxy configuration rules.

### Required Skills
- `.agents/skills/playwright-best-practices/SKILL.md`

### Execution Mode
`Parallel Workers`

### Parallel Worker Assignments & Scopes
* **Testing Worker (E2E Tests)**: `tests/e2e/`
* **DevOps Worker (CI Pipeline & Nginx)**: `.github/workflows/`, `nginx/`

### Dependencies / Prerequisites
Phases 1 through 7.

### Definition of Done
- All unit, integration, and Playwright E2E tests pass cleanly (`pnpm test:e2e`).
- `pnpm audit` reports zero high/critical vulnerabilities.
- GitHub Actions CI pipeline passes all stages on pull requests.

---

## Phase 9: Production Deployment & Observability Setup

### Goal
Build production Docker containers, execute database migrations in production, and set up Prometheus metrics and Pino logging.

### Features / Tasks
- Build production Docker image using `node:lts-alpine` base image.
- Configure production container startup script to run `drizzle-kit migrate` before starting NestJS.
- Verify Prometheus HTTP RED metrics scraping and health readiness probes (`GET /api/health/readiness`).
- Verify production database backup automation meeting Recovery Point Objective (RPO: 24h) and Recovery Time Objective (RTO: 4h).

### Required Source-of-Truth Docs
- Refer to `docs/DEPLOYMENT.md` for production container specs, environment secret injection, and RPO/RTO requirements.
- Refer to `docs/OBSERVABILITY.md` for Prometheus metrics and production alert conditions.
- Refer to `docs/Requirements/NON_FUNCTIONAL_REQUIREMENTS.md` Section 7 & 10.

### Execution Mode
`Single Worker`

### Dependencies / Prerequisites
Phase 8 (Security Hardening & CI/CD).

### Definition of Done
- Production Docker container builds cleanly (`docker build`).
- Container passes health checks and executes database migrations on launch.
- Pino logs output structured JSON without sensitive credential leakage.
- Disaster recovery procedures verified against RPO (24h) and RTO (4h) targets.
