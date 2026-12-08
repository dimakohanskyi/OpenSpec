---
name: openspec-quick
description: Run a small OpenSpec change (bug fix, small enhancement, chore) end to end with no questions. It writes a one-page brief, implements it, and opens a PR. Use when the user says "openspec quick", "opsx quick", or asks for an autonomous quick fix.
allowed-tools: Bash(openspec:*)
license: MIT
compatibility: Requires openspec CLI, git, and gh. Jira MCP optional.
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

Run a small change (bug fix, small enhancement, chore) end to end with the `quick` schema: write a brief, then apply it to a pull request. Do not stop between the two. Do not ask the user questions at any step.

**Strict STE:** In this workflow, apply the writing style rules in every message with no exceptions. Only required formats (template headings, checkboxes, the report format) override them. Procedural sentences have 20 words or fewer, and descriptive sentences 25 or fewer.

**Store selection:** If the user names a store (a store is a standalone OpenSpec repo registered on this machine) or the work lives in one, run `openspec store list --json` to discover registered store ids, then pass `--store <id>` on the commands that read or write specs and changes (`new change`, `status`, `instructions`, `lifecycle actions`, `list`, `show`, `validate`, `archive`, `doctor`, `context`, `schemas`, `view`). Once selected, treat `--store <id>` as sticky for the rest of the workflow. Every unscoped example of those commands below is shorthand: before running it, append the flag. For example, run `openspec status --change "<name>" --json --store "<id>"`, not the unscoped form shown below. Other commands do not take the flag. Hints printed by commands already carry the flag; keep it on follow-ups. Without a store, commands act on the nearest local `openspec/` root.

**Project check:** These steps expect a project that already uses OpenSpec. Before the first step that writes anything (`new change`, `archive`, `sync specs`, or authoring an artifact file), confirm the project has a root: run `openspec list --json` (with `--store <id>` when a store is selected, since the store is then the root) and read `root`. A root object means the project is set up. `"root": null` means it is not - there is no `openspec/` directory here, and a write such as `openspec new change` would create one as a side effect. The command also exits non-zero, which is that answer rather than a broken CLI, so read the JSON instead of retrying or working around it.

One `"root": null` is not about setup: when a `status` error message starts with `Declared in` or `Invalid store declaration in` and names this project's `openspec/config.yaml` (or `config.yml`), the project does use OpenSpec through a store it declares, which this machine cannot resolve (the store is not registered, or the `store:` line is malformed). Do not treat it as uninitialized and skip the branches below: stop before writing and show the user that error's `message` and `fix`.

Otherwise, with no root, what happens next depends on how this workflow was reached:

- **Auto-selected**: you chose this workflow yourself, without the user naming OpenSpec, naming this skill, or invoking this skill by name. Stop using OpenSpec and answer the request normally, as you would with no OpenSpec installed. Do not ask them to set anything up and do not mention OpenSpec setup.
- **Explicit OpenSpec request**: the user named OpenSpec, named this skill, or invoked this skill by name. Stop before writing and ask how to proceed: set this project up (`openspec init`), target a store they already have (`--store <id>`), or continue without OpenSpec for this request. Wait for their answer.

In both branches, never create the root as a side effect: do not run `openspec init` until the user asks for it, do not hand-create `openspec/` files, and do not let a command create it.

**Input**: A description of the problem: what is broken, how to reproduce it, what "done" means. It can include logs or a Jira key.

**Steps**

1. **Check the input**

   If the input does not say what is broken or what to build, do not ask. Report `STATUS: BLOCKED` (format in the apply instruction) with what is missing, and stop. Derive a kebab-case change name from the problem (for example, "parser crashes on empty file" → `fix-empty-spec-crash`).

2. **Load project context**

   Run `openspec context --json`. Use the returned `root.path` as the OpenSpec root, and read `<root.path>/openspec/config.yaml` if it exists. On any context error, stop and report it.

3. **Create the change**

   ```bash
   openspec new change "<name>" --schema quick
   ```

4. **Find the root cause**

   Read the code the problem touches. Reproduce the problem if a command can show it. Find the root cause before you write a fix: check every caller of the function you plan to change.

5. **Write the brief**

   ```bash
   openspec instructions brief --change "<name>" --json
   ```

   Follow its `instruction` and `template`, and write the file to its output path. Record every decision you made without the user under Assumptions.

6. **Apply**

   Sandbox check: Run `echo "$SANDBOX_NAME"`. If it prints nothing, you are on the host: stop now. Do not edit files, run tests, start containers, create branches or worktrees, commit, or push. Tell the user to run `sandbox/apply.sh <repo-dir> <change-name>` from the hyperflow folder, then run this skill again inside that sandbox. The Copilot CLI command sandbox (`/sandbox`) is not this sandbox. If the user disables it, the check still applies.

   ```bash
   openspec instructions apply --change "<name>" --json
   ```

   Read the full output. Never pipe it through `head`, `tail`, or a byte limit: the `instruction` field comes after the task list, and it holds the required steps (base branch, Jira, branch, commit, PR).

   Follow the returned `instruction` from START to the final report: the escalation check, base branch, Jira, branch, tasks, commit, push, PR, and deletion of the change directory. Read `context` and apply it. Mark each task `- [ ]` → `- [x]` at its `sourcePath` and `line` as you finish it. Where the general apply workflow says to pause and ask, stop and report `STATUS: BLOCKED` instead.

7. **Report**

   End with the final report in the exact format the apply instruction gives. Print nothing after it.

**Guardrails**
- Never ask the user a question. A missing decision is a config default or a `STATUS: BLOCKED` report.
- Never commit anything under `openspec/`.
- Stop with `STATUS: BLOCKED` when the escalation check fails. Small work only.
- Keep the change directory on BLOCKED. Delete it only after the PR body holds the brief.
