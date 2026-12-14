/**
 * The agreement file links explore to the planning workflows. Explore writes
 * it when the person agrees; propose, ff, continue and new read it. It is not
 * a schema artifact, so the artifact graph and `openspec status` stay as they are.
 */
export const AGREEMENT_CAPTURE = `### Capture the agreement

When the person says the picture is clear, offer to capture it. Name the change and the file \`openspec/changes/<name>/agreement.md\`. Ask a direct yes/no question. Wait for the answer.

If the answer is yes:
1. Run \`openspec new change "<name>"\` (with \`--store <id>\` when applicable). Do not create the directory by hand.
2. Write \`openspec/changes/<name>/agreement.md\` with these sections, in this order:
   - \`## Goal\`
   - \`## Acceptance criteria\`: a numbered list. Each criterion is one observable result.
   - \`## Decisions\`: each decision with the person's own words.
   - \`## Non-goals\`
   - \`## Constraints\`
   - \`## Allowed areas\`: the repos and folders that may change.
   - \`## Open questions\`: each marked \`team decides\` or \`ask human\`.
3. Show the file to the person. Ask them to confirm it. Wait for the answer.
4. After the person confirms, write \`Confirmed: yes\` as the first line of the file. If they ask for changes, edit the file and ask again.

Write nothing else and no code. This works on the host and in a sandbox.`;

export const AGREEMENT_SOURCE = `**Agreement**: Look for \`agreement.md\` in the change directory. If it exists, it is the source of truth for the plan. Read it before you write any artifact. The proposal must cover every acceptance criterion. Nothing in any artifact may be in the non-goals or outside the allowed areas. If the file has no \`Confirmed: yes\` line, tell the person and ask them to confirm it first. If the file does not exist, continue as usual.`;
