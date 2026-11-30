/**
 * Writing style shared by every workflow: a practical subset of ASD-STE100
 * Simplified Technical English. It keeps the rules that make agent output
 * easy to scan (short sentences, one idea each, active voice, no hedging)
 * and drops the strict STE dictionary, so technical terms stay usable.
 *
 * Prepended to every skill and command by skill-generation.ts, so it covers
 * chat replies and the artifacts each workflow writes.
 */
export const WRITING_STYLE_GUIDANCE = `**Writing style:** Use ASD-STE100 Simplified Technical English (STE) when you talk to the user and when you write artifacts. Follow these rules most of the time; break one only when precision needs it:
- One idea per sentence. Aim for 20 words or fewer in instructions and 25 or fewer in descriptions.
- Use the active voice. Use the imperative for steps and instructions.
- Use one term for one thing. Do not switch between synonyms.
- State facts. Do not hedge or add filler. If something is unknown, say so and say why.
- Prefer short lists to long paragraphs. Keep paragraphs to 6 sentences or fewer.
- Technical terms, code names, paths, and commands are allowed. Write them exactly.
- Required artifact formats win over these rules: keep template headings, SHALL/MUST requirements, WHEN/THEN scenarios, and checkbox formats as the schema defines them.`;

export function withWritingStyle(instructions: string): string {
  return `${WRITING_STYLE_GUIDANCE}\n\n${instructions}`;
}
