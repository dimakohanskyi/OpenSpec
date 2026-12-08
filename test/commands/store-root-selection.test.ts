import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

import {
  getGlobalDataDir,
  registerStore,
} from '../../src/core/index.js';
import { writeStoreMetadataState } from '../../src/core/store/foundation.js';
import { runCLI, type RunCLIResult } from '../helpers/run-cli.js';
import { cleanupTempPath } from '../helpers/temp-cleanup.js';
import { writeSpec } from '../helpers/openspec-fixtures.js';

const VALID_DELTA_SPEC = `## ADDED Requirements

### Requirement: Billing SHALL work
The system SHALL create bills.

#### Scenario: Creates bills
- **WHEN** a billing period ends
- **THEN** a bill is created
`;

const INVALID_DELTA_SPEC = `## ADDED Requirements

### Requirement: Billing SHALL work
The system SHALL create bills.
`;

// Targets a spec that does not exist yet: REMOVED deltas are ignored with a
// human-mode warning, which must never leak into JSON stdout.
const REMOVED_ONLY_DELTA_SPEC = `## REMOVED Requirements

### Requirement: Old billing SHALL go away
`;

// MODIFIED deltas against a spec that does not exist make buildUpdatedSpec
// throw during the prepare pass.
const MODIFIED_ONLY_DELTA_SPEC = `## MODIFIED Requirements

### Requirement: Billing SHALL work
The system SHALL create bills differently.

#### Scenario: Creates bills
- **WHEN** a billing period ends
- **THEN** a bill is created
`;

