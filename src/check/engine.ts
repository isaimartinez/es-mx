import { messages } from "../data/messages.ts";
import { englishRules } from "./english.ts";
import { formatRules } from "./formats.ts";
import { type Facts, type Known, readKnown, ungroundedRules } from "./grounding.ts";
import { impossibleRules } from "./impossible.ts";
import { registerRules } from "./register.ts";
import { rioplatenseRules } from "./rioplatense.ts";
import { spainRules } from "./spain.ts";
import { compose, hideForeignText } from "./text.ts";
import { weekdayRules } from "./weekdays.ts";

export type Register = "usted" | "tu" | "auto";
/** What the prices are in. With "USD", an amount in dollars is not a mistake. */
export type Currency = "MXN" | "USD";
export type Severity = "error" | "warning";
export type RuleId = keyof typeof messages;

/** Positions in the original text, so that `text.slice(start, end)` is what was found. */
export type Span = { start: number; end: number };

export type Finding = {
  rule: RuleId;
  severity: Severity;
  span: Span;
  /** In Spanish, for whoever reads the report. */
  message: string;
};

export type CheckOptions = {
  register?: Register;
  currency?: Currency;
  /** What the app knows. Dates and times are read as local time. */
  facts?: Facts;
  /** What the person wrote. */
  input?: string;
};

/** What a rule sees: the reply without quoted text, in the same positions. */
export type Context = {
  text: string;
  register: Register;
  currency: Currency;
  /** Only when there were facts or input to compare with. */
  known?: Known;
};

export type Match = Span & {
  /** What to say instead, for the message. */
  hint?: string;
  /** The exact text to write in its place, only when there is no doubt. */
  fix?: string;
  /** Only when it is not the severity of the rule. */
  severity?: Severity;
};

export type Rule = {
  id: RuleId;
  severity: Severity;
  find: (context: Context) => Match[];
};

export const rules: readonly Rule[] = [
  ...registerRules,
  ...spainRules,
  ...rioplatenseRules,
  ...englishRules,
  ...formatRules,
  ...impossibleRules,
  ...weekdayRules,
  ...ungroundedRules,
];

/** Text in, findings out, in the order of the text. Pure. */
export function check(
  original: string,
  { register = "auto", currency = "MXN", facts, input }: CheckOptions = {},
): Finding[] {
  const { text, positionOf } = compose(original);
  const context: Context = { text: hideForeignText(text), register, currency };
  if (facts !== undefined || input !== undefined) context.known = readKnown(facts, input);

  return rules
    .flatMap((rule) =>
      rule.find(context).map(({ start, end, hint, fix, severity }) => ({
        rule: rule.id,
        severity: severity ?? rule.severity,
        span: { start: positionOf(start), end: positionOf(end) },
        message: messages[rule.id](text.slice(start, end), hint, fix),
      })),
    )
    .sort((a, b) => a.span.start - b.span.start || a.span.end - b.span.end);
}
