# Technology Stack

## 1. Purpose

This document defines the technologies, frameworks, libraries, development tools, infrastructure components, and engineering conventions selected for the habit-tracking application.

The stack is designed for a production-oriented web application with a clean API boundary for future mobile clients.

Detailed system architecture, database design, API contracts, deployment procedures, and security controls are defined separately.

## 2. Technology Selection Principles

The stack prioritizes:

- Type safety
- Maintainability
- Testability
- Explicit domain modeling
- Production maturity
- Clear separation of concerns
- Portability
- Security
- Observability
- Reproducible development and deployment

The project shall avoid introducing multiple technologies that solve the same problem without a documented reason.

## 3. Stack Summary

| Layer | Technology |
|---|---|
| Runtime | Node.js LTS |
| Language | TypeScript |
| Package manager | pnpm |
| Frontend | React |
| Frontend build tool | Vite |
| Routing | React Router |
| Styling | Tailwind CSS |
| UI primitives | shadcn/ui |
| Backend | NestJS |
| API | REST |
| API contract | OpenAPI |
| Runtime validation | Zod |
| ORM/database toolkit | Drizzle ORM |
| Database | PostgreSQL |
| Reverse proxy | Nginx |
| Containers | Docker |
| Local orchestration | Docker Compose |
| Unit testing | Vitest |
| HTTP/integration testing | Supertest |
| E2E testing | Playwright |
| Linting | ESLint |
| Formatting | Prettier |
| Static analysis | SonarQube |
| Metrics | Prometheus |
| Dashboards | Grafana |
| Logging | Structured logging |
| CI/CD | GitHub Actions |
| Version control | Git |
| Parallel development | Git worktree |
| Deployment | AWS or Google Cloud |
| Documentation | Markdown |

## 4. Runtime and Language

### 4.1 Node.js

Node.js shall be the backend runtime and primary JavaScript execution environment.

The project shall use an actively supported Node.js LTS release. The required version shall be pinned through repository runtime configuration so local development and CI use the same runtime family.

The application shall not depend on developer-specific globally installed runtime versions.

### 4.2 TypeScript

TypeScript shall be the primary language for frontend, backend, domain, infrastructure, and test code.

Strict type checking shall be enabled.

The project shall avoid unnecessary use of `any`. TypeScript shall provide compile-time guarantees, while runtime inputs shall still be validated explicitly.

## 5. Package Management

### 5.1 pnpm

pnpm shall be the project's package manager.

pnpm provides deterministic dependency management, efficient installation, and native workspace support suitable for a repository that may contain multiple applications or packages.

The repository shall commit `pnpm-lock.yaml`.

CI installations shall use the lockfile deterministically.

The package-manager version shall be pinned.

If the project adopts a monorepo structure, pnpm workspaces may be used through `pnpm-workspace.yaml`.

Potential structure:

```text
apps/
├── web/
└── api/

packages/
├── shared/
├── validation/
└── config/
```

A monorepo is an architectural option, not a requirement.

## 6. Frontend

### 6.1 React

React shall be used for the web user interface.

React shall implement:

- Dashboard
- Habit views
- Goal views
- Analytics
- Contribution charts
- Forms
- Navigation
- Settings

Critical business rules shall remain on the backend rather than being implemented exclusively in the client.

### 6.2 Vite

Vite shall be the frontend development server and production build tool.

The application is primarily an authenticated application and does not currently require server-side rendering or SEO-driven public pages. React + Vite therefore provides a clean client/server separation without introducing server features that are not currently required.

The production frontend shall be buildable as static assets suitable for Nginx.

### 6.3 React Router

React Router shall provide client-side navigation.

The route structure will cover areas such as:

```text
/
├── dashboard
├── habits/:habitId
├── goals/:goalId
└── settings
```

Exact routes shall be defined in the architecture/API documentation.

## 7. Frontend Styling

### 7.1 Tailwind CSS

Tailwind CSS shall be the primary styling system.

It shall provide:

- Responsive layouts
- Spacing
- Typography
- Theme support
- Dark mode
- Consistent visual primitives

### 7.2 shadcn/ui

shadcn/ui shall provide reusable UI primitives where appropriate.

Potential components include:

- Buttons
- Dialogs
- Dropdowns
- Forms
- Inputs
- Tabs
- Cards
- Tooltips
- Menus
- Tables

The application shall own and customize the component source rather than treating the UI layer as an opaque runtime dependency.

The visual design system shall remain application-owned.

## 8. Backend

### 8.1 NestJS

NestJS shall be the backend application framework.

NestJS provides modules, dependency injection, controllers, guards, interceptors, configuration, testing support, and OpenAPI integration.

The backend shall not place business logic directly inside HTTP controllers.

The intended flow is:

```text
HTTP Request
    ↓
Controller
    ↓
Application Service
    ↓
Domain Logic
    ↓
Repository
    ↓
Drizzle
    ↓
PostgreSQL
```

