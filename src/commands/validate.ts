import type { Ora } from 'ora';
import path from 'path';
import {
  describeNestedChange,
  findNestedChangesIn,
  NESTED_CHANGE_ISSUE_MARKER,
} from '../utils/nested-change.js';
import { Validator } from '../core/validation/validator.js';
import type { ValidationIssue } from '../core/validation/types.js';
import {
  resolveRootForCommand,
  toRootOutput,
  withStoreFlag,
  type ResolvedOpenSpecRoot,
  isStoreSelectedRoot,
} from '../core/root-selection.js';
import { canRenderSpinner, isInteractive, resolveNoInteractive } from '../utils/interactive.js';
import { getAvailableChanges } from './workflow/shared.js';
import { nearestMatches } from '../utils/match.js';
import { promises as fs } from 'fs';
import { FileSystemUtils } from '../utils/file-system.js';
import { folderStyleNameProblem } from '../core/id.js';
import { readConfigParseError } from '../core/project-config.js';
import { readLifecycleConfigForRoot } from '../core/lifecycle.js';

type ItemType = 'change';
/** Bulk results also carry project config checks (`validate --all` only). */
type BulkItemType = ItemType | 'config';

interface ExecuteOptions {
  all?: boolean;
  changes?: boolean;
  report?: string;
  strict?: boolean;
  json?: boolean;
  noInteractive?: boolean;
  interactive?: boolean; // Commander sets this to false when --no-interactive is used
  concurrency?: string;
  store?: string;
  storePath?: string;
}

interface BulkItemResult {
  id: string;
  type: BulkItemType;
  valid: boolean;
  issues: { level: 'ERROR' | 'WARNING' | 'INFO'; path: string; message: string }[];
  durationMs: number;
}

type BulkScope = 'all' | 'changes';

interface BulkValidationResult<T extends BulkItemResult = BulkItemResult> {
  items: T[];
  summary: {
    totals: { items: number; passed: number; failed: number };
    byType: Partial<Record<BulkItemType, { items: number; passed: number; failed: number }>>;
  };
  root: ReturnType<typeof toRootOutput>;
}

/** Findings are a distinct report, not a partial full-v1 items collection. */
export function projectValidationFindings<T extends BulkItemResult>(full: BulkValidationResult<T>, scope: BulkScope) {
  const itemFindings = full.items.filter(item => item.issues.length > 0);
  return {
    report: {
      kind: 'validation-findings' as const,
      version: '1.0' as const,
      scope,
      returnedItems: itemFindings.length,
      totalItems: full.summary.totals.items,
    },
    itemFindings,
    summary: full.summary,
    root: full.root,
  };
}

