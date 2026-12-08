import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { promises as fs } from 'fs';
import os from 'os';
import path from 'path';
import { runCLI } from '../helpers/run-cli.js';

/**
 * A name must be a listed change. `openspec validate ../../secret` must not
 * resolve a path outside the root.
 */
describe('validate name guard', () => {
  // Outside the repo working tree: an interrupted run must not leave an
  // untracked `openspec/` + `secret/` fixture for the next `git add -A`.
  let testDir: string;

  beforeEach(async () => {
    testDir = await fs.mkdtemp(path.join(os.tmpdir(), 'openspec-validate-name-guard-'));
    await fs.mkdir(path.join(testDir, 'openspec', 'changes'), { recursive: true });
    await fs.mkdir(path.join(testDir, 'openspec', 'specs'), { recursive: true });
    await fs.mkdir(path.join(testDir, 'secret'), { recursive: true });
    await fs.writeFile(path.join(testDir, 'secret', 'spec.md'), '# secret\n', 'utf-8');
  });

  afterEach(async () => {
    await fs.rm(testDir, { recursive: true, force: true });
  });

  it('refuses a traversing path', async () => {
    const result = await runCLI(['validate', '../../secret'], { cwd: testDir });
    expect(result.exitCode).toBe(1);
    expect(result.stderr).toContain("Unknown item '../../secret'");
  });

  it('refuses a Windows-separator traversing path', async () => {
    const result = await runCLI(['validate', '..\\..\\secret'], { cwd: testDir });
    expect(result.exitCode).toBe(1);
    expect(result.stderr).toContain('Unknown item');
  });

  it('refuses a traversing change name', async () => {
    const result = await runCLI(['validate', '..'], { cwd: testDir });
    expect(result.exitCode).toBe(1);
    expect(result.stderr).toContain("Unknown item '..'");
  });

  it('reports the refusal as JSON for a JSON run', async () => {
    const result = await runCLI(['validate', '../../secret', '--json'], {
      cwd: testDir,
    });
    expect(result.exitCode).toBe(1);
    expect(JSON.parse(result.stdout).status[0].code).toBe('unknown_item');
  });
});
