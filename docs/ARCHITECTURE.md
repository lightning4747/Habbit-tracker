# System Architecture

## 1. System Overview

The habit-tracking application is structured as a decoupled, multi-tier web system designed for fast performance, strong type safety, and clean separation of concerns.

### 1.1 Architecture Topology

The system consists of four primary deployment tiers:

1. **Client Tier (React SPA)**: A single-page web application providing the user interface, state management, and rendering.
2. **Edge / Gateway Tier (Nginx)**: Serves static assets, terminates SSL/TLS, and proxies API traffic to the backend application server.
3. **Application Tier (NestJS REST API)**: Modular backend server executing application services, domain business rules, authentication, and background scheduling.
4. **Persistence Tier (PostgreSQL Database)**: Relational database providing ACID-compliant persistence, indexed query execution, and user isolation.

An adjacent **Observability Stack** collects metrics and logs from the Gateway and Application tiers.

For specific technology choices, frameworks, and library selections, refer to [Tech-stack.md](Tech-stack.md). For operational capacity, performance, and security constraints, refer to [NON_FUNCTIONAL_REQUIREMENTS.md](Requirements/NON_FUNCTIONAL_REQUIREMENTS.md).

```mermaid
graph TD
    Client["React SPA (Web Client)"]
    Nginx["Nginx (Reverse Proxy & Static Web Host)"]
    NestJS["NestJS REST API (Application Server)"]
    DB[(PostgreSQL Database)]
    Obs["Observability (Prometheus & Pino Logs)"]

    Client -->|HTTPS / Static Assets| Nginx
    Client -->|HTTPS / REST API| Nginx
    Nginx -->|Proxy /api/*| NestJS
    NestJS -->|SQL / Drizzle ORM| DB
    NestJS -.->|Emit Metrics & Logs| Obs
    Nginx -.->|Access Logs| Obs
```

---

## 2. Backend Module Decomposition

The backend application is divided into cohesive, domain-aligned modules. Each module owns a specific business capability and encapsulates its internal data models, application services, and domain rules.

```mermaid
graph LR
    Auth["Auth Module"]
    Habit["Habit Module"]
    Goal["Goal Module"]
    Tracking["Tracking Module"]
    Analytics["Analytics Module"]
    Shared["Shared / Infra Module"]

    Habit --> Shared
    Goal --> Shared
    Tracking --> Habit
    Tracking --> Shared
    Analytics --> Tracking
    Analytics --> Habit
    Analytics --> Goal
    Analytics --> Shared
```

### 2.1 Module Responsibilities & Ownership