export class ValidateCommand {
  async execute(itemName: string | undefined, options: ExecuteOptions = {}): Promise<void> {
    const bulk = options.all || options.changes;
    let findingsScope: BulkScope | undefined;
    if (options.report !== undefined) {
      const message = options.report !== 'full' && options.report !== 'findings'
        ? `Unknown validation report '${options.report}'.`
        : itemName !== undefined
          ? 'A validation report cannot be combined with an item name.'
          : !bulk
            ? 'A validation report requires an explicit bulk scope.'
            : undefined;
      if (message) {
        const fix = 'Use --report full|findings with --all or --changes, without an item name.';
        if (options.json) {
          console.log(JSON.stringify({ status: [{ severity: 'error', code: 'invalid_validation_report_request', message, fix }] }, null, 2));
        } else {
          console.error(`Error: ${message}`);
          console.error(`Fix: ${fix}`);
        }
        process.exitCode = 1;
        return;
      }
      if (options.report === 'findings') {
        findingsScope = options.all ? 'all' : 'changes';
      }
    }
    const root = await resolveRootForCommand(options, {
      json: options.json,
      ...(bulk ? { allowImplicitRoot: false } : {}),
    });
    if (!root) {
      return;
    }

    // Every other command ignores an unreadable or unparseable config with a
    // warning, so validate is where CI has to catch it (#1892).
    const configError = readConfigParseError(root.path);
    if (configError) {
      const unreadable = configError.kind === 'read';
      const message = unreadable
        ? `Could not read ${configError.filePath} (${configError.message}).`
        : `Could not parse ${configError.filePath} (${configError.message}).`;
      const fix = unreadable
        ? `Make ${configError.filePath} a readable file, or remove it.`
        : `Fix the YAML syntax in ${configError.filePath}.`;
      const code = unreadable ? 'unreadable_config' : 'unparseable_config';
      if (options.json) {
        console.log(JSON.stringify({ status: [{ severity: 'error', code, message, fix }] }, null, 2));
      } else {
        console.error(`Error: ${message}`);
        console.error(`Fix: ${fix}`);
      }
      process.exitCode = 1;
      return;
    }

    const interactive = isInteractive(options);

    // Handle bulk flags first
    if (bulk) {
      await this.runBulkValidation(root, {
        changes: true,
        config: !!options.all,
      }, { strict: !!options.strict, json: !!options.json, concurrency: options.concurrency, noInteractive: resolveNoInteractive(options), findingsScope });
      return;
    }

    // No item and no flags
    if (!itemName) {
      if (interactive) {
        await this.runInteractiveSelector(root, { strict: !!options.strict, json: !!options.json, concurrency: options.concurrency });
        return;
      }
      this.printNonInteractiveHint(root);
      process.exitCode = 1;
      return;
    }

    await this.validateDirectItem(root, itemName, { strict: !!options.strict, json: !!options.json });
  }

  /**
   * Resolve change IDs by directory existence within the resolved root — the
   * same rule `openspec status`/`instructions` use (`getAvailableChanges`) —
   * rather than requiring `proposal.md`. This lets `validate` resolve a
   * scaffolded or still-authoring change that the sibling commands already
   * resolve (#1182). Sorted to preserve the prior `getActiveChangeIds` ordering.
   */
  private async listChangeIds(root: ResolvedOpenSpecRoot): Promise<string[]> {
    const ids = await getAvailableChanges(root.path, root.changesDir);
    return ids.sort();
  }

  private async runInteractiveSelector(root: ResolvedOpenSpecRoot, opts: { strict: boolean; json: boolean; concurrency?: string }): Promise<void> {
    const { select } = await import('@inquirer/prompts');
    const choice = await select({
      message: 'What would you like to validate?',
      choices: [
        { name: 'All changes', value: 'changes' },
        { name: 'Pick a specific change', value: 'one' },
      ],
    });

    if (choice === 'changes') return this.runBulkValidation(root, { changes: true }, opts);

    const changes = await this.listChangeIds(root);
    if (changes.length === 0) {
      console.error('No items found to validate.');
      process.exitCode = 1;
      return;
    }
    const picked = await select<string>({ message: 'Pick a change', choices: changes.map(id => ({ name: id, value: id })) });
    await this.validateByType(root, 'change', picked, opts);
  }

  private printNonInteractiveHint(root: ResolvedOpenSpecRoot): void {
    console.error('Nothing to validate. Try one of:');
    console.error(`  ${withStoreFlag(root, 'openspec validate --all')}`);
    console.error(`  ${withStoreFlag(root, 'openspec validate --changes')}`);
    console.error(`  ${withStoreFlag(root, 'openspec validate <item-name>')}`);
    console.error('Or run in an interactive terminal.');
  }

  private async validateDirectItem(root: ResolvedOpenSpecRoot, itemName: string, opts: { strict: boolean; json: boolean }): Promise<void> {
    const changes = await this.listChangeIds(root);

    if (!changes.includes(itemName)) {
      const suggestions = nearestMatches(itemName, changes);
      const message = suggestions.length
        ? `Unknown item '${itemName}'. Did you mean: ${suggestions.join(', ')}?`
        : `Unknown item '${itemName}'.`;
      if (opts.json) {
        console.log(
          JSON.stringify(
            { status: [{ severity: 'error', code: 'unknown_item', message }] },
            null,
            2
          )
        );
      } else {
        console.error(message);
      }
      process.exitCode = 1;
      return;
    }

    await this.validateByType(root, 'change', itemName, opts);
  }

