<p align="center"><img src="assets/openspec_bg.png" alt="OpenSpec logo" width="60%"></p>

# OpenSpec — delivery fork

A fork of [Fission-AI/OpenSpec](https://github.com/Fission-AI/OpenSpec). Upstream plans the work. This fork also **delivers** it: Jira ticket, branch, PR, independent review. Agents do it inside **Docker sandboxes**, so they never touch your machine.

For the upstream concepts (specs, changes, deltas, CLI), read the [upstream README](https://github.com/Fission-AI/OpenSpec#readme) and [`docs-lab/`](docs-lab/). Coming from 1.x? See [Upgrade to 2.0](docs-lab/help/upgrade-to-2.md).

## Why this fork

| Benefit | How |
|---|---|
| **Plan → PR in one flow** | `apply` creates the Jira ticket, the branch, the commits and the PR, and moves Jira to Review. |
| **Safe by default** | `apply`, `plan-review`, `code-review` and `review` stop unless `$SANDBOX_NAME` is set. Code, tests and pushes run in a private sandbox clone. The agent never reads `.env`. |
| **Right size for the work** | `spec-driven` for features. `quick` for fixes: one `brief.md`, no questions, escalates when risky. |
| **Plan and code reviewed by agents** | `plan-review` checks the plan against the agreement. `code-review` checks the diff against the plan. `review` (QA) runs beside it. You join at the start, at merge and when an agent escalates. |
| **Review you can trust** | `review` runs in a fresh sandbox with another model. It reads only the intent. It proves each new test fails without the change and runs each scenario as a black box. |
| **Traceable agents** | Each commit carries `Assisted-by: <agent>/<model>` and `Workflow:`. PRs get `agent:*` and `workflow:*` labels. |
| **Agents that improve** | `retro` finds review feedback that recurs and proposes rule edits. `learn` turns finished work into up to 3 lessons, with an optional Obsidian note. |
| **Plain language** | Every message, artifact and report uses ASD-STE100 Simplified Technical English. |
| **No Node needed** | The CLI ships as one Bun binary for the sandbox. |

## Dev flow

```
 HOST or SANDBOX                    SANDBOX  <repo>-<change>      SANDBOX  <repo>-review-<pr>  (two, at the same time)
 ───────────────                    ────────────────────────      ────────────────────────────────────────────────
 /openspec-explore  reads only
   └ you agree → agreement.md  (goal · criteria · decisions · non-goals · allowed areas)
        │
 /openspec-propose  →  proposal (with scenarios) · design · tasks     (quick: brief.md)
        │
 plan-review  →  reviews/plan-<n>.md   Verdict: pass · changes · needs-human
        │ pass    changes ──► propose again        needs-human ──► YOU decide
        ▼
 apply.sh <repo> <change> ───────►  /openspec-apply-change
                                     ├ base branch? + Jira assignee
                                     ├ Jira ticket → In Progress
                                     ├ git switch -c KEY-123-<change>
                                     ├ code · tests · tasks.md ✓
                                     └ commit → push → PR → Jira Review
        ◄─ tasks.md synced on exit ──┘               │
                                                 GitHub PR
 review.sh <repo> <pr> [model] ─────────────────────────►  /openspec-review <pr>        (QA)
                                                            ├ intent only (no design/notes)
                                                            ├ new tests must fail w/o change
                                                            └ black-box run of each scenario
 code-review.sh <repo> <pr> ────────────────────────────►  /openspec-code-review <pr>
                                                            └ diff vs plan · scope · size · reuse · rules
        ◄───────────── comments + labels: review:*  and  code-review:* ──────┘
        │ both pass    changes ──► apply again, both reviews run again
 YOU merge
        │
 /openspec-learn            optional: lessons → Obsidian
 done.sh <sandbox>          removes sandbox (refuses with unpushed commits)

 weekly:  /openspec-retro  → one PR with ≤ 3 rule edits to AGENTS.md / config rules
```

Explore and propose run on the host or in a sandbox. You take part at the start (explore and agreement), at merge, at learn, and when an agent escalates with `needs-human`.

The sandbox scripts (`template.sh`, `apply.sh`, `review.sh`, `done.sh`, and the runner scripts for `plan-review` and `code-review`) live in the project that uses this fork, for example `hyperflow/sandbox/`.

## Workflows

| Workflow | Runs on | Use it for |
|---|---|---|
| `explore`, `propose`, `update` | host or sandbox | Think, then write the plan. Writes only `openspec/`. |
| `apply` (spec-driven) | sandbox | Features and behavior changes. Asks for base branch and assignee. |
| `quick` | sandbox | Bug fixes and chores. No questions. Brief goes into the PR body, then the change dir is deleted. |
| `plan-review` | fresh sandbox | Independent plan check against `agreement.md`. Writes only `reviews/plan-<n>.md`. |
| `code-review` | fresh sandbox | Independent diff check against the plan. One comment and one `code-review:*` label. Never pushes, approves or merges. |
| `review` | fresh sandbox | The QA check: proves the change works from the intent only. Runs beside `code-review`. Never pushes, approves or merges. |
| `learn` | host | Lessons from finished work. Writes a note only when you ask. |
| `retro` | host | Weekly agent improvement from PR history. |

Enable the opt-in ones: `openspec config profile`, then `openspec update`.

## Verdicts

The runner reads these results.

| Workflow | Where | Words |
|---|---|---|
| `plan-review` | `reviews/plan-<n>.md`, line 1 | pass · changes · needs-human |
| `code-review` | PR label `code-review:*` | pass · changes · needs-human |
| `review` (QA) | PR label (existing) | pass · needs-human · not-verified |

The runner treats `not-verified` as `needs-human`.

## Project config

Optional lines in `openspec/config.yaml` → `context`:

```yaml
context: |
  Jira project: ABC        # else the agent lists projects and asks once
  Jira: off                # no Jira; branch, commit, push and PR still run
  Agent name: atlas        # Assisted-by trailer and agent:* label
  Commit artifacts: yes    # else openspec/ is never committed
  Default base: main       # quick: PR base branch
  Quick max files: 10      # quick: escalate above this many non-test files
  Review model: gpt-5.2    # review, plan-review, code-review: warn when the reviewer uses another model
  Run: pnpm build && node bin/app.js   # review: build and start for black-box checks
learn:
  obsidianVaultPath: /path/to/vault    # or OPENSPEC_OBSIDIAN_VAULT
```

## Build

```bash
pnpm install && pnpm build                  # CLI in dist/, run with bin/openspec.js
pnpm link --global                          # use this fork as `openspec` on the host
bun scripts/binary/build.mjs linux-arm64    # one-file CLI for the sandbox → dist-bin/
```

### Change a workflow

1. Edit the schema in `schemas/<name>/schema.yaml`, or the skill text in `src/core/templates/workflows/<name>.ts`.
2. `pnpm build && pnpm generate:skills && pnpm regen:parity-hashes`
3. `pnpm test`
4. Install: copy `skills/<skill>` into `~/.agents/skills/`, or run `openspec update` in a project.
5. Rebuild the sandbox template: `sandbox/template.sh`.

### Pull upstream

```bash
git fetch https://github.com/Fission-AI/OpenSpec main && git merge FETCH_HEAD
pnpm build && pnpm generate:skills && pnpm regen:parity-hashes && pnpm test
```

Conflicts are usually list unions: keep the fork workflows (`learn`, `quick`, `retro`, `review`, `plan-review`, `code-review`) next to the upstream entries. For this file, keep the fork version: `git checkout --ours README.md`.

## License

MIT, as upstream. See [LICENSE](LICENSE).
