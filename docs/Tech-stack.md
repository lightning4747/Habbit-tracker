# Technology Stack & Core Decisions

## 1. Overview & Constraints
This document outlines the authoritative tech stack for the habit-tracking application. 
- **Architecture:** Decoupled SPA + REST API backend (designed for future mobile clients).
- **Type Safety:** End-to-end TypeScript (strict mode enforced).

## 2. Core Stack

| Layer | Technology | Key Decision / Justification |
| :--- | :--- | :--- |
| **Runtime & Lang** | Node.js LTS, TypeScript | Node LTS pinned via `.nvmrc`; strict mode enabled. |
| **Package Manager**| pnpm | Native workspace support, fast, deterministic. |
| **Frontend** | React, Vite, React Router | Static SPA. No SSR/Next.js required at this stage. |
| **UI & Styling** | Tailwind CSS, shadcn/ui | Component code owned in-repo (`/components/ui`). |
| **Backend** | NestJS (Express adapter) | Standard modular architecture: Controller -> Service -> Domain -> Repo. |
| **API Boundary** | REST + OpenAPI + Zod | OpenAPI auto-generated via NestJS; Zod for edge validation. |
| **Database** | PostgreSQL + Drizzle ORM | Drizzle for lightweight, fully type-safe SQL and migrations. |
| **Testing** | Vitest, Supertest, Playwright | Vitest (unit/domain), Supertest (API), Playwright (E2E). |
| **Edge & Infra** | Nginx, Docker, AWS/GCP | Nginx serves static web assets and proxies `/api/*` to NestJS. |
| **Observability** | Prometheus, Grafana, Pino | Structured JSON logs; standard RED metrics collected. |

## 3. Technology Exclusions
To maintain simplicity and prevent stack drift, the following are explicitly **not** used without an approved ADR (Architecture Decision Record):
- **Next.js / SSR:** Application is fully authenticated behind a login; SEO is non-critical.
- **ORM Alternatives (Prisma/TypeORM):** Drizzle is selected for performance and explicit SQL control.
- **GraphQL / gRPC:** REST + OpenAPI satisfies client needs and mobile extensibility.
- **Redis / Caching Layer:** Caching will only be introduced when concrete bottleneck metrics demand it.

## 4. Configuration & Secrets
- All environment-specific variables must be defined in `.env.example`.
- Secrets are managed via target cloud environment variables and must never be committed to source control.