  /**
   * A namespace folder wrapping nested change directories has no artifacts of
   * its own and never will, so the nesting is reported instead of a generic
   * error that points at a directory that is not the change (#1846). Returns
   * undefined for every ordinary change.
   */
  private async nestedChangeReport(
    root: ResolvedOpenSpecRoot,
    id: string
  ): Promise<{ valid: false; issues: ValidationIssue[] } | undefined> {
    const nested = await findNestedChangesIn(root.changesDir, id);
    if (!nested) return undefined;
    return {
      valid: false,
      issues: [{ level: 'ERROR', path: 'file', message: describeNestedChange(nested) }],
    };
  }

  private async validateByType(root: ResolvedOpenSpecRoot, type: ItemType, id: string, opts: { strict: boolean; json: boolean }): Promise<void> {
    // The name still has to be guarded before it is joined onto a directory.
    const nameProblem = folderStyleNameProblem(id, 'Change name');
    if (nameProblem) {
      if (opts.json) {
        console.log(
          JSON.stringify(
            { status: [{ severity: 'error', code: 'invalid_item', message: nameProblem }] },
            null,
            2
          )
        );
      } else {
        console.error(nameProblem);
      }
      process.exitCode = 1;
      return;
    }
    const validator = new Validator(opts.strict);
    const changeDir = path.join(root.changesDir, id);
    const start = Date.now();
    const nestedReport = await this.nestedChangeReport(root, id);
    if (nestedReport) {
      this.printReport(type, id, nestedReport, Date.now() - start, opts.json, root);
      process.exitCode = 1;
      return;
    }
    const report = await validator.validateChange(changeDir, { projectRoot: root.path });
    const durationMs = Date.now() - start;
    this.printReport(type, id, report, durationMs, opts.json, root);
    process.exitCode = report.valid ? 0 : 1;
  }

  private printReport(type: ItemType, id: string, report: { valid: boolean; issues: any[] }, durationMs: number, json: boolean, root: ResolvedOpenSpecRoot): void {
    if (json) {
      const out = { items: [{ id, type, valid: report.valid, issues: report.issues, durationMs }], summary: { totals: { items: 1, passed: report.valid ? 1 : 0, failed: report.valid ? 0 : 1 }, byType: { [type]: { items: 1, passed: report.valid ? 1 : 0, failed: report.valid ? 0 : 1 } } }, version: '1.0', root: toRootOutput(root) };
      console.log(JSON.stringify(out, null, 2));
      return;
    }
    if (report.valid) {
      console.log(`Change '${id}' is valid`);
    } else {
      console.error(`Change '${id}' has issues`);
    }
    for (const issue of report.issues) {
      const prefix = issue.level === 'ERROR' ? '✗' : issue.level === 'WARNING' ? '⚠' : 'ℹ';
      console.error(`${prefix} [${issue.level}] ${issue.path}: ${issue.message}`);
    }
    if (!report.valid) {
      this.printNextSteps(type, id, root, report.issues);
    }
  }

  private printNextSteps(type: ItemType, id: string, root: ResolvedOpenSpecRoot, issues: Array<{ message: string }> = []): void {
    const bullets: string[] = [];
    // A namespace folder is not a change, so the proposal bullets below would
    // point at a directory that cannot hold one (#1846).
    const nestedIssue = issues.some(i => i.message.includes(NESTED_CHANGE_ISSUE_MARKER));
    if (nestedIssue) {
      bullets.push('- Move each nested change directly under openspec/changes/, folding the namespace into its name');
      bullets.push('- Change directories are always flat');
    } else {
      bullets.push('- Add a "## Scenarios" section to proposal.md: one "### Scenario: <name>" per behavior, with "- **WHEN**" and "- **THEN**" bullets');
      bullets.push('- Each task MUST be a checkbox: "- [ ] 1.1 Task description"');
      bullets.push(`- Re-run with --json to see the structured report: ${withStoreFlag(root, `openspec validate ${id} --json`)}`);
    }
    console.error('Next steps:');
    bullets.forEach(b => console.error(`  ${b}`));
  }

