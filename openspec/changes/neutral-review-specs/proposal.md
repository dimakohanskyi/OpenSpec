# Proposal

## Why

PR #13 removed delta specs and moved the scenarios into `proposal.md`. `plan-review` still reads `specs/**` and main specs, and cites a spec path. The README says explore, propose and update run only on the host.

## What Changes

- `plan-review` reads agreement.md, proposal.md (with its scenarios), design.md, tasks.md, config, and AGENTS.md. It checks that each acceptance criterion maps to a scenario and each scenario maps to a task. A finding cites an agreement section, a config rule, or a proposal scenario.
- `code-review` and `review` already read scenarios from proposal.md or brief.md. No change.
- README Workflows table: explore, propose and update run on "host or sandbox".
- No change to sandbox checks, host-stop texts, or retro.

## Scenarios

### Scenario: Plan review reads no specs

- **WHEN** plan-review runs on a change
- **THEN** it reads no `specs/**` and no main spec, and checks each criterion against a scenario and each scenario against a task

### Scenario: Finding citation

- **WHEN** plan-review writes a finding
- **THEN** the finding cites an agreement section, a config rule, or a proposal scenario, never a spec path

### Scenario: Sandbox rules stay

- **WHEN** the diff is read
- **THEN** no `$SANDBOX_NAME` check and no host-stop text changed

### Scenario: README table

- **WHEN** the person reads the Workflows table
- **THEN** explore, propose and update show "host or sandbox"

## Impact

`src/core/templates/workflows/plan-review.ts`, generated `skills/openspec-plan-review`, parity hashes, README.
