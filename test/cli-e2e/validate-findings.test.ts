import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { promises as fs } from 'fs';
import path from 'path';
import { tmpdir } from 'os';
import { runCLI } from '../helpers/run-cli.js';

describe('validation report CLI contract', () => {
  let projectDir: string;

  beforeAll(async () => {
    projectDir = await fs.mkdtemp(path.join(tmpdir(), 'openspec-findings-e2e-'));
    await fs.mkdir(path.join(projectDir, 'openspec', 'specs'), { recursive: true });
    await fs.writeFile(path.join(projectDir, 'openspec', 'config.yaml'), 'schema: spec-driven\n');
  });

  afterAll(async () => {
    await fs.rm(projectDir, { recursive: true, force: true });
  });

  it.each([
    ['--all', '--report', 'unknown'],
    ['--all', '--report=FINDINGS'],
    ['--report', 'findings'],
    ['some-item', '--all', '--report', 'full'],
  ])('returns semantic errors as JSON before resolving a nonexistent store: %j', async (...args) => {
    const result = await runCLI(['validate', ...args, '--json', '--store', 'missing-store'], { cwd: projectDir });
    expect(result.exitCode).toBe(1);
    expect(result.stderr).toBe('');
    expect(JSON.parse(result.stdout)).toEqual({ status: [{
      severity: 'error', code: 'invalid_validation_report_request',
      message: expect.any(String), fix: expect.any(String),
    }] });
  });

  it('keeps a missing report argument as a parser syntax error', async () => {
    const result = await runCLI(['validate', '--all', '--json', '--report'], { cwd: projectDir });
    expect(result.exitCode).toBe(1);
    expect(result.stdout).toBe('');
    expect(result.stderr).toContain("option '--report <full|findings>' argument missing");
  });

  it('retains root failure diagnostics instead of fabricating an empty report', async () => {
    const result = await runCLI(['validate', '--all', '--report', 'findings', '--json', '--store', 'missing-store'], { cwd: projectDir });
    expect(result.exitCode).toBe(1);
    expect(result.stderr).toBe('');
    const output = JSON.parse(result.stdout);
    expect(output.status).toHaveLength(1);
    expect(output.status[0].severity).toBe('error');
    expect(output.status[0].code).not.toBe('invalid_validation_report_request');
    expect(output).not.toHaveProperty('report');
  });
});
