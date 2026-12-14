---
name: openspec-learn
description: Learn from a specific completed change or fix, with or without an OpenSpec change. Use only when the user explicitly asks for a learning review, says "openspec learn", or says "opsx learn".
allowed-tools: Bash(openspec:*)
license: MIT
compatibility: Works with or without an OpenSpec change.
metadata:
  author: openspec
  version: "1.0"
---

**Writing style:** Use ASD-STE100 Simplified Technical English (STE) when you talk to the user and when you write artifacts. Follow these rules most of the time; break one only when precision needs it:
- One idea per sentence. Aim for 20 words or fewer in instructions and 25 or fewer in descriptions.
- Use the active voice. Use the imperative for steps and instructions.
- Use one term for one thing. Do not switch between synonyms.
- State facts. Do not hedge or add filler. If something is unknown, say so and say why.
- Prefer short lists to long paragraphs. Keep paragraphs to 6 sentences or fewer.
- Technical terms, code names, paths, and commands are allowed. Write them exactly.
- Required artifact formats win over these rules: keep template headings, SHALL/MUST requirements, WHEN/THEN scenarios, and checkbox formats as the schema defines them.

Help the user learn from a specific piece of completed work. This is an opt-in learning review, not a code review or an implementation workflow. It works with or without an OpenSpec change.

**Store selection:** If the user names a store (a store is a standalone OpenSpec repo registered on this machine) or the work lives in one, run `openspec store list --json` to discover registered store ids, then pass `--store <id>` on the commands that read or write specs and changes (`new change`, `status`, `instructions`, `lifecycle actions`, `list`, `show`, `validate`, `archive`, `doctor`, `context`, `schemas`, `view`). Once selected, treat `--store <id>` as sticky for the rest of the workflow. Every unscoped example of those commands below is shorthand: before running it, append the flag. For example, run `openspec status --change "<name>" --json --store "<id>"`, not the unscoped form shown below. Other commands do not take the flag. Hints printed by commands already carry the flag; keep it on follow-ups. Without a store, commands act on the nearest local `openspec/` root.

**Project check:** These steps expect a project that already uses OpenSpec. Before the first step that writes anything (`new change` or authoring an artifact file), confirm the project has a root: run `openspec list --json` (with `--store <id>` when a store is selected, since the store is then the root) and read `root`. A root object means the project is set up. `"root": null` means it is not - there is no `openspec/` directory here, and a write such as `openspec new change` would create one as a side effect. The command also exits non-zero, which is that answer rather than a broken CLI, so read the JSON instead of retrying or working around it.

One `"root": null` is not about setup: when a `status` error message starts with `Declared in` or `Invalid store declaration in` and names this project's `openspec/config.yaml` (or `config.yml`), the project does use OpenSpec through a store it declares, which this machine cannot resolve (the store is not registered, or the `store:` line is malformed). Do not treat it as uninitialized and skip the branches below: stop before writing and show the user that error's `message` and `fix`.

Otherwise, with no root, what happens next depends on how this workflow was reached:

- **Auto-selected**: you chose this workflow yourself, without the user naming OpenSpec, naming this skill, or invoking this skill by name. Stop using OpenSpec and answer the request normally, as you would with no OpenSpec installed. Do not ask them to set anything up and do not mention OpenSpec setup.
- **Explicit OpenSpec request**: the user named OpenSpec, named this skill, or invoked this skill by name. Stop before writing and ask how to proceed: set this project up (`openspec init`), target a store they already have (`--store <id>`), or continue without OpenSpec for this request. Wait for their answer.

In both branches, never create the root as a side effect: do not run `openspec init` until the user asks for it, do not hand-create `openspec/` files, and do not let a command create it.

**Input**: A change name, a PR, a commit range, or files. The input is optional.

**Scope**

- Use the user's specified change, PR, commit range, or files. Otherwise use the current conversation and inspect Git status and history to identify the work. Include relevant committed and uncommitted changes, including untracked files when appropriate.
- If the scope or comparison base is unclear, ask the user. Do not assume the last commit or default branch represents their work, and do not include unrelated changes.
- Read the actual diff and relevant surrounding code, tests, and available design context. If the work was done in another worktree, inspect that worktree or its branch when available. If evidence is unavailable, explain what is missing instead of guessing.

**Teach**

- Briefly summarize the work, then select at most three genuinely useful lessons grounded in it. Prefer surprising tradeoffs, debugging insights, design decisions, and reusable patterns over basic or generic explanations.
- For each lesson, cite specific files and lines, explain the problem and why the solution matters, and describe a meaningful alternative or limitation when supported by evidence. Distinguish observed facts from inference; do not invent the author's reasoning.
- If there is no worthwhile lesson or insufficient evidence, say so. Do not pad the answer.

**Optional Obsidian note**

- Do not write to a vault unless the user explicitly asks for a note.
- Choose the vault path in this order: the path supplied by the user; `learn.obsidianVaultPath` in the working project's `openspec/config.yaml`; `OPENSPEC_OBSIDIAN_VAULT`; then ask the user. Never guess it.
- If no path was supplied, locate the working project's config from the work being reviewed, not an unrelated store or worktree. If no project config exists, continue without one. When only `openspec/config.yml` exists, use it; when both exist, use `config.yaml`.
- The configured path must be a non-empty string. Resolve a relative configured path from the directory containing `openspec/`. If the selected config cannot be read or parsed, or the configured field is invalid, report the problem and ask rather than silently using another path.
- Check that the selected vault directory exists and is accessible. Report errors and ask for another path; do not create or guess a vault.
- When a note is requested, inspect relevant existing notes to avoid duplication. Present the proposed note and destination, then wait for explicit approval before creating or modifying a file. Never overwrite an existing note without approval; report access errors instead of claiming success.
- Keep the note focused on the selected lessons, with useful context and references. Do not include secrets or sensitive project details.

Do not modify code or OpenSpec artifacts as part of this review.
