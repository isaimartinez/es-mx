import type { Currency } from "../check/engine.ts";
import type { Facts } from "../check/grounding.ts";
import { instructions as say } from "../data/replies.ts";
import { type LocalNow, partsOf, weekdayOf } from "../understand/calendar.ts";

export type InstructionOptions = {
  register: "usted" | "tu";
  tone?: string | undefined;
  timezone: string;
  currency: Currency;
  /** In the time zone of the layer. */
  now?: LocalNow | undefined;
  facts?: Facts;
};

/** What the model is told before the conversation. The facts go last, because they change with each call. */
export function buildInstructions({ register, tone, timezone, currency, now, facts }: InstructionOptions): string {
  const rules = [
    say.language,
    say.register[register],
    ...(tone === undefined ? [] : [say.tone(tone)]),
    say.words,
    say.dates,
    say.timezone(timezone),
    ...(now === undefined ? [] : [say.now({ weekday: weekdayOf(now.today), ...partsOf(now.today) }, now.minute)]),
    say.currency[currency],
    say.askedFormat,
    say.grounding,
    say.onlyTheReply,
  ];
  const list = rules.map((rule) => `- ${rule}`).join("\n");
  return facts === undefined || facts === null ? list : `${list}\n\n${say.facts(JSON.stringify(facts))}`;
}
