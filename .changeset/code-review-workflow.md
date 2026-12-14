---
"@fission-ai/openspec": minor
---

New `code-review` workflow: an independent agent reviews the diff of one PR against `agreement.md`, `proposal.md`, `design.md`, `tasks.md`, and the repo rules. It runs in its own sandbox beside the QA `review`, never runs the app, and posts one comment plus one `code-review:pass`, `code-review:changes`, or `code-review:needs-human` label. It never approves, pushes, or merges, and it warns when its model equals the implementer or the QA reviewer model.
