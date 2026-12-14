import { describe, expect, it } from 'vitest';

import {
  generateSkillContent,
  getCommandContents,
  getSkillTemplates,
} from '../../../src/core/shared/skill-generation.js';
import { ALL_WORKFLOWS, SKILL_WORKFLOWS } from '../../../src/core/profiles.js';
import { WRITING_STYLE_GUIDANCE } from '../../../src/core/templates/workflows/writing-style.js';

/**
 * A skill says the same thing to every user, whatever workflow profile they
 * chose. That is what lets the one static copy published in `skills/` be the
 * file the CLI installs. The workflow list only decides which skills are
 * returned.
 */
const WORKFLOW_LISTS: Array<[string, readonly string[]]> = [
  ['the core set', ['propose', 'explore', 'apply', 'update']],
  ['all workflows', ALL_WORKFLOWS],
  ['a small custom set', ['explore', 'update']],
];

describe('one skill text for every workflow profile', () => {
  const unfiltered = new Map(getSkillTemplates().map((entry) => [entry.dirName, entry]));

  it('covers all workflows without a filter', () => {
    expect([...unfiltered.values()].map((entry) => entry.workflowId).sort()).toEqual(
      [...SKILL_WORKFLOWS].sort()
    );
  });

  it('installs the opt-in learning workflow as both a skill and a command', () => {
    const skill = getSkillTemplates(['learn'])[0];
    const command = getCommandContents(['learn'])[0];
    expect(skill?.dirName).toBe('openspec-learn');
    expect(command?.id).toBe('learn');
    expect(command?.body).toBe(skill?.template.instructions);
    expect(skill?.template.instructions).toContain(
      'the path supplied by the user; `learn.obsidianVaultPath` in the working project\'s `openspec/config.yaml`; `OPENSPEC_OBSIDIAN_VAULT`; then ask the user'
    );
    expect(skill?.template.instructions).toContain('If no project config exists, continue without one');
    expect(skill?.template.instructions).toContain('when both exist, use `config.yaml`');
    expect(skill?.template.instructions).toContain('Resolve a relative configured path from the directory containing `openspec/`');
    expect(skill?.template.instructions).toContain('report the problem and ask rather than silently using another path');
    expect(skill?.template.instructions).toContain('unless the user explicitly asks for a note');
    expect(skill?.template.instructions).toContain('wait for explicit approval before creating or modifying a file');
  });

  it('opens every skill and command with the shared STE writing style', () => {
    for (const { dirName, template } of getSkillTemplates()) {
      expect(template.instructions.startsWith(WRITING_STYLE_GUIDANCE), dirName).toBe(true);
    }
    for (const entry of getCommandContents()) {
      expect(entry.body.startsWith(WRITING_STYLE_GUIDANCE), entry.id).toBe(true);
    }
  });

  it('installs the quick workflow as both a skill and a command', () => {
    const skill = getSkillTemplates(['quick'])[0];
    const command = getCommandContents(['quick'])[0];
    expect(skill?.dirName).toBe('openspec-quick');
    expect(command?.id).toBe('quick');
    expect(command?.body).toBe(skill?.template.instructions);
    expect(skill?.template.instructions).toContain('openspec new change "<name>" --schema quick');
    expect(skill?.template.instructions).toContain('Never ask the user a question');
  });

  it('installs the retro workflow as both a skill and a command', () => {
    const skill = getSkillTemplates(['retro'])[0];
    const command = getCommandContents(['retro'])[0];
    expect(skill?.dirName).toBe('openspec-retro');
    expect(command?.id).toBe('retro');
    expect(command?.body).toBe(skill?.template.instructions);
    expect(skill?.template.instructions).toContain('It occurs in 2 or more different PRs');
    expect(skill?.template.instructions).toContain('Never merge the retro PR');
  });

  it('captures the agreement in explore and reads it in the planning workflows', () => {
    const explore = getSkillTemplates(['explore'])[0]?.template.instructions ?? '';
    expect(explore).toContain('openspec/changes/<name>/agreement.md');
    expect(explore).toContain('Confirmed: yes');
    expect(explore).not.toContain('SANDBOX_NAME');
    for (const id of ['propose', 'ff', 'continue', 'new']) {
      const text = getSkillTemplates([id])[0]?.template.instructions ?? '';
      expect(text, id).toContain('`agreement.md`');
      expect(text, id).toContain('source of truth');
      expect(text, id).not.toContain('SANDBOX_NAME');
    }
  });

  it('installs the code-review workflow as both a skill and a command', () => {
    const skill = getSkillTemplates(['code-review'])[0];
    const command = getCommandContents(['code-review'])[0];
    const text = skill?.template.instructions ?? '';
    expect(skill?.dirName).toBe('openspec-code-review');
    expect(command?.id).toBe('code-review');
    expect(command?.body).toBe(text);
    expect(text).toContain('echo "$SANDBOX_NAME"');
    expect(text).toContain('sandbox/code-review.sh');
    expect(text).toContain('same model as QA reviewer');
    expect(text).toContain('Never post more than one comment');
    expect(text).toContain('Never approve, request changes, push, commit, or merge');
    expect(text).toContain('Never run the app or the tests');
  });

  it('installs the plan-review workflow as both a skill and a command', () => {
    const skill = getSkillTemplates(['plan-review'])[0];
    const command = getCommandContents(['plan-review'])[0];
    const text = skill?.template.instructions ?? '';
    expect(skill?.dirName).toBe('openspec-plan-review');
    expect(command?.id).toBe('plan-review');
    expect(command?.body).toBe(text);
    expect(text).toContain('echo "$SANDBOX_NAME"');
    expect(text).toContain('sandbox/plan-review.sh');
    expect(text).toContain('Do not read any session log of explore or propose');
    expect(text).toContain('The first line is exactly `Verdict: pass`, `Verdict: changes`, or `Verdict: needs-human`');
    expect(text).toContain('Write only `openspec/changes/<name>/reviews/plan-<n>.md`');
  });

  it('installs the review workflow as both a skill and a command', () => {
    const skill = getSkillTemplates(['review'])[0];
    const command = getCommandContents(['review'])[0];
    const text = skill?.template.instructions ?? '';
    expect(skill?.dirName).toBe('openspec-review');
    expect(command?.id).toBe('review');
    expect(command?.body).toBe(text);
    expect(text).toContain('Do not read design.md');
    expect(text).toContain('A new test that passes without the change does not test the change');
    expect(text).toContain('Green tests alone never give PASS');
    expect(text).toContain('`Review model:` in openspec/config.yaml');
    expect(text).toContain('Never push, commit, approve, request changes, or merge');
  });

  it.each(WORKFLOW_LISTS)('returns only the listed skills for %s, each with the unfiltered text', (_label, workflows) => {
    const selected = getSkillTemplates(workflows);

    expect(selected.map((entry) => entry.workflowId).sort()).toEqual([...workflows].sort());
    for (const { dirName, template } of selected) {
      const reference = unfiltered.get(dirName)!.template;
      expect(template.instructions, dirName).toBe(reference.instructions);
      expect(generateSkillContent(template, 'TEST'), dirName).toBe(
        generateSkillContent(reference, 'TEST')
      );
    }
  });

  it('leaves no conditional marker in any generated text', () => {
    for (const [, workflows] of [...WORKFLOW_LISTS, ['unfiltered', undefined] as const]) {
      for (const { dirName, template } of getSkillTemplates(workflows)) {
        expect(generateSkillContent(template, 'TEST'), dirName).not.toContain('[[opsx:');
      }
      for (const { id, body } of getCommandContents(workflows)) {
        expect(body, id).not.toContain('[[opsx:');
      }
    }
  });
});
