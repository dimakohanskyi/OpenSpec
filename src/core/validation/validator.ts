import { promises as fs } from 'fs';
import path from 'path';
import { ValidationReport, ValidationIssue } from './types.js';
import { FileSystemUtils } from '../../utils/file-system.js';
import {
  METADATA_FILENAME,
  formatUnknownChangeMetadataKeysMessage,
  readUnknownChangeMetadataKeys,
  resolveSchemaForChange,
} from '../../utils/change-metadata.js';
import { resolveTaskFilesForChange } from '../../utils/task-progress.js';
import { findTaskNumberingIssues } from './task-numbering.js';
import { findMissingTaskCheckboxIssues } from './task-checkboxes.js';
import { getPackageSchemasDir, getSchemaDir } from '../artifact-graph/index.js';
import { VALIDATION_MESSAGES } from './constants.js';

/** A `### Scenario:` heading, as the proposal template writes it. */
const SCENARIO_HEADING = /^###\s+Scenario:\s*\S/m;

export class Validator {
  private strictMode: boolean;

  constructor(strictMode: boolean = false) {
    this.strictMode = strictMode;
  }

  /**
   * Validate one change directory:
   * - unknown keys in `.openspec.yaml` (WARNING)
   * - when `options.projectRoot` is given: a built-in spec-driven proposal
   *   with no `### Scenario:` (WARNING), and the schema's tracked task files
   *   (checkbox format, ambiguous numbering)
   */
  async validateChange(
    changeDir: string,
    options: { projectRoot?: string } = {}
  ): Promise<ValidationReport> {
    const issues: ValidationIssue[] = [];

    const unknownMetadataKeys = readUnknownChangeMetadataKeys(changeDir);
    if (unknownMetadataKeys.length > 0) {
      issues.push({
        level: 'WARNING',
        path: METADATA_FILENAME,
        message: formatUnknownChangeMetadataKeysMessage(unknownMetadataKeys),
      });
    }

    if (options.projectRoot) {
      issues.push(...await this.collectScenarioIssues(changeDir, options.projectRoot));
      issues.push(...await this.collectTaskFileIssues(changeDir, options.projectRoot));
    }

    return this.createReport(issues);
  }

  /**
   * The built-in spec-driven schema keeps the acceptance scenarios in
   * proposal.md. A proposal without one gives the review nothing to check.
   * A missing or unreadable proposal is the artifact graph's business, not
   * this check's.
   */
  private async collectScenarioIssues(
    changeDir: string,
    projectRoot: string
  ): Promise<ValidationIssue[]> {
    if (!this.usesBuiltInSpecDrivenSchema(changeDir, projectRoot)) return [];
    let content: string;
    try {
      content = await fs.readFile(path.join(changeDir, 'proposal.md'), 'utf-8');
    } catch {
      return [];
    }
    if (SCENARIO_HEADING.test(content)) return [];
    return [{ level: 'WARNING', path: 'proposal.md', message: VALIDATION_MESSAGES.CHANGE_NO_SCENARIOS }];
  }

  /**
   * Lints the change's task files.
   *
   * Two checks with deliberately different reach. Checkbox formatting is read
   * from whatever the change's own schema declares as its tracked task output,
   * because every schema's progress, apply and archive behavior is computed by
   * counting checkboxes in exactly those files. Numbering stays scoped to the
   * built-in `spec-driven` schema, whose template is the one that numbers tasks
   * in the first place.
   *
   * The checkbox check never falls back to a bare top-level `tasks.md`: a file
   * no artifact declares is not a tracked task list, and warning about its
   * formatting would be a guess about a file the tool does not read.
   */
  private async collectTaskFileIssues(
    changeDir: string,
    projectRoot: string
  ): Promise<ValidationIssue[]> {
    let trackedFiles: string[];
    try {
      trackedFiles = resolveTaskFilesForChange(changeDir, projectRoot);
    } catch {
      return [];
    }

    const files = trackedFiles.length > 0 ? trackedFiles : [path.join(changeDir, 'tasks.md')];
    const { documents, unreadable } = await this.readTaskDocuments(changeDir, files);
    const toWarning = (issue: { path: string; line: number; message: string }): ValidationIssue => ({
      level: 'WARNING',
      path: issue.path,
      line: issue.line,
      message: issue.message,
    });

    const issues: ValidationIssue[] = [];
    // "No file here holds a checkbox" is a claim about the whole tracked set, so
    // a file that exists but could not be read withdraws it: the checkboxes may
    // be in exactly that file. `validate --archived` is the surface that reports
    // an unreadable task file loudly (#205); this one must not guess from it.
    if (trackedFiles.length > 0 && unreadable === 0) {
      issues.push(...findMissingTaskCheckboxIssues(documents).map(toWarning));
    }
    if (this.usesBuiltInSpecDrivenSchema(changeDir, projectRoot)) {
      issues.push(...findTaskNumberingIssues(documents).map(toWarning));
    }
    return issues;
  }