describe('store root selection for normal commands', { timeout: 30_000 }, () => {
  let tempDir: string;
  let appRepo: string;
  let storeRoot: string;
  let globalDataDir: string;
  let env: NodeJS.ProcessEnv;

  beforeEach(async () => {
    tempDir = fs.realpathSync.native(
      fs.mkdtempSync(path.join(os.tmpdir(), 'openspec-store-root-selection-'))
    );
    env = {
      XDG_DATA_HOME: path.join(tempDir, 'data'),
      XDG_CONFIG_HOME: path.join(tempDir, 'config'),
      OPEN_SPEC_INTERACTIVE: '0',
      OPENSPEC_TELEMETRY: '0',
    };
    globalDataDir = getGlobalDataDir({ env });
    appRepo = path.join(tempDir, 'app-repo');
    fs.mkdirSync(appRepo, { recursive: true });
    storeRoot = await registerStoreFixture('team-context');
  });

  afterEach(() => {
    cleanupTempPath(tempDir);
  });

  function createOpenSpecRoot(rootDir: string): void {
    fs.mkdirSync(path.join(rootDir, 'openspec', 'specs'), { recursive: true });
    fs.mkdirSync(path.join(rootDir, 'openspec', 'changes', 'archive'), { recursive: true });
    fs.writeFileSync(path.join(rootDir, 'openspec', 'config.yaml'), 'schema: spec-driven\n');
  }

  async function registerStoreFixture(id: string): Promise<string> {
    const root = path.join(tempDir, 'stores', id);
    createOpenSpecRoot(root);
    await registerStore({ id, localPath: root, globalDataDir });
    return fs.realpathSync.native(root);
  }

  function createChange(
    rootDir: string,
    name: string,
    options: { deltaSpec?: string | null; tasksDone?: boolean } = {}
  ): string {
    const changeDir = path.join(rootDir, 'openspec', 'changes', name);
    fs.mkdirSync(changeDir, { recursive: true });
    fs.writeFileSync(
      path.join(changeDir, 'proposal.md'),
      '## Why\nBilling needs work.\n\n## What Changes\n- **billing:** Add billing\n'
    );
    fs.writeFileSync(
      path.join(changeDir, 'tasks.md'),
      options.tasksDone === false ? '- [ ] Task 1\n' : '- [x] Task 1\n'
    );
    if (options.deltaSpec !== null) {
      const specDir = path.join(changeDir, 'specs', 'billing');
      fs.mkdirSync(specDir, { recursive: true });
      fs.writeFileSync(path.join(specDir, 'spec.md'), options.deltaSpec ?? VALID_DELTA_SPEC);
    }
    return changeDir;
  }

  function parseJson(result: RunCLIResult): any {
    try {
      return JSON.parse(result.stdout);
    } catch (error) {
      throw new Error(
        `Could not parse JSON.\nCommand: ${result.command}\nstdout:\n${result.stdout}\nstderr:\n${result.stderr}\n${String(error)}`
      );
    }
  }

  function expectNoLocalOpenSpec(): void {
    expect(fs.existsSync(path.join(appRepo, 'openspec'))).toBe(false);
  }

  it.each(['local', 'store', 'declared', 'global_default'] as const)(
    'discovers and reads capabilities in the %s root using the generated guidance (#1689)',
    async (source) => {
      const selectedRoot = source === 'local' ? appRepo : storeRoot;
      const storeArgs = source === 'store' ? ['--store', 'team-context'] : [];
      if (source === 'local' || source === 'store') {
        createOpenSpecRoot(appRepo);
      } else if (source === 'declared') {
        fs.mkdirSync(path.join(appRepo, 'openspec'), { recursive: true });
        fs.writeFileSync(path.join(appRepo, 'openspec', 'config.yaml'), 'store: team-context\n');
      } else {
        const configDir = path.join(tempDir, 'config', 'openspec');
        fs.mkdirSync(configDir, { recursive: true });
        fs.writeFileSync(path.join(configDir, 'config.json'), JSON.stringify({ defaultStore: 'team-context' }));
      }

      const spec = '# Billing\n\n## Purpose\nBills from the selected root.\n\n## Requirements\n\n### Requirement: Billing\nThe system SHALL bill.\n\n#### Scenario: Bills\n- **WHEN** due\n- **THEN** billed\n';
      writeSpec(selectedRoot, 'billing', spec);
      writeSpec(selectedRoot, 'billing/invoices', spec);
      createChange(selectedRoot, 'billing');
      if (source === 'store') {
        // A missing --store on the read must not silently return local content.
        writeSpec(appRepo, 'billing', spec.replace('SHALL bill', 'SHALL use local billing'));
        writeSpec(appRepo, 'local-only', spec);
      }

      const changes = await runCLI(['list', '--json', ...storeArgs], { cwd: appRepo, env });
      expect(changes.exitCode).toBe(0);
      expect(parseJson(changes).changes.map((change: any) => change.name)).toEqual(['billing']);

      const inventory = await runCLI(['list', '--specs', '--json', ...storeArgs], { cwd: appRepo, env });
      expect(inventory.exitCode).toBe(0);
      const json = parseJson(inventory);
      expect(json.specs).toEqual([
        { id: 'billing', requirementCount: 1 },
        { id: 'billing/invoices', requirementCount: 1 },
      ]);
      expect(json.root).toEqual({
        path: selectedRoot,
        source: source === 'local' ? 'nearest' : source,
        ...(source === 'local' ? {} : { store_id: 'team-context' }),
      });

      for (const { id } of json.specs) {
        const shown = await runCLI(
          ['show', id, '--type', 'spec', '--json', '--no-scenarios', ...storeArgs],
          { cwd: appRepo, env }
        );
        expect(shown.exitCode).toBe(0);
        expect(parseJson(shown)).toMatchObject({
          id,
          overview: 'Bills from the selected root.',
          requirementCount: 1,
          requirements: [{ text: 'The system SHALL bill.', scenarios: [] }],
          root: json.root,
        });

        // The overview omits scenarios; decisions use the complete spec.
        const full = await runCLI(['show', id, '--type', 'spec', ...storeArgs], { cwd: appRepo, env });
        expect(full.exitCode).toBe(0);
        expect(full.stdout.trim()).toBe(spec.trim());
      }
    }
  );

  describe('selecting a registered store by id', () => {
    it('creates a change only in the store and names the root on stderr', async () => {
      const result = await runCLI(['new', 'change', 'add-billing', '--store', 'team-context'], {
        cwd: appRepo,
        env,
      });
      expect(result.exitCode).toBe(0);
      expect(result.stderr).toContain(`Using OpenSpec root: team-context (${storeRoot})`);
      expect(result.stdout).toContain("Created change 'add-billing'");
      expect(result.stdout).toContain(
        path.join(storeRoot, 'openspec', 'changes', 'add-billing')
      );

      expect(
        fs.existsSync(path.join(storeRoot, 'openspec', 'changes', 'add-billing'))
      ).toBe(true);
      expectNoLocalOpenSpec();
    });

    it('includes the shared root block and absolute paths in new change JSON', async () => {
      const result = await runCLI(
        ['new', 'change', 'add-billing', '--store', 'team-context', '--json'],
        { cwd: appRepo, env }
      );
      expect(result.exitCode).toBe(0);

      const json = parseJson(result);
      expect(json.root).toEqual({
        path: storeRoot,
        source: 'store',
        store_id: 'team-context',
      });
      expect(path.isAbsolute(json.change.path)).toBe(true);
      expect(json.change.path).toBe(
        path.join(storeRoot, 'openspec', 'changes', 'add-billing')
      );
      expectNoLocalOpenSpec();
    });

    it('wins over the nearest local root', async () => {
      const localRepo = path.join(tempDir, 'local-repo');
      createOpenSpecRoot(localRepo);
      createChange(localRepo, 'local-change');
      createChange(storeRoot, 'store-change');

      const result = await runCLI(['list', '--json', '--store', 'team-context'], {
        cwd: localRepo,
        env,
      });
      expect(result.exitCode).toBe(0);

      const json = parseJson(result);
      const names = json.changes.map((change: any) => change.name);
      expect(names).toContain('store-change');
      expect(names).not.toContain('local-change');
      expect(json.root.store_id).toBe('team-context');
    });

    it('lists an empty team store before any changes exist', async () => {
      const blankStoreRoot = path.join(tempDir, 'stores', 'blank-context');
      fs.mkdirSync(path.join(blankStoreRoot, 'openspec'), { recursive: true });
      fs.writeFileSync(
        path.join(blankStoreRoot, 'openspec', 'config.yaml'),
        'schema: spec-driven\n'
      );
      await writeStoreMetadataState(blankStoreRoot, {
        version: 1,
        id: 'blank-context',
      });
      const registered = await runCLI(
        ['store', 'register', blankStoreRoot, '--json'],
        { cwd: appRepo, env }
      );
      expect(registered.exitCode).toBe(0);

      const result = await runCLI(['list', '--json', '--store', 'blank-context'], {
        cwd: appRepo,
        env,
      });
      expect(result.exitCode).toBe(0);
      const json = parseJson(result);
      expect(json.changes).toEqual([]);
      expect(json.root).toEqual({
        path: fs.realpathSync.native(blankStoreRoot),
        source: 'store',
        store_id: 'blank-context',
      });
    });

    it('reads, validates, shows, and reports status in the selected store', async () => {
      createChange(storeRoot, 'store-change');

      const status = await runCLI(
        ['status', '--change', 'store-change', '--store', 'team-context', '--json'],
        { cwd: appRepo, env }
      );
      expect(status.exitCode).toBe(0);
      const statusJson = parseJson(status);
      expect(statusJson.changeName).toBe('store-change');
      expect(statusJson.schemaName).toBe('spec-driven');
      expect(statusJson.root).toEqual({
        path: storeRoot,
        source: 'store',
        store_id: 'team-context',
      });

      // The batch sweep must select the same root and carry the same store
      // context per change as the single-change path above.
      const batch = await runCLI(['status', '--all', '--store', 'team-context', '--json'], {
        cwd: appRepo,
        env,
      });
      expect(batch.exitCode).toBe(0);
      const batchJson = parseJson(batch);
      expect(batchJson.root).toEqual(statusJson.root);
      expect(batchJson.changes.map((change: { changeName: string }) => change.changeName)).toEqual([
        'store-change',
      ]);
      expect(batchJson.changes[0]).toEqual({ ...statusJson, root: undefined });

      const instructions = await runCLI(
        ['instructions', 'design', '--change', 'store-change', '--store', 'team-context', '--json'],
        { cwd: appRepo, env }
      );
      expect(instructions.exitCode).toBe(0);
      const instructionsJson = parseJson(instructions);
      expect(instructionsJson.artifactId).toBe('design');
      expect(instructionsJson.root.store_id).toBe('team-context');
      expect(path.isAbsolute(instructionsJson.changeDir)).toBe(true);
      expect(instructionsJson.changeDir).toContain(storeRoot);

      const show = await runCLI(
        ['show', 'store-change', '--store', 'team-context', '--json'],
        { cwd: appRepo, env }
      );
      expect(show.exitCode).toBe(0);
      const showJson = parseJson(show);
      expect(showJson.id).toBe('store-change');
      expect(showJson.root.store_id).toBe('team-context');

      const validate = await runCLI(
        ['validate', 'store-change', '--store', 'team-context', '--json'],
        { cwd: appRepo, env }
      );
      expect(validate.exitCode).toBe(0);
      const validateJson = parseJson(validate);
      expect(validateJson.items[0]).toMatchObject({ id: 'store-change', valid: true });
      expect(validateJson.root.store_id).toBe('team-context');

      expectNoLocalOpenSpec();
    });

    it('loads apply operation inputs from the selected store root', async () => {
      createChange(storeRoot, 'store-change');
      fs.writeFileSync(
        path.join(storeRoot, 'openspec', 'config.yaml'),
        `schema: spec-driven
context: Store context
operations:
  apply:
    guidance:
      - Store apply guidance
`
      );

      const applyResult = await runCLI(
        ['instructions', 'apply', '--change', 'store-change', '--store', 'team-context', '--json'],
        { cwd: appRepo, env }
      );
      expect(applyResult.exitCode).toBe(0);
      expect(parseJson(applyResult)).toMatchObject({
        context: 'Store context',
        operationGuidance: ['Store apply guidance'],
        root: { path: storeRoot, store_id: 'team-context' },
      });
      expectNoLocalOpenSpec();
    });

    it('runs bulk validation against the selected store', async () => {
      createChange(storeRoot, 'store-change');

      const result = await runCLI(['validate', '--all', '--store', 'team-context', '--json'], {
        cwd: appRepo,
        env,
      });
      expect(result.exitCode).toBe(0);
      const json = parseJson(result);
      expect(json.items.map((item: any) => item.id)).toContain('store-change');
      expect(json.root.store_id).toBe('team-context');
    });

  });

  describe('initiative links are retired from normal change flows', () => {
    it('rejects --initiative and creates no files', async () => {
      const localRepo = path.join(tempDir, 'initiative-repo');
      createOpenSpecRoot(localRepo);

      const result = await runCLI(
        ['new', 'change', 'linked-change', '--initiative', 'billing-launch'],
        { cwd: localRepo, env }
      );
      expect(result.exitCode).toBe(1);
      const output = result.stdout + result.stderr;
      expect(output).toContain('--initiative is no longer supported');
      expect(
        fs.existsSync(path.join(localRepo, 'openspec', 'changes', 'linked-change'))
      ).toBe(false);
    });

    it('removes openspec set change entirely', async () => {
      const localRepo = path.join(tempDir, 'set-change-repo');
      createOpenSpecRoot(localRepo);
      createChange(localRepo, 'existing-change');
      const metadataPath = path.join(
        localRepo,
        'openspec',
        'changes',
        'existing-change',
        '.openspec.yaml'
      );

      const result = await runCLI(
        ['set', 'change', 'existing-change', '--initiative', 'billing-launch'],
        { cwd: localRepo, env }
      );
      expect(result.exitCode).not.toBe(0);
      expect(result.stdout + result.stderr).toContain('unknown command');
      expect(fs.existsSync(metadataPath)).toBe(false);

      const help = await runCLI(['--help'], { cwd: localRepo, env });
      expect(help.stdout).not.toContain('Set checked-in OpenSpec metadata');
      expect(help.stdout).not.toMatch(/^\s*set\s/m);
    });
  });

  describe('setup and register point to --store usage', () => {
    it('shows --store usage after setup', async () => {
      const result = await runCLI(
        ['store', 'setup', 'fresh-context', '--path', path.join(tempDir, 'fresh-context'), '--no-init-git'],
        { cwd: appRepo, env }
      );
      expect(result.exitCode).toBe(0);
      expect(result.stdout).toContain('openspec new change <change-id> --store fresh-context');
    });

    it('shows --store usage after register', async () => {
      const registerRoot = path.join(tempDir, 'register-context');
      createOpenSpecRoot(registerRoot);
      await writeStoreMetadataState(registerRoot, {
        version: 1,
        id: 'register-context',
      });

      const result = await runCLI(['store', 'register', registerRoot], {
        cwd: appRepo,
        env,
      });
      expect(result.exitCode).toBe(0);
      expect(result.stdout).toContain('openspec new change <change-id> --store register-context');
    });
  });
});
