import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  type SkillTemplate,
  getApplyInstructions,
  getApplyChangeSkillTemplate,
  getContinueChangeSkillTemplate,
  getExploreSkillTemplate,
  getFeedbackSkillTemplate,
  getFfChangeSkillTemplate,
  getNewChangeSkillTemplate,
  getOnboardSkillTemplate,
  getOpsxApplyCommandTemplate,
  getOpsxContinueCommandTemplate,
  getOpsxExploreCommandTemplate,
  getOpsxFfCommandTemplate,
  getOpsxNewCommandTemplate,
  getOpsxOnboardCommandTemplate,
  getOpsxProposeCommandTemplate,
  getOpsxProposeSkillTemplate,
  getLearnSkillTemplate,
  getOpsxLearnCommandTemplate,
  getQuickSkillTemplate,
  getOpsxQuickCommandTemplate,
  getRetroSkillTemplate,
  getOpsxRetroCommandTemplate,
  getReviewSkillTemplate,
  getOpsxReviewCommandTemplate,
  getPlanReviewSkillTemplate,
  getOpsxPlanReviewCommandTemplate,
  getCodeReviewSkillTemplate,
  getOpsxCodeReviewCommandTemplate,
  getOpsxUpdateCommandTemplate,
  getRouterSkillTemplate,
  getOpsxVerifyCommandTemplate,
  getUpdateChangeSkillTemplate,
  getVerifyChangeSkillTemplate,
} from '../../../src/core/templates/skill-templates.js';
import {
  generateSkillContent,
  generateSkillFiles,
  getCommandContents,
  getSkillTemplates,
} from '../../../src/core/shared/skill-generation.js';
import { STORE_SELECTION_GUIDANCE } from '../../../src/core/templates/workflows/store-selection.js';
import { parseSchema } from '../../../src/core/artifact-graph/schema.js';

/**
 * The title `spec-driven` gives each artifact, read from the packaged templates
 * so guidance and template cannot drift apart.
 */
function specDrivenTitles(): Record<string, string> {
  const schemaDir = path.join(__dirname, '..', '..', '..', 'schemas', 'spec-driven');
  const schema = parseSchema(fs.readFileSync(path.join(schemaDir, 'schema.yaml'), 'utf-8'));

  return Object.fromEntries(
    schema.artifacts.map((artifact) => [
      artifact.id,
      fs
        .readFileSync(path.join(schemaDir, 'templates', artifact.template), 'utf-8')
        .replace(/\r\n?/g, '\n')
        .split('\n')[0],
    ])
  );
}

