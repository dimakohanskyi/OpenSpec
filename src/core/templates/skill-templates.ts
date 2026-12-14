/**
 * Agent Skill Templates
 *
 * Compatibility facade that re-exports split workflow template modules.
 */

export type { SkillTemplate, CommandTemplate } from './types.js';

export { getExploreSkillTemplate, getOpsxExploreCommandTemplate } from './workflows/explore.js';
export { getNewChangeSkillTemplate, getOpsxNewCommandTemplate } from './workflows/new-change.js';
export { getContinueChangeSkillTemplate, getOpsxContinueCommandTemplate } from './workflows/continue-change.js';
export { getApplyInstructions, getApplyChangeSkillTemplate, getOpsxApplyCommandTemplate } from './workflows/apply-change.js';
export { getUpdateChangeSkillTemplate, getOpsxUpdateCommandTemplate } from './workflows/update-change.js';
export { getFfChangeSkillTemplate, getOpsxFfCommandTemplate } from './workflows/ff-change.js';
export { getVerifyChangeSkillTemplate, getOpsxVerifyCommandTemplate } from './workflows/verify-change.js';
export { getOnboardSkillTemplate, getOpsxOnboardCommandTemplate } from './workflows/onboard.js';
export { getOpsxProposeSkillTemplate, getOpsxProposeCommandTemplate } from './workflows/propose.js';
export { getLearnSkillTemplate, getOpsxLearnCommandTemplate } from './workflows/learn.js';
export { getQuickSkillTemplate, getOpsxQuickCommandTemplate } from './workflows/quick.js';
export { getRetroSkillTemplate, getOpsxRetroCommandTemplate } from './workflows/retro.js';
export { getReviewSkillTemplate, getOpsxReviewCommandTemplate } from './workflows/review.js';
export { getPlanReviewSkillTemplate, getOpsxPlanReviewCommandTemplate } from './workflows/plan-review.js';
export { getCodeReviewSkillTemplate, getOpsxCodeReviewCommandTemplate } from './workflows/code-review.js';
export { getFeedbackSkillTemplate } from './workflows/feedback.js';
export { getRouterSkillTemplate, ROUTER_SKILL_NAME } from './workflows/router.js';