  private printFindingsReport(full: BulkValidationResult, scope: BulkScope, json: boolean, root: ResolvedOpenSpecRoot): void {
    const findings = projectValidationFindings(full, scope);
    if (json) {
      console.log(JSON.stringify(findings, null, 2));
      return;
    }
    console.log(`Scope: ${scope} (${findings.report.totalItems} items)`);
    if (findings.itemFindings.length === 0) {
      console.log('No item findings.');
    }
    for (const item of findings.itemFindings) {
      console.error(`${item.type}/${item.id}`);
      for (const issue of item.issues) {
        console.error(`  [${issue.level}] ${issue.path}: ${issue.message}`);
      }
    }
    const totals = findings.summary.totals;
    console.log(`Totals: ${totals.passed} passed, ${totals.failed} failed (${totals.items} items)`);
    this.printBulkDetails(full.items, root);
  }

  private printBulkDetails(results: BulkItemResult[], root: ResolvedOpenSpecRoot): void {
    const firstFailure = results.find((res) => !res.valid);
    if (firstFailure?.type === 'config') {
      console.log(`Details: ${withStoreFlag(root, 'openspec lifecycle actions')}`);
    } else if (firstFailure) {
      const storeFlag = isStoreSelectedRoot(root) ? ` --store ${root.storeId}` : '';
      console.log(`Details: openspec validate ${firstFailure.id}${storeFlag}`);
    }
  }