NestJS supports Express and Fastify adapters. The default adapter shall be used unless a separate architecture decision establishes a reason to select Fastify.

### 8.2 REST API

The backend shall expose a versioned REST API.

Initial namespace:

```text
/api/v1
```

The API shall be designed as a consumer-independent contract suitable for:

- Web frontend
- Future native mobile applications
- Future integrations

## 9. API Contract and Validation

### 9.1 OpenAPI

OpenAPI shall define the machine-readable API contract.

It shall document:

- Endpoints
- HTTP methods
- Parameters
- Request bodies
- Response schemas
- Authentication
- Error responses
- Status codes

NestJS's OpenAPI tooling shall be used to maintain the specification alongside the implementation.

### 9.2 Zod

Zod shall provide runtime validation at application boundaries.

It shall validate untrusted inputs such as:

- Request bodies
- Query parameters
- Route parameters where appropriate
- External configuration
- External service responses where applicable

The project shall distinguish:

```text
TypeScript
→ compile-time type safety

Zod
→ runtime validation

Domain logic
→ business invariants
```

Business rules shall not be hidden inside request schemas when they belong to the domain.

## 10. Database

### 10.1 PostgreSQL

PostgreSQL shall be the authoritative persistent datastore.

It shall store:

- Users
- Goals
- Habits
- Habit schedules
- Habit occurrences
- Completion state
- Skip state
- User preferences
- Historical activity

Relational constraints and transactions shall be used where required to preserve data integrity.

Historical activity shall remain stable when current habit configuration changes.

### 10.2 Drizzle ORM

Drizzle ORM shall provide type-safe database access and schema/migration management.

It shall handle:

- Schema definitions
- Queries
- Inserts
- Updates
- Transactions
- Migrations
- Database interaction

Business rules shall remain outside the persistence layer.

## 11. Domain Programming Model

The application shall use a multi-paradigm approach.

### 11.1 Stateful Domain Entities

Classes shall be used where stateful domain entities or controlled state transitions benefit from encapsulation.

Potential examples:

```text
Habit
Goal
Schedule
Occurrence
```

Classes shall not be introduced merely to satisfy an architectural pattern.

### 11.2 Functional Logic

Pure functions shall be preferred for deterministic calculations and transformations.

Examples:

```text
calculateConsistency()
calculateStreak()
calculateCompletionPercentage()
calculateWeeklyFulfillment()
calculateGoalStatistics()
transformOccurrenceData()
```

Core calculations should ideally produce the same output for the same input without depending on external mutable state.

### 11.3 Immutability

Immutable data structures shall be preferred where practical.

Historical records, calculation inputs, and value objects should not be mutated unnecessarily.

Mutation is permitted where it provides a clear architectural or performance benefit.

### 11.4 Domain Logic

Business-critical calculations shall be independently testable.

The streak engine is a core example:

```text
Historical occurrences
        ↓
Pure domain calculation
        ↓
Streak result
```

This keeps domain correctness independent from HTTP, database, and UI infrastructure.

## 12. Testing

### 12.1 Vitest

Vitest shall be the primary unit-testing framework.

Priority areas include:

- Streak calculations
- Schedule calculations
- Consistency calculations
- Date/time behavior
- Data transformations
- Domain invariants

### 12.2 Supertest

Supertest shall be used for HTTP/integration testing.

Tests shall cover:

- API endpoints
- Authentication
- Validation
- Authorization
- Status codes
- Response contracts

### 12.3 Playwright

Playwright shall provide browser-level E2E testing.

Critical journeys shall include:

```text
Register
  ↓
Login
  ↓
Create habit
  ↓
Complete habit
  ↓
View streak
  ↓
View contribution chart
```

Additional critical flows shall cover goals, skipping, expiration, schedule changes, and historical analytics.

## 13. Code Quality

### 13.1 ESLint

ESLint shall enforce TypeScript/JavaScript correctness and project conventions.

### 13.2 Prettier

Prettier shall provide deterministic formatting.

Formatting shall be automated rather than dependent on manual review.

### 13.3 TypeScript Strict Mode

Strict TypeScript checking shall be enabled and type errors shall fail CI.

### 13.4 SonarQube

SonarQube shall provide broader static analysis and code-quality monitoring.

It shall complement rather than replace:

- TypeScript
- ESLint
- Automated tests
- Code review

Quality gates may evaluate bugs, vulnerabilities, code smells, duplication, coverage, and maintainability. Exact thresholds shall be defined in CI/CD and NFR documentation.

## 14. Reverse Proxy and Web Server

### 14.1 Nginx

Nginx shall serve as the production-facing reverse proxy and web server.

Responsibilities include:

- TLS termination
- HTTPS enforcement
- Static frontend assets
- API reverse proxying
- Request-size limits
- Security headers
- Compression
- Access logging
- Basic rate limiting where required

Conceptually:

```text
Internet
   ↓
Nginx
   ├── /       → React static assets
   └── /api/*  → NestJS
```

