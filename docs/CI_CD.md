# Continuous Integration & Continuous Deployment (CI/CD)

## 1. Pipeline Overview

This document specifies the automated CI/CD pipeline stages, quality gates, and deployment triggers for GitHub Actions.

Cross-references:
* Tech Stack: [Tech-stack.md](Tech-stack.md)
* Security Specification: [SECURITY.md](SECURITY.md)
* Non-Functional Requirements: [NON_FUNCTIONAL_REQUIREMENTS.md](Requirements/NON_FUNCTIONAL_REQUIREMENTS.md#8-maintainability-and-code-quality)

---

## 2. Pipeline Stages & Execution Sequence

```mermaid
graph LR
    Install["1. Install (pnpm)"] --> Lint["2. Lint (ESLint)"]
    Lint --> Typecheck["3. Typecheck (tsc)"]
    Typecheck --> Test["4. Test (Vitest)"]
    Test --> Security["5. Security Scan (pnpm audit / SonarQube)"]
    Security --> Build["6. Build (Vite & NestJS)"]
```

### Stage Specifications

1. **Install**: Restores cached dependencies using `pnpm install --frozen-lockfile`.
2. **Lint**: Enforces code style and import boundary rules using `pnpm lint` (ESLint).
3. **Typecheck**: Validates strict TypeScript compilation using `pnpm typecheck` (`tsc --noEmit`).
4. **Test**: Executes unit and integration tests using `pnpm test` (Vitest & Supertest).
5. **Security Scan**: Executes dependency vulnerability scanning (`pnpm audit`) and static code analysis via SonarQube as mandated by [NON_FUNCTIONAL_REQUIREMENTS.md](Requirements/NON_FUNCTIONAL_REQUIREMENTS.md#8-maintainability-and-code-quality).
6. **Build**: Builds production static bundles for React frontend (`vite build`) and compiles NestJS backend (`nest build`).

---

## 3. Workflow Triggers & Branch Rules

### 3.1 Pull Request Checks
All pull requests targeting `main` MUST pass stages 1 through 6 before merge permissions are granted.

### 3.2 Main Branch Deployment
Merging into `main` automatically triggers production artifact container build and deployment steps.

---

## 4. Pipeline Failure Handling

* Any failed lint, typecheck, test, or high-severity security audit step IMMEDIATELY halts the pipeline.
* Deployment jobs MUST NOT execute if upstream build or test steps fail.