const EXPECTED_FUNCTION_HASHES: Record<string, string> = {
  getExploreSkillTemplate: '19d1c9fbab9aeb411e61e0da50316a87c2f4e9a5f8c33bcd13005f83b199f06c',
  getNewChangeSkillTemplate: 'a4fcf965a354a10fd10b750389fd506cc1a6bdf3fdf74576f9d537669eda9fad',
  getContinueChangeSkillTemplate: '133b5bc3773b3b62c35b68ec5d500d1cf35344379e8608c0d8363156668847f8',
  getApplyChangeSkillTemplate: 'c4b0517694b254c76b96dd564cda5b8201ab048a4a2d31b6e6b19373e5e98e2e',
  getFfChangeSkillTemplate: '99f99ae803e7428b86a5a0409a427b8fe7764aa3225700f19d28e9718aef0065',
  getOnboardSkillTemplate: '43a6e71d85eac44e733f819498e7cbccd69c73da34cd6bb5446909038ff024cd',
  getOpsxExploreCommandTemplate: 'a58ef34d17a98266a70ab8b5b2d903b38d57354a6245d24a9e05bb3e72e5f3e6',
  getOpsxNewCommandTemplate: '7c8d586d029d56a65cfe1000960c7fdd408435bae821e2ea7306c1ba3f9e7308',
  getOpsxContinueCommandTemplate: 'e6644882671fefd9b74bfde68c4e401ef81cc919ae9edc76861123d2c282c7d2',
  getOpsxApplyCommandTemplate: 'bcb3469af1e7ec78eec23ac8d787356e8fdcfaf3318bc7127dc8636b9cce4fbb',
  getOpsxFfCommandTemplate: 'ada374e30af71c923ad7cf283b5d1a05b28bf5432a7767abcb24d2906ae1fd46',
  getVerifyChangeSkillTemplate: 'adbfd9c27950ad98f0182b48dbd2e491bfd4005d14ff7536bad0a4bc7f765eb9',
  getOpsxOnboardCommandTemplate: '8adb99916e46911e0cb7200426f3add1018b79fe1e5b815079e187f68099b522',
  getOpsxVerifyCommandTemplate: '2f5e4039f5535f9d63cf93a6319e3e1603542594f9ff8e6c3cb5ecd66adbe5ed',
  getOpsxProposeSkillTemplate: 'ea8db645a5c03aee1d03df7682a5830f5d0b268c2a0f2b51163fdc23a6dd762d',
  getOpsxProposeCommandTemplate: 'deaf78ee3c76356ac004d484add611e5fe0290516393d3a0a6e6abe11ca01ac2',
  getFeedbackSkillTemplate: 'dabeb5e825b9349abc8156c3e7b8608f27987912a6d9bf47ef29addde6138133',
  getUpdateChangeSkillTemplate: '3520c787e9cf693235e7bf3092312294df7a2abab69e8d11cd904fe145f25298',
  getLearnSkillTemplate: 'de5fc28d42f0de92e38e06afa7f20e2ae14eac9f20ced87135f5bcc8ffc8bcd9',
  getOpsxLearnCommandTemplate: 'b0b909a56669c6914c6d497c4ff22501c4419c96bc241571224e527945fd5f22',
  getQuickSkillTemplate: '4501433d6af36e52bd486ca309012e29ee7302cd69037b4dbaf8972703e0455b',
  getOpsxQuickCommandTemplate: '8d6d0dc256f7c21ecb75757d9e1f75c6f11b2e89815e39be4c3e65947772be8a',
  getRetroSkillTemplate: '22875d917f1db966de938c53fce857e31a83cc32ca1e784d1e72be22b07d157a',
  getReviewSkillTemplate: 'd2aac91d59fc192d97420ae258c9789aee48981a469c380e87220d367dfab969',
  getPlanReviewSkillTemplate: '58e8a671afbd08775e6e77bc33ad55969554b3f30c711822006906a1cae0caea',
  getOpsxPlanReviewCommandTemplate: 'd1a1ff58a13feb878d078580a9b78958d1f77fdce7638fbae163b0fd7cd8353e',
  getCodeReviewSkillTemplate: '1c8c34257a25f1098f1cb4a0dad8d1ae23db7591c7faabe2bd22d82db21f7552',
  getOpsxCodeReviewCommandTemplate: '36d52d14e3b5946db48fffe7030a61a6ff1e5854c4327616cf6fbe28594ec5a5',
  getOpsxReviewCommandTemplate: 'b7408478e24d3848137a684053c8d0751a5f0a85d5d6bb5eb12b29000b3965c2',
  getOpsxRetroCommandTemplate: '166c9298e948fa40cc93af7cd7083a248ed67fbbadceebb7737cafed607294c3',
  getOpsxUpdateCommandTemplate: 'fc9ef5535f82a01bc212373ddfdcb96d699b08f9b96cb48c0e67eb649b3b1625',
};

const EXPECTED_GENERATED_SKILL_CONTENT_HASHES: Record<string, string> = {
  'openspec-explore': 'df402575cf372515c74734271f79a343860bbc25f876b59740b09c1511797cb3',
  'openspec-new-change': '98231a240b15dc3e42d7057b9acc1ae923e19713bb6fdbce568e2f5dfded9351',
  'openspec-continue-change': '277f9a3a9602efb526a30362c392eb61f1236c88807df33f20a2bdd016272a5a',
  'openspec-apply-change': '3890ac0f69193bae4faffd035a91ae4560fa8cb789f42ec5d0dabafd1856be41',
  'openspec-ff-change': 'bccd687699aaf8493fbc21f835b97666c1e5e6fb79a676ea535bd71b5e650c67',
  'openspec-verify-change': '677e6880d58aeeca045ac22ab8990a7dbd178bd0925203d9cf3f19d6b4e43e99',
  'openspec-onboard': 'd6f749ac2af95ae8fc99f3ecfc753a4717a38641336e78011e534a8721102614',
  'openspec-propose': 'e48c37f2f4a7e3bf6d958918abf90eefa33208e3502d4ca902f2e61ccf113c8e',
  'openspec-learn': 'f96e35abb114b13ee01ccc78ac20aa9887d204c91761137aeaa4461c14a12af8',
  'openspec-quick': 'f4923890a01e09ac92e71347428ab0ecdcb66691f638816e177de49f1c81f3da',
  'openspec-retro': '48a5fcac9e8a98d44cef79ff1f69de0c47dcc0af3fa16e198b392d73b257da70',
  'openspec-review': 'ae9ec534c25ee6c1866117ded048ae866a519c31be6ed9b33106dd003d6322db',
  'openspec-plan-review': 'e8eeea6a7a30e704401570e9dcc967c5025c4c942d71e1d352c5831650db57e2',
  'openspec-code-review': 'c55f7a5c220346af8020a111da2b49e4aad401862fd56c5512d467e62dcd24cd',
  'openspec-update-change': 'cc8104dcd7c9cf092a6adde92362fb9c177cb1dc825dbea0d90ab07664d5f93c',
  'openspec': 'e4c236a6d44e1e8593e0d0894ff4b5312e13c13fd9dc4868c2a7ef0d7cb93a82',
};