The NestJS server shall not be directly exposed to the public internet when Nginx is acting as the production edge.

## 15. Containerization

### 15.1 Docker

Docker shall provide reproducible application environments.

Application components shall be containerized where appropriate.

Production images shall be reproducible from version-controlled Docker configuration.

### 15.2 Docker Compose

Docker Compose shall orchestrate local multi-service development.

A development environment may contain:

```text
nginx
web
api
postgres
```

Observability services may be enabled through an optional development profile.

Production deployment shall not be assumed to use Docker Compose merely because Compose is used locally.

## 16. Observability

### 16.1 Prometheus

Prometheus shall collect application and infrastructure metrics.

Initial metrics should include:

- Request count
- Request latency
- Error rate
- Runtime/process metrics
- Health indicators
- Database-related metrics where available

Metrics shall not expose sensitive user information.

### 16.2 Grafana

Grafana shall provide operational dashboards.

Initial dashboards should cover:

- API request rate
- API latency
- HTTP error rate
- Application health
- Resource utilization
- Database health where available

### 16.3 Structured Logging

Backend logs shall use structured machine-readable output.

Typical fields include:

```text
timestamp
level
service
request_id
route
status_code
duration
error
```

Sensitive information shall never be logged.

### 16.4 Future Tracing

Distributed tracing is not required initially.

The architecture should remain compatible with OpenTelemetry if tracing becomes valuable later.

## 17. CI/CD

### 17.1 GitHub Actions

GitHub Actions shall provide CI/CD automation.

The CI pipeline shall eventually execute:

```text
Install dependencies
    ↓
Type checking
    ↓
Linting
    ↓
Formatting verification
    ↓
Unit tests
    ↓
Integration tests
    ↓
Build
    ↓
Static analysis
    ↓
Security checks
```

Deployment automation shall be documented separately.

## 18. Version Control

### 18.1 Git

Git shall provide source control.

Development shall use feature branches. The primary branch shall remain stable.

### 18.2 Git Worktree

Git worktree shall be used when multiple branches need to be worked on simultaneously.

Example:

```text
habit-tracker/
habit-tracker-auth/
habit-tracker-habits/
habit-tracker-analytics/
```

Each worktree may represent a different branch while sharing repository history.

Worktree conventions shall be documented in the development workflow.

## 19. Deployment

### 19.1 Cloud

The initial production deployment shall target an AWS or Google Cloud always-free/free-tier offering where suitable.

The exact provider and services shall be selected during architecture and deployment design.

The application shall minimize unnecessary provider-specific coupling.

### 19.2 Portability

Core components shall remain portable:

```text
React frontend
NestJS backend
PostgreSQL
Nginx
Docker images
```

Cloud-specific configuration shall remain isolated where practical.

## 20. Environment Configuration

Environment-specific configuration shall be externalized.

Typical configuration includes:

```text
DATABASE_URL
API configuration
Authentication secrets
CORS configuration
Logging configuration
Observability configuration
Cloud credentials
```

Secrets shall never be committed to source control.

Secret-bearing environment files shall be excluded through `.gitignore`.

Production secrets shall be provided through the deployment environment or an appropriate secret-management mechanism.

## 21. Dependency Management

Dependencies shall be introduced only when they provide clear value.

The project shall maintain explicit boundaries:

```text
TypeScript
→ compile-time types

Zod
→ runtime validation

ESLint
→ linting

Prettier
→ formatting

SonarQube
→ broader static/code-quality analysis

Vitest
→ unit tests

Supertest
→ HTTP/integration tests

Playwright
→ browser E2E tests

Drizzle
→ database access

PostgreSQL
→ persistence
```

Dependency updates shall be evaluated for:

- Security
- Breaking changes
- Runtime compatibility
- Maintenance status
- License compatibility

## 22. Frontend/Backend Separation

The frontend shall communicate with the backend through the versioned REST API.

The backend shall not assume that the web frontend is its only consumer.

The intended future relationship is:

```text
React Web
     │
     ├── REST API
     │
Mobile App
     │
     └── REST API
```

Essential business logic shall therefore not exist exclusively in the frontend.

## 23. Technologies Not Selected

The following are not part of the initial stack unless a future Architecture Decision Record changes the decision:

- Next.js
- Bun as the application runtime
- Yarn
- MongoDB
- GraphQL
- Kubernetes
- Microservice architecture
- Native mobile frameworks
- Server-side rendering
- Vercel-specific backend functionality
- Redis without a concrete requirement

These are not inherently inferior technologies. They are excluded because they do not currently provide sufficient value relative to the selected architecture.

## 24. Future Technology Expansion

The architecture may later introduce:

- Native mobile clients
- OpenTelemetry tracing
- Redis when a concrete caching/coordination requirement exists
- Background job processing
- Managed PostgreSQL
- Cloud secret management
- Object storage
- Advanced alerting
- Additional monitoring infrastructure

Significant technology additions shall be evaluated against the existing architecture and documented through an Architecture Decision Record when appropriate.
