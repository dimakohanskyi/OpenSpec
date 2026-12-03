import * as fs from 'node:fs';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';

import { parseSchema } from '../../src/core/artifact-graph/schema.js';

const SCHEMA_DIR = path.join(__dirname, '..', '..', 'schemas', 'quick');

describe('quick schema', () => {
  const schema = parseSchema(fs.readFileSync(path.join(SCHEMA_DIR, 'schema.yaml'), 'utf-8'));

  it('has one brief artifact that apply tracks', () => {
    expect(schema.artifacts.map((a) => a.id)).toEqual(['brief']);
    expect(schema.apply?.requires).toEqual(['brief']);
    expect(schema.apply?.tracks).toBe('brief.md');
    expect(fs.existsSync(path.join(SCHEMA_DIR, 'templates', 'brief.md'))).toBe(true);
  });

  it('never asks, escalates big work, and deletes the change after the PR', () => {
    const apply = schema.apply?.instruction ?? '';
    expect(apply).toContain('Do not ask the user any question');
    expect(apply).toContain('STATUS: BLOCKED');
    expect(apply).toContain('Never stage or commit anything under openspec/');
    expect(apply).toContain('Delete the change: after the PR exists');
  });

  it('escalates only risky work, keeps secrets out of worktrees, and stamps the agent', () => {
    const brief = schema.artifacts[0]?.instruction ?? '';
    const apply = schema.apply?.instruction ?? '';
    expect(brief).toContain('Escalate only if the change does one of these');
    expect(brief).toContain('(default 10)');
    expect(apply).toContain('never copy `.env` or other `.env*` files');
    expect(apply).toContain('git worktree add .worktrees/<branch>');
    expect(apply).toContain('Assisted-by: <agent-name>/<model>');
    expect(apply).toContain('`Agent name:` in');
    expect(apply).toContain('Workflow: quick');
  });
});
