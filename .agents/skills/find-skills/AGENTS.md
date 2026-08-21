# Project Operating Manual for AI Agents

## 1. Source of Truth
- Project behavior and architecture are defined by the `/docs` files.
- Do not invent requirements when documentation exists.

## 2. Before Working
- **Feature:** Read relevant requirements, API, architecture, DB, and security docs first.
- **Bug:** Inspect code, tests, logs/errors first; then verify relevant documentation.
- **Architecture/security:** Read the relevant specification and ADRs before changing design.
- Identify the smallest set of relevant docs before editing.

## 3. Implementation
- Follow documented architecture and existing patterns.
- Keep changes minimal and scoped to the task.
- Never weaken security, validation, authorization, or data isolation.
- Do not modify unrelated files.

## 4. Verification
- Run relevant tests, type checks, linting, and build checks before completion.
- For bugs, verify the original failure is fixed and add regression coverage when appropriate.

## 5. Git
- Review `git diff` and `git status` before committing.
- Commit only after successful verification.
- Commit message: **one short line describing only the change**.
- Never use task numbers, explanations, or unnecessary prefixes.

## 6. Skills
- Check available skills for specialized tasks.
- Skills supplement documentation; project requirements always take precedence.