| Module | Architectural Ownership & Responsibilities | Key Domain Entities |
| :--- | :--- | :--- |
| **Auth** | User identity validation, session security, password hashing boundaries, and context injection into requests. | `User`, `UserSession` |
| **Habit** | Owns habit definitions, recurring schedule parameters (daily/weekly rules), and active state management as defined in [FUNCTIONAL_REQUIREMENTS.md](Requirements/FUNCTIONAL_REQUIREMENTS.md#32-habit). | `Habit`, `Schedule` |
| **Goal** | Manages logical groupings of habits without enforcing filesystem constraints as defined in [FUNCTIONAL_REQUIREMENTS.md](Requirements/FUNCTIONAL_REQUIREMENTS.md#33-goal). | `Goal` |
| **Tracking** | Owns expected occurrence generation, manual completion/skip recording, completion undo, and scheduled auto-expiry of incomplete occurrences. | `Occurrence`, `CompletionRecord` |
| **Analytics** | Computes derived streaks, contribution charts, consistency ratios, and historical trends strictly from historical occurrence records. | `Streak`, `ContributionMap`, `ConsistencyMetric` |
| **Shared / Infra** | Common cross-cutting concerns: base repository interfaces, domain exceptions, database context wrappers, logger decorators, and validation pipes. | `Result<T>`, `BaseRepository`, `DomainError` |

---

## 3. Layered Architecture

The application uses a layered architecture following Clean Architecture and dependency-inversion principles. Dependencies strictly point **inward** toward the Domain layer. Outer layers may depend on inner layers, but inner layers have zero awareness of outer infrastructure or transport details.

```mermaid
graph TD
    subgraph Layer1 ["1. Controller / Edge Layer"]
        C[NestJS Controllers & Zod Validation Pipes]
    end

    subgraph Layer2 ["2. Application Service Layer"]
        A[Application Services & Use Cases]
    end

    subgraph Layer3 ["3. Domain Model Layer"]
        D[Domain Entities, Value Objects & Domain Services]
    end

    subgraph Layer4 ["4. Repository Interface Layer"]
        RI[Repository Interfaces / Abstraction Contracts]
    end

    subgraph Layer5 ["5. Infrastructure & Persistence Layer"]
        PI[Drizzle ORM Repository Implementations & PostgreSQL]
    end

    C --> A
    A --> D
    A --> RI
    PI -.->|Implements| RI
    PI --> D
```

### 3.1 Layer Responsibilities & Constraints

* **Controller / Edge Layer**: Converts HTTP requests into validated DTOs using Zod schemas, delegates execution to Application Services, and maps domain results to standard HTTP responses. Contains no business logic.
* **Application Service Layer**: Orchestrates use case execution, controls transaction boundaries, invokes domain rules, and coordinates repository access. Has no dependency on HTTP controllers or ORM queries.
* **Domain Model Layer**: Pure TypeScript code containing core business rules, entity validations, schedule satisfaction logic, and state transitions. Zero external dependencies.
* **Repository Interface Layer**: Defines TypeScript interfaces detailing contract methods required for persistent storage access.
* **Infrastructure & Persistence Layer**: Implements repository interfaces using Drizzle ORM and executes SQL queries against PostgreSQL.

### 3.2 NestJS Framework Integration

To ensure idiomatic NestJS application development while respecting domain boundaries, backend modules leverage native NestJS constructs:

* **Controllers**: Route HTTP requests to application services and serialize DTO responses.
* **Guards**: Enforce authentication and request authorization boundaries before reaching controllers.
* **Pipes**: Handle request body transformation and runtime DTO validation using Zod schemas.
* **Interceptors**: Intercept requests/responses to log execution metrics, transform output formats, and handle response headers.
* **Exception Filters**: Catch unhandled application and domain exceptions, translating them into standardized HTTP error payloads.
* **Dependency Injection (DI)**: Injects repository implementations, services, and configuration objects into dependent classes using interface tokens.
* **Scheduler (`@nestjs/schedule`)**: Triggers cron jobs for background domain tasks such as auto-skipping expired occurrences.

---

## 4. Domain Boundaries

### 4.1 Bounded Context Isolation

Each domain module forms an isolated Bounded Context. Modules communicate exclusively across service boundaries or domain interface contracts.

1. **User Identity Boundary**: Isolate user identity data. Modules reference `userId` strictly as an immutable Value Object.
2. **Habit Lifecycle Boundary**: The Habit module owns schedule rules and active status. It does not store or manage individual completion logs.
3. **Occurrence Tracking Boundary**: The Tracking module references `habitId` as an external key but owns all occurrence status transitions (`pending`, `completed`, `skipped`).
4. **Analytics Boundary**: The Analytics module reads occurrence history. It never mutates habit definitions or occurrence records.

### 4.2 Module Persistence Boundaries

One module is strictly prohibited from directly accessing or mutating another module's persistence layer or repository entities. Cross-module data queries may use efficient SQL joins or read projections inside repository implementations, but writes and persistence logic must remain owned exclusively by the target module's repository.

---

## 5. Component Communication

Component interactions follow structured boundary patterns across the system:

```text
HTTP Client Request
    ↓ (OpenAPI / JSON)
Nginx Proxy
    ↓ (HTTP Route Dispatch)
NestJS Controller
    ↓ (Zod DTO Validation)
Application Service
    ↓ (Executes Domain Method)
Domain Model
    ↓ (Persists Aggregate State)
Repository Interface
    ↓ (Implements Interface via SQL)
Drizzle ORM Repository Implementation
    ↓ (Parameterized Query)
PostgreSQL Database
```

### 5.1 Communication Protocols & Abstractions

* **API Boundary**: REST over HTTPS using JSON payload schemas validated at runtime with Zod pipes. OpenAPI documents contract definitions automatically.
* **Application Boundary**: Direct TypeScript interface method invocation.
* **Repository Abstraction**: Application services accept repository interface abstractions via NestJS Dependency Injection, guaranteeing decoupling from Drizzle ORM.
* **Persistence Access**: Database operations run strictly through Drizzle ORM using parameterized queries to enforce data isolation and SQL injection prevention as specified in [NON_FUNCTIONAL_REQUIREMENTS.md](Requirements/NON_FUNCTIONAL_REQUIREMENTS.md#1-security).

---

## 6. Important Data Flows

### 6.1 Habit Creation Flow

```mermaid
sequenceDiagram
    autonumber
    actor Client as SPA / User
    participant Controller as HabitController
    participant Service as HabitApplicationService
    participant Domain as Habit Aggregate
    participant Repo as HabitRepository (Drizzle)

    Client->>Controller: POST /api/habits (CreateHabitDTO)
    Controller->>Controller: Validate request with Zod Pipe
    Controller->>Service: createHabit(userId, command)
    Service->>Domain: Habit.create(props)
    Domain-->>Service: Validated Habit instance
    Service->>Repo: save(habit)
    Repo-->>Service: Saved Habit
    Service-->>Controller: HabitDTO
    Controller-->>Client: 201 Created (JSON Response)
```

### 6.2 Logging & Updating an Occurrence

```mermaid
sequenceDiagram
    autonumber
    actor Client as SPA / User
    participant Controller as TrackingController
    participant Service as OccurrenceApplicationService
    participant Domain as Occurrence Aggregate
    participant Repo as OccurrenceRepository (Drizzle)

    Client->>Controller: POST /api/occurrences/:id/complete
    Controller->>Service: markAsCompleted(userId, occurrenceId)
    Service->>Repo: findById(occurrenceId, userId)
    Repo-->>Service: Occurrence Entity
    Service->>Domain: occurrence.complete()
    Domain-->>Service: Updated State (completed)
    Service->>Repo: save(occurrence)
    Repo-->>Service: Success
    Service-->>Controller: OccurrenceDTO
    Controller-->>Client: 200 OK
```

### 6.3 Automated Auto-Skip Flow for Expired Occurrences

Occurrences that remain incomplete after their valid period expires are transitioned to `skipped` automatically via a scheduled background process.

```mermaid
sequenceDiagram
    autonumber
    participant Cron as NestJS Scheduler Task
    participant Service as OccurrenceApplicationService
    participant Repo as OccurrenceRepository
    participant Domain as Occurrence Aggregate

    Cron->>Service: autoSkipExpiredOccurrences()
    Service->>Repo: findExpiredPending(currentTimestamp)
    Repo-->>Service: List of Expired Pending Occurrences
    loop For Each Expired Occurrence
        Service->>Domain: occurrence.autoSkip()
        Domain-->>Service: Updated State (skipped)
        Service->>Repo: save(occurrence)
    end
    Service-->>Cron: Batch Process Completed Summary
```

---

## 7. Occurrence Lifecycle

The `Occurrence` entity enforces valid state transitions to guarantee streak and analytics integrity as required in [FUNCTIONAL_REQUIREMENTS.md](Requirements/FUNCTIONAL_REQUIREMENTS.md#5-occurrence-lifecycle).

### 7.1 State Machine

```mermaid
stateDiagram-v2
    [*] --> pending: Schedule triggers occurrence
    pending --> completed: User marks completed
    pending --> skipped: User manually skips
    pending --> skipped: Scheduled job auto-skips on period expiry
    completed --> pending: User triggers undo action
    skipped --> pending: User triggers undo action
```

### 7.2 State Transition Matrix & Ownership

| Current State | Target State | Triggering Mechanism | Owning Layer | Validation Rules |
| :--- | :--- | :--- | :--- | :--- |
| `pending` | `completed` | Manual User Action | Domain Entity (`Occurrence.complete()`) | Occurrence period must be active or within editable window. |
| `pending` | `skipped` | Manual User Action | Domain Entity (`Occurrence.skip()`) | Manual skip requested by authorized owner. |
| `pending` | `skipped` | Automated Scheduler | Domain Entity (`Occurrence.autoSkip()`) | Period timestamp < current server date and state is `pending`. |
| `completed` | `pending` | Manual Undo Action | Domain Entity (`Occurrence.undo()`) | Reverts occurrence to pending status for recalculation. |
| `skipped` | `pending` | Manual Undo Action | Domain Entity (`Occurrence.undo()`) | Reverts manual/auto skip status back to pending. |

> [!IMPORTANT]
> Scheduled tasks **must** invoke domain methods through the `OccurrenceApplicationService` rather than executing direct SQL `UPDATE` queries. This guarantees that domain events, validation invariants, and audit trails trigger consistently.

---

## 8. Architectural Patterns

The system incorporates specific, proven architectural patterns:

1. **Layered Architecture**: Strict separation of presentation, application orchestration, domain business logic, and infrastructure persistence.
2. **Clean Architecture / Dependency Inversion**: Higher-level domain modules define interface contracts; lower-level infrastructure modules implement them.
3. **Repository Pattern**: Hides Drizzle ORM and SQL details behind object-oriented interface collections.
4. **Lightweight Domain-Driven Design (DDD)**: Business logic is encapsulated in rich Domain Entities (`Habit`, `Occurrence`), Value Objects (`Schedule`, `Streak`), and Domain Services.
5. **Stateless REST API**: Backend endpoints maintain zero server-side client session state, allowing horizontal scale and simplified deployment.

---

## 9. Module Dependency Architecture

### 9.1 Graph of Allowed Dependencies

```mermaid
graph TD
    Shared["Shared / Infra Layer"]
    Auth["Auth Module"]
    Habit["Habit Module"]
    Goal["Goal Module"]
    Tracking["Tracking Module"]
    Analytics["Analytics Module"]

    Auth --> Shared
    Habit --> Shared
    Goal --> Shared
    Tracking --> Habit
    Tracking --> Shared
    Analytics --> Tracking
    Analytics --> Habit
    Analytics --> Goal
    Analytics --> Shared
```

### 9.2 Allowed Dependency Matrix

| Importing Module ↓ \ Imported Module → | Shared | Auth | Habit | Goal | Tracking | Analytics |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Shared** | - | NO | NO | NO | NO | NO |
| **Auth** | **YES** | - | NO | NO | NO | NO |
| **Habit** | **YES** | NO | - | NO | NO | NO |
| **Goal** | **YES** | NO | NO | - | NO | NO |
| **Tracking** | **YES** | NO | **YES** | NO | - | NO |
| **Analytics** | **YES** | NO | **YES** | **YES** | **YES** | - |

### 9.3 Forbidden Dependencies

* **Circular Module Imports**: Direct or indirect circular dependencies between modules (e.g., `Habit` importing `Tracking` while `Tracking` imports `Habit`) are strictly prohibited.
* **Upward Infrastructure Imports**: Domain models must never import modules from Application, Controller, or Infrastructure layers.
* **Core Dependency on Analytics**: Neither `Habit`, `Goal`, nor `Tracking` may import `Analytics`. Analytics is strictly a downstream consumer of historical state.

---

## 10. Persistence and Transaction Boundaries

### 10.1 Transaction Orchestration

* **Application Service Boundary**: Unit of Work and transaction boundaries are managed exclusively at the Application Service layer.
* **Repository Isolation**: Repositories accept transaction contexts (or pass connection handles internally) to execute multi-entity atomic updates without exposing SQL transaction syntax to domain logic.
* **Direct SQL Prohibition**: Controllers, Domain Entities, and Application Services are strictly prohibited from issuing raw SQL statements or interacting directly with Drizzle ORM query builders.

---

## 11. Observability Boundary

Observability components are isolated at the edge and application infrastructure layers without polluting domain business logic.

* **Structured Logging**: Application services and infrastructure components emit structured JSON logs using Pino loggers as specified in [Tech-stack.md](Tech-stack.md#2-core-stack). Domain entities do not contain logging statements.
* **HTTP & RED Metrics**: Nginx and NestJS interceptors collect rate, error, and duration (RED) metrics for Prometheus scraping.
* **Security & Log Sanitization**: Loggers must automatically redact sensitive fields (e.g., authorization tokens, credentials) before output, preserving compliance with data privacy rules defined in [NON_FUNCTIONAL_REQUIREMENTS.md](Requirements/NON_FUNCTIONAL_REQUIREMENTS.md#3-data-protection-and-privacy).

---

## 12. Architectural Enforcement

To guarantee architectural boundaries do not degrade over time, automated rules and static checks enforce compliance in local development and CI pipelines:

1. **Import Boundary Enforcement**: `eslint-plugin-import` rules block prohibited module cross-imports.
2. **Circular Dependency Detection**: `madge` / `dependency-cruiser` scans prevent circular dependencies during build verification.
3. **Strict TypeScript Compilation**: `tsconfig.json` enforces strict type checking (`strict: true`, `noImplicitAny: true`, `noUnusedLocals: true`).
4. **CI Pipeline Gates**: GitHub Actions runs linter checks, type validation, unit domain tests, and architecture boundary verification before pull requests are merged.
