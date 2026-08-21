# Testing Strategy

## 1. Overview & Test Pyramids

This document defines the automated testing strategy for the habit-tracking application, detailing responsibilities across test tiers, mocking boundaries, test database strategies, and CI quality gates.

Cross-references:
* Architecture: [ARCHITECTURE.md](ARCHITECTURE.md)
* Tech Stack: [Tech-stack.md](Tech-stack.md)
* Security Guidelines: [SECURITY.md](SECURITY.md)
* Non-Functional Requirements: [NON_FUNCTIONAL_REQUIREMENTS.md](Requirements/NON_FUNCTIONAL_REQUIREMENTS.md#8-maintainability-and-code-quality)

---

## 2. Test Tiers & Responsibilities

```mermaid
graph BT
    E2E["E2E Tests (Playwright) - Critical User Flows"]
    Int["Integration / API Tests (Supertest) - Endpoints & DB"]
    Unit["Unit Tests (Vitest) - Domain Models & Services"]

    Int --> E2E
    Unit --> Int
```

### 2.1 Unit Testing (Vitest)
* **Target Area**: Pure domain entities (`Habit`, `Occurrence`, `Schedule`), calculation engines (`StreakEngine`, `ConsistencyCalculator`), and application services.
* **Mocking Boundary**: Repositories and database calls MUST be mocked using TypeScript interfaces (`IMockHabitRepository`).
* **Execution Constraint**: Zero I/O, zero network, zero database calls. Fast execution (< 5 seconds total suite).

### 2.2 Integration / API Testing (Supertest + Vitest)
* **Target Area**: NestJS controllers, Zod validation pipes, `@UseGuards(JwtAuthGuard)`, and Drizzle ORM repository implementations executing against a PostgreSQL test database.
* **Mocking Boundary**: HTTP layer and Database are real. External third-party calls (if any) are stubbed.

### 2.3 End-to-End Testing (Playwright)
* **Target Area**: Critical user paths end-to-end (User Register/Login -> Create Habit -> Log Occurrence -> Undo -> View Heatmap).
* **Mocking Boundary**: Runs against the full static web build and test server with a real database.

---

## 3. Test Database Strategy

1. **Isolation**: Integration tests run against a dedicated PostgreSQL container (`habit_tracker_test`).
2. **Schema Setup**: Migrations MUST be applied before running tests (`drizzle-kit migrate`).
3. **Data Cleanup**: Each integration test suite wraps execution in a database transaction that rolls back after each test or truncates tables (`TRUNCATE users, habits, occurrences CASCADE`) between test runs.

---

## 4. Minimum Coverage & Security Test Requirements

### 4.1 Coverage Targets
* **Domain Model & Calculation Engine**: 95% line and branch coverage.
* **Application Services & Repositories**: 80% coverage.
* **Controllers & Edge Pipes**: 85% coverage.

### 4.2 Mandatory Security & Authorization Tests
* **MUST Test**: Requesting a habit, goal, or occurrence belonging to another user MUST return `404 Not Found`.
* **MUST Test**: Requesting protected endpoints without a Bearer JWT token MUST return `401 Unauthorized`.
* **MUST Test**: Calling `POST /api/auth/refresh` with an expired or altered cookie MUST return `401 Unauthorized`.
* **MUST Test**: Modifying a habit's future schedule MUST preserve historical occurrence records untouched.

---

## 5. CI Execution Commands

```bash
# Unit Domain Tests
pnpm test:unit

# Integration API Tests (with test DB)
pnpm test:integration

# E2E Tests
pnpm test:e2e
```
