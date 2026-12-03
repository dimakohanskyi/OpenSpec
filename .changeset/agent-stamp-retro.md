---
"@fission-ai/openspec": minor
---

Quick escalates only on auth, migrations, broken contracts, or more than 10 non-test files. Worktrees go in `.worktrees/` and get `.env.test` instead of `.env*`. Commits carry `Assisted-by: <agent-name>/<model>` (name from `Agent name:` in config) and `Workflow` trailers, and PRs get `agent:*` and `workflow:*` labels. New `retro` workflow mines agent PRs and opens a small PR that improves the agent rules.
