---
"@fission-ai/openspec": minor
---

New `plan-review` workflow: an independent agent checks the plan of one change against `agreement.md`, the config `rules:`, and `openspec validate`. It runs only in a sandbox and writes `reviews/plan-<n>.md`. Line 1 is `Verdict: pass`, `Verdict: changes`, or `Verdict: needs-human`. Explore now captures `agreement.md`, and propose, ff, continue, and new read it.