  /**
   * Reads task files into change-relative documents, counting the ones that
   * exist but could not be read. A file that is simply absent is not counted:
   * the resolver only returns files it found, so the remaining read failures
   * are permissions and I/O, and a check that reasons over the whole set needs
   * to know its evidence was incomplete.
   */
  private async readTaskDocuments(
    changeDir: string,
    files: readonly string[]
  ): Promise<{ documents: Array<{ path: string; content: string }>; unreadable: number }> {
    const documents: Array<{ path: string; content: string }> = [];
    let unreadable = 0;
    for (const file of files) {
      let content: string;
      try {
        content = await fs.readFile(file, 'utf-8');
      } catch (error: any) {
        if (error?.code !== 'ENOENT') unreadable++;
        continue;
      }

      documents.push({ path: this.taskDocumentPath(changeDir, file), content });
    }

    documents.sort((left, right) => left.path.localeCompare(right.path));
    return { documents, unreadable };
  }

  /**
   * Names a task file relative to its change, POSIX-separated.
   *
   * Both sides are canonicalized first. `resolveArtifactOutputs` hands back real
   * paths, while `changeDir` carries whatever spelling the caller resolved, and
   * the two can differ without being apart: on Windows a short 8.3 alias
   * (`RUNNER~1`) against its expanded form turned `tasks.md` into a
   * `../../../..`-prefixed absolute path in the report, and a symlinked project
   * directory does the same elsewhere. Canonicalizing recovers the real
   * relationship. The Windows CI job is the regression guard — the mismatch
   * cannot be staged on POSIX, where the spawned CLI's `process.cwd()` is
   * already physical.
   *
   * A path that still escapes would be a resolver bug rather than a spelling
   * difference, but the report must never leak an absolute filesystem path, so
   * the file name stands in.
   */
  private taskDocumentPath(changeDir: string, file: string): string {
    const relative = path.relative(
      FileSystemUtils.canonicalizeExistingPath(changeDir),
      FileSystemUtils.canonicalizeExistingPath(file)
    );
    const escapes = relative === '' || relative.startsWith('..') || path.isAbsolute(relative);
    return escapes ? path.basename(file) : FileSystemUtils.toPosixPath(relative);
  }

  /**
   * True when the change resolves to the package's own `spec-driven` schema. A
   * project schema that merely reuses the name is not it, so checks written
   * against the built-in template never fire on someone else's task format.
   */
  private usesBuiltInSpecDrivenSchema(changeDir: string, projectRoot: string): boolean {
    try {
      const schemaName = resolveSchemaForChange(changeDir, undefined, projectRoot).replace(
        /\.ya?ml$/,
        ''
      );
      if (schemaName !== 'spec-driven') return false;
      const schemaDir = getSchemaDir(schemaName, projectRoot);
      if (schemaDir === null) return false;
      const builtInSchemaDir = path.join(getPackageSchemasDir(), 'spec-driven');
      return (
        FileSystemUtils.canonicalizeExistingPath(schemaDir) ===
        FileSystemUtils.canonicalizeExistingPath(builtInSchemaDir)
      );
    } catch {
      return false;
    }
  }

  private createReport(issues: ValidationIssue[]): ValidationReport {
    const errors = issues.filter(i => i.level === 'ERROR').length;
    const warnings = issues.filter(i => i.level === 'WARNING').length;
    const info = issues.filter(i => i.level === 'INFO').length;
    
    const valid = this.strictMode 
      ? errors === 0 && warnings === 0
      : errors === 0;
    
    return {
      valid,
      issues,
      summary: {
        errors,
        warnings,
        info,
      },
    };
  }

  isValid(report: ValidationReport): boolean {
    return report.valid;
  }
}
