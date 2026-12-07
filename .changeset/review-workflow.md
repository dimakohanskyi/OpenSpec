---
"@fission-ai/openspec": minor
---

New `review` workflow: an independent agent reviews one PR (or the PR of a Jira key) in a fresh session. It reads only the intent (ticket, proposal, spec deltas), never `design.md` or the implementer's notes. It proves the change: new tests must fail on the base code, and each spec scenario runs as a black box with the `Run:` commands from the config context. It posts one STE summary comment, inline comments only for findings that need a human, and a `review:*` label. It never pushes or merges. `Review model:` in the config context sets the reviewer model, and the report warns when the reviewer uses the same model as the implementer.
