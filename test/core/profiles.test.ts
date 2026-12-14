import { describe, it, expect } from 'vitest';

import {
  CORE_WORKFLOWS,
  ALL_WORKFLOWS,
  getProfileWorkflows,
  withRouter,
} from '../../src/core/profiles.js';

describe('profiles', () => {
  describe('CORE_WORKFLOWS', () => {
    it('should contain the default core workflows', () => {
      expect(CORE_WORKFLOWS).toEqual(['propose', 'explore', 'apply', 'update']);
    });

    it('should include update in the core profile (default install, not expanded-only)', () => {
      expect(CORE_WORKFLOWS).toContain('update');
    });

    it('should be a subset of ALL_WORKFLOWS', () => {
      for (const workflow of CORE_WORKFLOWS) {
        expect(ALL_WORKFLOWS).toContain(workflow);
      }
    });
  });

  describe('ALL_WORKFLOWS', () => {
    it('should contain all 15 workflows', () => {
      expect(ALL_WORKFLOWS).toHaveLength(15);
    });

    it('should contain expected workflow IDs', () => {
      const expected = [
        'propose', 'explore', 'new', 'continue', 'apply', 'update',
        'ff', 'verify', 'onboard', 'learn', 'quick', 'retro', 'review', 'code-review', 'plan-review',
      ];
      expect([...ALL_WORKFLOWS]).toEqual(expected);
    });
  });

  describe('getProfileWorkflows', () => {
    it('should return core workflows for core profile', () => {
      const result = getProfileWorkflows('core');
      expect(result).toEqual(CORE_WORKFLOWS);
    });

    it('should return core workflows for core profile even if customWorkflows provided', () => {
      const result = getProfileWorkflows('core', ['new', 'apply']);
      expect(result).toEqual(CORE_WORKFLOWS);
    });

    it('should return custom workflows for custom profile', () => {
      const customWorkflows = ['explore', 'new', 'apply', 'ff'];
      const result = getProfileWorkflows('custom', customWorkflows);
      expect(result).toEqual(customWorkflows);
    });

    it('should drop workflow ids that no longer exist', () => {
      const result = getProfileWorkflows('custom', ['propose', 'sync', 'archive', 'bulk-archive', 'apply']);
      expect(result).toEqual(['propose', 'apply']);
    });

    it('should return empty array for custom profile with no customWorkflows', () => {
      const result = getProfileWorkflows('custom');
      expect(result).toEqual([]);
    });

    it('should return empty array for custom profile with empty customWorkflows', () => {
      const result = getProfileWorkflows('custom', []);
      expect(result).toEqual([]);
    });
  });

  describe('withRouter', () => {
    it('adds the router to any profile that has a workflow', () => {
      expect(withRouter(CORE_WORKFLOWS)).toEqual([...CORE_WORKFLOWS, 'router']);
      expect(withRouter(['apply'])).toEqual(['apply', 'router']);
    });

    it('adds nothing to a profile with no workflows', () => {
      expect(withRouter([])).toEqual([]);
    });

    it('keeps the router out of the workflows a profile can pick', () => {
      expect(ALL_WORKFLOWS).not.toContain('router');
      expect(CORE_WORKFLOWS).not.toContain('router');
    });
  });
});