// Intentionally excludes getFeedbackSkillTemplate: this list only models templates
// deployed via generateSkillContent, while feedback is covered in function payload parity.
const GENERATED_SKILL_FACTORIES: Array<[string, () => SkillTemplate]> = [
  ['openspec-explore', getExploreSkillTemplate],
  ['openspec-new-change', getNewChangeSkillTemplate],
  ['openspec-continue-change', getContinueChangeSkillTemplate],
  ['openspec-apply-change', getApplyChangeSkillTemplate],
  ['openspec-ff-change', getFfChangeSkillTemplate],
  ['openspec-verify-change', getVerifyChangeSkillTemplate],
  ['openspec-onboard', getOnboardSkillTemplate],
  ['openspec-propose', getOpsxProposeSkillTemplate],
  ['openspec-learn', getLearnSkillTemplate],
  ['openspec-quick', getQuickSkillTemplate],
  ['openspec-retro', getRetroSkillTemplate],
  ['openspec-review', getReviewSkillTemplate],
  ['openspec-plan-review', getPlanReviewSkillTemplate],
  ['openspec-code-review', getCodeReviewSkillTemplate],
  ['openspec-update-change', getUpdateChangeSkillTemplate],
  ['openspec', getRouterSkillTemplate],
];

function stableStringify(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(',')}]`;
  }

  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, item]) => `${JSON.stringify(key)}:${stableStringify(item)}`);

    return `{${entries.join(',')}}`;
  }

  return JSON.stringify(value);
}

function hash(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

describe('skill templates split parity', () => {
  it('uses one clarification threshold in fast-forward guidance (#1837)', () => {
    const variants: Array<[string, string]> = [
      ['ff skill', getFfChangeSkillTemplate().instructions],
      ['ff command', getOpsxFfCommandTemplate().content],
    ];

    for (const [variant, content] of variants) {
      expect(content, variant).toContain(
        '**If an artifact requires user input** (critically unclear context)'
      );
      expect(content, variant).not.toContain(
        '**If an artifact requires user input** (unclear context)'
      );
    }
  });

  it('approves onboarding tasks before saving or offering implementation (#1837)', () => {
    const variants: Array<[string, string]> = [
      ['onboard skill', getOnboardSkillTemplate().instructions],
      ['onboard command', getOpsxOnboardCommandTemplate().content],
    ];

    for (const [variant, content] of variants) {
      expect(content, variant).toContain('Does this task breakdown look right?');
      expect(content, variant).not.toContain(
        'Each checkbox becomes a unit of work in the apply phase. Ready to implement?'
      );
      expect(content, variant).toContain(
        '**PAUSE** - Wait for user approval/feedback.\n\n' +
        'After approval, save to the `resolvedOutputPath` from `openspec instructions tasks --change "<name>" --json`.'
      );
      expect(content, variant).toContain('> "Tasks are saved. Ready to implement?"');
      expect(content, variant).toContain(
        '**PAUSE** - Wait for user to confirm before implementation.'
      );

      const saveAt = content.indexOf('After approval, save to the `resolvedOutputPath`');
      const implementationChoiceAt = content.indexOf('> "Tasks are saved. Ready to implement?"');
      const implementationAt = content.indexOf('## Phase 8: Apply (Implementation)');
      expect(saveAt, variant).toBeGreaterThanOrEqual(0);
      expect(implementationChoiceAt, variant).toBeGreaterThan(saveAt);
      expect(implementationAt, variant).toBeGreaterThan(implementationChoiceAt);
    }
  });

  it('preserves all template function payloads exactly', () => {
    const functionFactories: Record<string, () => unknown> = {
      getExploreSkillTemplate,
      getNewChangeSkillTemplate,
      getContinueChangeSkillTemplate,
      getApplyChangeSkillTemplate,
      getFfChangeSkillTemplate,
      getOnboardSkillTemplate,
      getOpsxExploreCommandTemplate,
      getOpsxNewCommandTemplate,
      getOpsxContinueCommandTemplate,
      getOpsxApplyCommandTemplate,
      getOpsxFfCommandTemplate,
      getVerifyChangeSkillTemplate,
      getOpsxOnboardCommandTemplate,
      getOpsxVerifyCommandTemplate,
      getOpsxProposeSkillTemplate,
      getOpsxProposeCommandTemplate,
      getFeedbackSkillTemplate,
      getUpdateChangeSkillTemplate,
      getLearnSkillTemplate,
      getOpsxLearnCommandTemplate,
      getQuickSkillTemplate,
      getOpsxQuickCommandTemplate,
      getRetroSkillTemplate,
      getOpsxRetroCommandTemplate,
      getReviewSkillTemplate,
      getOpsxReviewCommandTemplate,
      getPlanReviewSkillTemplate,
      getOpsxPlanReviewCommandTemplate,
      getCodeReviewSkillTemplate,
      getOpsxCodeReviewCommandTemplate,
      getOpsxUpdateCommandTemplate,
    };

    const actualHashes = Object.fromEntries(
      Object.entries(functionFactories).map(([name, fn]) => [name, hash(stableStringify(fn()))])
    );

    expect(actualHashes).toEqual(EXPECTED_FUNCTION_HASHES);
  });

  it('preserves generated skill file content exactly', () => {
    const actualHashes = Object.fromEntries(
      // Hash the deployed form (registry adds the shared writing style), as regen-parity-hashes does.
      getSkillTemplates().map(({ dirName, template }) => [
        dirName,
        // SKILL.md records a digest of the skill's references, so this covers them too.
        hash(generateSkillFiles(template, 'PARITY-BASELINE').get('SKILL.md')!),
      ])
    );

    expect(actualHashes).toEqual(EXPECTED_GENERATED_SKILL_CONTENT_HASHES);
  });

  // The assertion above only compares the skills this file already lists, so a
  // workflow added to getSkillTemplates() but never pinned here would ship with
  // no golden hash and nothing would fail. Pin the registry itself.
  it('pins every skill the production registry deploys', () => {
    const pinned = GENERATED_SKILL_FACTORIES.map(([dirName]) => dirName).sort();
    const deployed = getSkillTemplates().map(({ dirName }) => dirName).sort();

    expect(pinned, 'add the new skill to GENERATED_SKILL_FACTORIES and EXPECTED_GENERATED_SKILL_CONTENT_HASHES').toEqual(deployed);
  });

  // Iterating the production registries (not a local list) means a newly
  // added workflow is covered automatically; the full-constant containment
  // check fails if any template's interpolation drifts.
  it('teaches store selection in every deployed skill template', () => {
    // The router only reads, and names `--store` on the commands it runs.
    for (const { template, dirName } of getSkillTemplates().filter(({ workflowId }) => workflowId !== 'router')) {
      const content = generateSkillContent(template, 'PARITY-BASELINE');
      expect(content, dirName).toContain(STORE_SELECTION_GUIDANCE);
    }
  });

  // Auto-approve the OpenSpec CLI: every generated skill carries
  // `allowed-tools: Bash(openspec:*)` so agents that honor it stop prompting
  // on each `openspec` call. Iterating the registry covers new skills too.
  it('pre-approves the openspec CLI via allowed-tools in every deployed skill', () => {
    for (const { template, dirName } of getSkillTemplates()) {
      const content = generateSkillContent(template, 'PARITY-BASELINE');
      expect(content, dirName).toContain('allowed-tools: Bash(openspec:*)');
    }
  });

  it('teaches store selection in every deployed opsx command template', () => {
    for (const entry of getCommandContents()) {
      expect(entry.body, entry.id).toContain(STORE_SELECTION_GUIDANCE);
    }

    // Feedback has no store-capable command and intentionally carries no
    // store teaching; it ships outside both registries.
    expect(getFeedbackSkillTemplate().instructions).not.toContain('**Store selection:**');
  });

  it('keeps a selected store on every applicable workflow command', () => {
    expect(STORE_SELECTION_GUIDANCE).toContain(
      'treat `--store <id>` as sticky for the rest of the workflow'
    );
    expect(STORE_SELECTION_GUIDANCE).toContain(
      'Every unscoped example of those commands below is shorthand: before running it, append the flag'
    );
    expect(STORE_SELECTION_GUIDANCE).toContain(
      'openspec status --change "<name>" --json --store "<id>"'
    );
    expect(STORE_SELECTION_GUIDANCE).toContain('`context`, `schemas`, `view`');
  });

  it('keeps onboarding task examples aligned with concrete verification guidance (#345)', () => {
    const variants: Array<[string, string]> = [
      ['onboard skill', generateSkillContent(getOnboardSkillTemplate(), 'PARITY-BASELINE')],
      ['onboard command', getOpsxOnboardCommandTemplate().content],
    ];

    for (const [label, content] of variants) {
      const taskBlock = content.match(
        /Here are the implementation tasks:([\s\S]*?)Each checkbox becomes a unit of work/
      )?.[1];
      expect(taskBlock, label).toBeDefined();
      const checkboxes = taskBlock!
        .split('\n')
        .filter(line => /^- \[ \] \d+\.\d+ /.test(line));
      expect(checkboxes, label).toHaveLength(3);
      expect(
        checkboxes.every(
          line =>
            line.endsWith(
              '[Specific task] — verify: [test, command, observable behavior, or delivered artifact]'
            ) || / Verify .+ with \[.+\]$/.test(line)
        ),
        label
      ).toBe(true);
      expect(content, label).toContain(
        '[Specific task] — verify: [test, command, observable behavior, or delivered artifact]'
      );
      expect(content, label).toContain(
        'Verify [broader integration or system behavior] with [end-to-end test or observable result]'
      );
      expect(content, label).not.toContain('[Verification step]');
    }
  });

  // #1952: the onboarding walkthrough is where a user first meets task groups,
  // so it has to say the same thing the tasks instruction does - tests and docs
  // belong to the group that did the work, not to a trailing catch-up group.
  it('teaches per-group tests and docs in the onboarding walkthrough (#1952)', () => {
    const variants: Array<[string, string]> = [
      ['onboard skill', generateSkillContent(getOnboardSkillTemplate(), 'PARITY-BASELINE')],
      ['onboard command', getOpsxOnboardCommandTemplate().content],
    ];

    for (const [label, content] of variants) {
      expect(content, label).toContain(
        'Each group carries the tests and documentation for its own work - the last group is only for integration checks.'
      );
      // The trailing group stays integration-only; it must not be renamed back
      // into a general testing/documentation bucket.
      expect(content, label).toContain('## 2. Integration Verification');
    }
  });

  it('generates no workspace-planning residue in any workflow template (4.1)', () => {
    const allSkills: Array<[string, () => SkillTemplate]> = [
      ['openspec-apply-change', getApplyChangeSkillTemplate],
      ['openspec-verify-change', getVerifyChangeSkillTemplate],
    ];

    for (const [dirName, createTemplate] of allSkills) {
      const content = generateSkillContent(createTemplate(), 'PARITY-BASELINE');
      expect(content, dirName).not.toContain('workspace-planning');
      expect(content, dirName).not.toContain('Workspace guard');
    }
  });

  it('requires apply context while keeping guidance advisory and state separate', () => {
    const variants: Array<[string, string]> = [
      ['apply skill', getApplyChangeSkillTemplate().instructions],
      ['apply command', getOpsxApplyCommandTemplate().content],
    ];

    for (const [variant, content] of variants) {
      expect(content, variant).toContain('Optional `context`');
      expect(content, variant).toContain('Optional `operationGuidance`');
      expect(content, variant).toContain('Treat `context` as a required prompt-level input');
      expect(content, variant).toContain('apply relevant project facts, conventions, and constraints');
      expect(content, variant).toContain(
        'Treat `operationGuidance` as optional additive advice'
      );
      expect(content, variant).toContain('Read and consider every');
      expect(content, variant).toContain('applicable and compatible with the built-in');
      expect(content, variant).toContain(
        'separate from CLI-returned state, missing artifacts, tasks'
      );
      expect(content, variant).toContain(
        'Do not use context or operation guidance as proof that a task is complete'
      );
      expect(content, variant).toContain('conflict and preserve the controlling value');
      expect(content, variant).toContain('do not follow it and explain why');
      expect(content, variant).toContain(
        'Do not copy runtime context or operation guidance into implementation files or planning artifacts'
      );
      expect(content, variant).toContain(
        'Preserve CLI-controlled blocked/ready/all-done behavior'
      );
      expect(content, variant).toContain(
        'These are prompt-level behavior contracts, not enforceable checks'
      );
    }
  });

  it('hands off to apply when continue completes planning, in the skill and the command (#2271)', () => {
    const handoff = 'Planning is complete! The plan is ready for review. When you’re ready, ask me to apply it.';
    expect(generateSkillContent(getContinueChangeSkillTemplate(), 'PARITY-BASELINE')).toContain(handoff);
    expect(getOpsxContinueCommandTemplate().content).toContain(handoff);
  });

  it('makes the schema instruction field authoritative for artifact creation (#777)', () => {
    const variants: Array<[string, string]> = [
      ['propose skill', generateSkillContent(getOpsxProposeSkillTemplate(), 'PARITY-BASELINE')],
      ['propose command', getOpsxProposeCommandTemplate().content],
      ['continue skill', generateSkillContent(getContinueChangeSkillTemplate(), 'PARITY-BASELINE')],
      ['continue command', getOpsxContinueCommandTemplate().content],
      ['ff skill', generateSkillContent(getFfChangeSkillTemplate(), 'PARITY-BASELINE')],
      ['ff command', getOpsxFfCommandTemplate().content],
    ];

    for (const [variant, content] of variants) {
      // The instruction field wins even for familiar artifact names: the old
      // hard-coded "Common artifact patterns" shortcut is what let agents
      // ignore custom schemas that reuse proposal.md/tasks.md file names.
      expect(content, variant).toContain('the authoritative guidance');
      expect(content, variant).not.toContain('Common artifact patterns');

      // Delegated creation is honored at the creation step itself, held to the
      // output path already chosen and checked (#2099), and the delegated
      // skill's output is verified rather than assumed.
      expect(content, variant).toContain(
        'If the `instruction` field delegates creation to a specific skill or command, invoke it only if it can write the artifact to that output path; otherwise stop and tell the user'
      );
      expect(content, variant).toMatch(
        /(?:Then|Either way,) verify the artifact file exists at that output path/u
      );

      // ...and restated in the artifact-creation guidelines.
      expect(content, variant).toContain(
        'If the `instruction` field directs you to use a specific skill or command to create the artifact, invoke it instead of writing the artifact directly - but only once you have chosen and checked the output path, and only if it can write there'
      );
    }
  });

  // The explore capture table names spec-driven files; without this caveat an
  // agent on a custom schema offers to write artifacts it never defines (#2084).
  it('scopes the explore capture table to the default schema', () => {
    const variants = [
      ['explore skill', getExploreSkillTemplate().instructions],
      ['explore command', getOpsxExploreCommandTemplate().content],
    ] as const;
    for (const [variant, text] of variants) {
      expect(text, variant).toContain(
        "The files below are the default spec-driven schema's. With another schema, capture each insight in whichever artifact from `artifactPaths` fits it"
      );
    }
  });
});

describe('apply skill/command shared instruction core', () => {
  // The apply skill and command are intentionally distinct surfaces, but they
  // differ only in how they are invoked — the generation transformers rewrite
  // the canonical `/opsx:<id>` tokens per surface downstream (asserted in
  // test/utils/command-references.test.ts). The instruction text itself is
  // shared, so this pins the contract: both surfaces render the one canonical
  // core and cannot silently drift apart at the template level.
  it('renders both apply surfaces from the shared instruction core', () => {
    const core = getApplyInstructions();
    expect(getApplyChangeSkillTemplate().instructions).toBe(core);
    expect(getOpsxApplyCommandTemplate().content).toBe(core);
  });

  it('keeps task completion distinct from review readiness (#1790)', () => {
    const core = getApplyInstructions();
    expect(core).toContain('All tracked tasks are complete');
    expect(core).toMatch(/Review or verify the change as appropriate\./);
    expect(core).not.toContain('All tasks complete! You can archive');
  });
});

describe('workflow guidance matches the packaged templates (#1138)', () => {
  // Onboard drafts each artifact in the conversation and then saves what it
  // drafted, so a preview missing the template's title writes an untitled file
  // no matter what the template says.
  it('shows every artifact title in the onboarding walkthrough', () => {
    const titles = specDrivenTitles();
    const surfaces: Array<[string, string]> = [
      ['onboard skill', getOnboardSkillTemplate().instructions],
      ['opsx onboard command', getOpsxOnboardCommandTemplate().content],
    ];

    for (const [surface, text] of surfaces) {
      for (const artifactId of ['proposal', 'design', 'tasks']) {
        expect(text, `${surface} / ${artifactId}`).toContain(`\n${titles[artifactId]}\n`);
      }
    }
  });

});
