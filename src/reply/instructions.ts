import type { Currency } from "../check/engine.ts";
import type { Facts } from "../check/grounding.ts";
import { instructions as say } from "../data/replies.ts";

export type InstructionOptions = {
  register: "usted" | "tu";
  tone?: string | undefined;
  timezone: string;
  currency: Currency;
  facts?: Facts;
};

/** What the model is told before the conversation. The facts go last, because they change with each call. */
export function buildInstructions({ register, tone, timezone, currency, facts }: InstructionOptions): string {
  const rules = [
    say.language,
    say.register[register],
    ...(tone === undefined ? [] : [say.tone(tone)]),
    say.words,
    say.dates,
    say.timezone(timezone),
    say.currency[currency],
    say.grounding,
    say.onlyTheReply,
  ];
  const list = rules.map((rule) => `- ${rule}`).join("\n");
  return facts === undefined || facts === null ? list : `${list}\n\n${say.facts(JSON.stringify(facts))}`;
}