  private async runBulkValidation(root: ResolvedOpenSpecRoot, scope: { changes: boolean; config?: boolean }, opts: { strict: boolean; json: boolean; concurrency?: string; noInteractive?: boolean; findingsScope?: BulkScope }): Promise<void> {
    let spinner: Ora | undefined;
    if (!opts.json && isInteractive(opts) && canRenderSpinner()) {
      const { default: ora } = await import('ora');
      spinner = ora('Validating...').start();
    }
    const changeIds = scope.changes ? await this.listChangeIds(root) : [];

    const DEFAULT_CONCURRENCY = 6;
    const maxSuggestions = 5; // used by nearestMatches
    const concurrency = normalizeConcurrency(opts.concurrency) ?? normalizeConcurrency(process.env.OPENSPEC_CONCURRENCY) ?? DEFAULT_CONCURRENCY;
    const validator = new Validator(opts.strict);
    const queue: Array<() => Promise<BulkItemResult>> = [];

    for (const id of changeIds) {
      queue.push(async () => {
        const start = Date.now();
        const changeDir = path.join(root.changesDir, id);
        const nestedReport = await this.nestedChangeReport(root, id);
        if (nestedReport) {
          return {
            id,
            type: 'change' as const,
            valid: false,
            issues: nestedReport.issues,
            durationMs: Date.now() - start,
          };
        }
        const report = await validator.validateChange(changeDir, { projectRoot: root.path });
        const durationMs = Date.now() - start;
        return { id, type: 'change' as const, valid: report.valid, issues: report.issues, durationMs };
      });
    }
    // Strict lifecycle config is checked by --all only, so a lifecycle typo
    // never blocks --changes or single-item validation.
    const lifecycle = scope.config ? readLifecycleConfigForRoot(root) : { status: 'unconfigured' as const };
    const configResults: BulkItemResult[] = lifecycle.status === 'unconfigured' ? [] : [{
      id: 'lifecycle',
      type: 'config',
      valid: lifecycle.status === 'ok',
      issues: lifecycle.status === 'invalid'
        ? lifecycle.issues.map((message) => ({ level: 'ERROR' as const, path: 'lifecycle', message }))
        : [],
      durationMs: 0,
    }];
    if (queue.length === 0 && configResults.length === 0) {
      spinner?.stop();

      const summary = {
        totals: { items: 0, passed: 0, failed: 0 },
        byType: {
          ...(scope.changes ? { change: { items: 0, passed: 0, failed: 0 } } : {}),
        },
      } as const;

      if (opts.findingsScope) {
        this.printFindingsReport({ items: [], summary, root: toRootOutput(root) }, opts.findingsScope, opts.json, root);
      } else if (opts.json) {
        const out = { items: [] as BulkItemResult[], summary, version: '1.0', root: toRootOutput(root) };
        console.log(JSON.stringify(out, null, 2));
      } else {
        console.log('No items found to validate.');
      }

      process.exitCode = 0;
      return;
    }

    const results: BulkItemResult[] = [];
    let index = 0;
    let running = 0;
    let passed = 0;
    let failed = 0;

    // A config-only run has an empty queue, and next() would never resolve.
    if (queue.length > 0) await new Promise<void>((resolve) => {
      const next = () => {
        while (running < concurrency && index < queue.length) {
          const currentIndex = index++;
          const task = queue[currentIndex];
          running++;
          if (spinner) spinner.text = `Validating (${currentIndex + 1}/${queue.length})...`;
          task()
            .then(res => {
              results.push(res);
              if (res.valid) passed++; else failed++;
            })
            .catch((error: any) => {
              const message = error?.message || 'Unknown error';
              const res: BulkItemResult = { id: changeIds[currentIndex] ?? 'unknown', type: 'change' as const, valid: false, issues: [{ level: 'ERROR', path: 'file', message }], durationMs: 0 };
              results.push(res);
              failed++;
            })
            .finally(() => {
              running--;
              if (index >= queue.length && running === 0) resolve();
              else next();
            });
        }
      };
      next();
    });

    spinner?.stop();

    results.sort((a, b) => a.id.localeCompare(b.id));
    for (const res of configResults) {
      results.push(res);
      if (res.valid) passed++; else failed++;
    }
    const summary = {
      totals: { items: results.length, passed, failed },
      byType: {
        ...(scope.changes ? { change: summarizeType(results, 'change') } : {}),
        ...(configResults.length > 0 ? { config: summarizeType(results, 'config') } : {}),
      },
    } as const;

    if (opts.findingsScope) {
      this.printFindingsReport({ items: results, summary, root: toRootOutput(root) }, opts.findingsScope, opts.json, root);
    } else if (opts.json) {
      const out = { items: results, summary, version: '1.0', root: toRootOutput(root) };
      console.log(JSON.stringify(out, null, 2));
    } else {
      for (const res of results) {
        if (res.valid) console.log(`✓ ${res.type}/${res.id}`);
        else console.error(`✗ ${res.type}/${res.id}`);
        for (const issue of res.issues) {
          const prefix = issue.level === 'ERROR' ? '✗' : issue.level === 'WARNING' ? '⚠' : 'ℹ';
          console.error(`  ${prefix} [${issue.level}] ${issue.path}: ${issue.message}`);
        }
      }
      console.log(`Totals: ${summary.totals.passed} passed, ${summary.totals.failed} failed (${summary.totals.items} items)`);
      this.printBulkDetails(results, root);
    }

    process.exitCode = failed > 0 ? 1 : 0;
  }
}

function summarizeType(results: BulkItemResult[], type: BulkItemType) {
  const filtered = results.filter(r => r.type === type);
  const items = filtered.length;
  const passed = filtered.filter(r => r.valid).length;
  const failed = items - passed;
  return { items, passed, failed };
}

function normalizeConcurrency(value?: string): number | undefined {
  if (!value) return undefined;
  const n = parseInt(value, 10);
  if (Number.isNaN(n) || n <= 0) return undefined;
  return n;
}
