# Multi-Agent Orchestration & Parallel Workflow

This document defines the agent orchestration model, task decomposition rules, skill utilization, Git worktree isolation, and verification workflow for development in this repository.

---

## 1. Orchestration Model

The orchestration hierarchy follows a flexible structure:

```text
Orchestrator (Main Agent)
  └─> [Optional] Manager / Lead Agents (For large multi-domain features)
       └─> Worker Agents (Execute code changes in isolated worktrees)
```

* **Direct Worker Execution**: Small tasks, bug fixes, or single-domain features are executed directly by a worker agent without manager overhead.
* **Manager / Lead Agents**: Introduced only for large features spanning multiple non-overlapping domains (e.g. concurrent frontend UI + backend REST API + database migrations).
* **Worker Agents**: Responsible for reading docs, applying changes, running tests, and committing completed work in isolated worktrees.

---

## 2. Skill Discovery & Capabilities

* Installed skills under `.agents/skills/` (such as `nestjs-best-practices`, `vercel-react-best-practices`, `postgresql-table-design`, `playwright-best-practices`) are **capability instructions and reference guides**, not separate worker agents.
* Agents MUST consult relevant installed skill guides when writing domain-specific code.
* If a specialized capability is needed, agents MUST use `.agents/skills/find-skills/SKILL.md` to discover and install valid skills. Agents MUST NOT invent uninstalled skills.

---

## 3. Parallelization Criteria & Worktree Isolation

### When Parallelization IS Appropriate:
* Tasks can be cleanly split into completely non-overlapping directory and file boundaries (e.g., frontend components vs. backend service handlers).
* Sub-tasks have no blocking runtime dependencies on concurrent uncommitted work.

### When Parallelization IS NOT Appropriate:
* Tasks edit shared files, common schemas, or central routing files.
* Small bug fixes, sequential refactoring, or single-file edits.

### Worktree Setup & Boundaries:
When parallel execution is justified, each worker agent operates in a dedicated Git worktree:

```bash
# Create isolated worktree for sub-task
git worktree add ../worktree-<feature>-<role> -b feature/<feature>-<role>
```

Workers MUST NOT edit files outside their assigned scope. Shared interface updates MUST be committed before launching parallel workers.

---

## 4. Documentation Consult & Verification Flow

1. **Pre-Implementation Check**: Workers MUST read relevant `docs/*.md` files (`ARCHITECTURE.md`, `API_SPECIFICATION.md`, `DB-DESIGN.md`, `SECURITY.md`, `TESTING_STRATEGY.md`) before modifying code.
2. **Local Verification**: Before declaring completion, workers MUST execute verification scripts specified in `package.json` / `TESTING_STRATEGY.md`:
   ```bash
   pnpm lint
   pnpm typecheck
   pnpm test
   ```
3. **Worker Commit**: Upon clean verification, the worker creates a single concise commit:
   ```bash
   git commit -m "feat(habit): add schedule calculation service"
   ```
4. **Orchestrator Integration**: The Orchestrator merges worker branches (`git merge`), verifies the combined test suite, and removes temporary worktrees (`git worktree remove`).
