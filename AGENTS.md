# Agent Operating Manual

- **Consult Source of Truth**: Always inspect `docs/*.md` before modifying code. Project documentation overrides assumptions.
- **New Features & Bugs**: For new features, inspect relevant architecture, API, database, auth, security, testing, and deployment docs. For bugs, inspect implementation, logs, tests, and docs first.
- **Skill Usage & Discovery**: Use `.agents/skills/find-skills/SKILL.md` to discover new skills when needed. Use installed skills under `.agents/skills/` when relevant; do not invent uninstalled skills. Skills are capability guides, not separate workers.
- **Parallel Work & Worktrees**: Use parallel agents and Git worktrees (`git worktree add`) ONLY when tasks have non-overlapping file ownership. Small or sequential tasks should be executed directly by a single worker.
- **Verification & Commit Rules**: Verify all changes before completion (`pnpm lint`, `pnpm typecheck`, `pnpm test`). After successful validation, write a single concise commit message. Never commit secrets, unrelated changes, or unrequested generated artifacts.
