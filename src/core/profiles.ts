/**
 * Profile System
 *
 * Defines workflow profiles that control which workflows are installed.
 * Profiles determine WHICH workflows; delivery (in global config) determines HOW.
 */

import type { Profile } from './global-config.js';

/**
 * Core workflows included in the 'core' profile.
 * These provide the streamlined experience for new users.
 */
export const CORE_WORKFLOWS = ['propose', 'explore', 'apply', 'update'] as const;

/**
 * All available workflows in the system.
 */
export const ALL_WORKFLOWS = [
  'propose',
  'explore',
  'new',
  'continue',
  'apply',
  'update',
  'ff',
  'verify',
  'onboard',
  'learn',
  'quick',
  'retro',
  'review',
  'code-review',
  'plan-review',
] as const;

/**
 * Workflows earlier releases installed and this one removed. They are in no
 * profile. Update and cleanup still look for their files, to delete them.
 */
export const RETIRED_WORKFLOWS = ['sync', 'archive', 'bulk-archive'] as const;

export type WorkflowId = (typeof ALL_WORKFLOWS)[number];
export type CoreWorkflowId = (typeof CORE_WORKFLOWS)[number];

/**
 * The router skill's id. The router is the entry point to the workflows, not a
 * workflow a profile picks, so it is in neither list above.
 */
export const ROUTER_WORKFLOW = 'router';

/** Every id that installs a skill: the workflows a profile can pick, and the router. */
export const SKILL_WORKFLOWS = [...ALL_WORKFLOWS, ROUTER_WORKFLOW] as const;
export type SkillWorkflowId = (typeof SKILL_WORKFLOWS)[number];

/**
 * What a profile's workflows install: those workflows and the router. A
 * profile with no workflows installs nothing, so it gets no router either.
 */
export function withRouter(workflows: readonly string[]): readonly string[] {
  if (!workflows.length || workflows.includes(ROUTER_WORKFLOW)) return workflows;
  return [...workflows, ROUTER_WORKFLOW];
}

/**
 * Resolves which workflows should be active for a given profile configuration.
 *
 * - 'core' profile always returns CORE_WORKFLOWS
 * - 'custom' profile returns the provided customWorkflows, without ids that no longer exist
 */
export function getProfileWorkflows(
  profile: Profile,
  customWorkflows?: string[]
): readonly string[] {
  if (profile === 'custom') {
    // Ids a release removed (`sync`, `archive`, `bulk-archive`) stay in old
    // global configs. Drop them instead of failing.
    return (customWorkflows ?? []).filter((workflow) =>
      (ALL_WORKFLOWS as readonly string[]).includes(workflow)
    );
  }
  return CORE_WORKFLOWS;
}
