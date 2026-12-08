import type { SkillTemplate, CommandTemplate } from '../types.js';
import { STORE_SELECTION_GUIDANCE } from './store-selection.js';
import { PROJECT_ROOT_GUARD } from './project-root.js';

/**
 * One-shot quick workflow: brief + apply with no stop in between and no
 * questions, so it can run headless (for example `copilot -p`). The guided
 * variant needs no skill: "propose with the quick schema", then "apply".
 */
function getQuickInstructions(): string {
  return `Run a small change (bug fix, small enhancement, chore) end to end with the \`quick\` schema: write a brief, then apply it to a pull request. Do not stop between the two. Do not ask the user questions at any step.

**Strict STE:** In this workflow, apply the writing style rules in every message with no exceptions. Only required formats (template headings, checkboxes, the report format) override them. Procedural sentences have 20 words or fewer, and descriptive sentences 25 or fewer.

${STORE_SELECTION_GUIDANCE}

${PROJECT_ROOT_GUARD}

**Input**: A description of the problem: what is broken, how to reproduce it, what "done" means. It can include logs or a Jira key.

**Steps**

1. **Check the input**

   If the input does not say what is broken or what to build, do not ask. Report \`STATUS: BLOCKED\` (format in the apply instruction) with what is missing, and stop. Derive a kebab-case change name from the problem (for example, "parser crashes on empty file" → \`fix-empty-spec-crash\`).

2. **Load project context**

   Run \`openspec context --json\`. Use the returned \`root.path\` as the OpenSpec root, and read \`<root.path>/openspec/config.yaml\` if it exists. On any context error, stop and report it.

3. **Create the change**

   \`\`\`bash
   openspec new change "<name>" --schema quick
   \`\`\`

4. **Find the root cause**

   Read the code the problem touches. Reproduce the problem if a command can show it. Find the root cause before you write a fix: check every caller of the function you plan to change.

5. **Write the brief**

   \`\`\`bash
   openspec instructions brief --change "<name>" --json
   \`\`\`

   Follow its \`instruction\` and \`template\`, and write the file to its output path. Record every decision you made without the user under Assumptions.

6. **Apply**

   Sandbox check: Run \`echo "$SANDBOX_NAME"\`. If it prints nothing, you are on the host: stop now. Do not edit files, run tests, start containers, create branches or worktrees, commit, or push. Tell the user to run \`sandbox/apply.sh <repo-dir> <change-name>\` from the hyperflow folder, then run this skill again inside that sandbox. The Copilot CLI command sandbox (\`/sandbox\`) is not this sandbox. If the user disables it, the check still applies.

   \`\`\`bash
   openspec instructions apply --change "<name>" --json
   \`\`\`

   Read the full output. Never pipe it through \`head\`, \`tail\`, or a byte limit: the \`instruction\` field comes after the task list, and it holds the required steps (base branch, Jira, branch, commit, PR).

   Follow the returned \`instruction\` from START to the final report: the escalation check, base branch, Jira, branch, tasks, commit, push, PR, and deletion of the change directory. Read \`context\` and apply it. Mark each task \`- [ ]\` → \`- [x]\` at its \`sourcePath\` and \`line\` as you finish it. Where the general apply workflow says to pause and ask, stop and report \`STATUS: BLOCKED\` instead.

7. **Report**

   End with the final report in the exact format the apply instruction gives. Print nothing after it.

**Guardrails**
- Never ask the user a question. A missing decision is a config default or a \`STATUS: BLOCKED\` report.
- Never commit anything under \`openspec/\`.
- Stop with \`STATUS: BLOCKED\` when the escalation check fails. Small work only.
- Keep the change directory on BLOCKED. Delete it only after the PR body holds the brief.`;
}

export function getQuickSkillTemplate(): SkillTemplate {
  return {
    name: 'openspec-quick',
    description:
      'Run a small OpenSpec change (bug fix, small enhancement, chore) end to end with no questions. It writes a one-page brief, implements it, and opens a PR. Use when the user says "openspec quick", "opsx quick", or asks for an autonomous quick fix.',
    instructions: getQuickInstructions(),
    license: 'MIT',
    compatibility: 'Requires openspec CLI, git, and gh. Jira MCP optional.',
    metadata: { author: 'openspec', version: '1.0' },
  };
}

export function getOpsxQuickCommandTemplate(): CommandTemplate {
  return {
    name: 'OPSX: Quick',
    description: 'Brief, implement, and open a PR for a small change with no questions',
    category: 'Workflow',
    tags: ['workflow', 'quick', 'autonomous'],
    content: getQuickInstructions(),
  };
}
