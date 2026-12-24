import { type CheckOptions, check, type Finding, type Register } from "./check/engine.ts";
import { clockIn } from "./understand/calendar.ts";
import { DEFAULT_TIMEZONE, type UnderstandOptions, type Understood, understand } from "./understand/understand.ts";

export type { CheckOptions, Finding, Register, RuleId, Severity, Span } from "./check/engine.ts";
export type { Facts } from "./check/grounding.ts";
export { type RestDay, type RestDays, restDays } from "./understand/rest-days.ts";
export type {
  Confidence,
  IdMention,
  MoneyMention,
  TimeMention,
  UnderstandOptions,
  Understood,
} from "./understand/understand.ts";

export type LayerOptions = {
  /** How the reply should address the person. "auto", the default, only asks it not to mix both. */
  register?: Register;
  /** Where the person is, as in "America/Tijuana". The default is "America/Mexico_City". */
  timezone?: string;
};

export type Layer = {
  check: (text: string, context?: Pick<CheckOptions, "facts" | "input">) => Finding[];
  understand: (text: string, context: Pick<UnderstandOptions, "now">) => Understood;
};

const REGISTERS: readonly Register[] = ["usted", "tu", "auto"];

export function createLayer({ register = "auto", timezone = DEFAULT_TIMEZONE }: LayerOptions = {}): Layer {
  // Without this, a typo in plain JavaScript would turn off the register rules in silence.
  if (!REGISTERS.includes(register)) throw new TypeError(`register must be one of: ${REGISTERS.join(", ")}`);
  // Fails now, and not in the first message, if the time zone does not exist.
  clockIn(timezone);
  return {
    check: (text, context) => check(text, { ...context, register }),
    understand: (text, { now }) => understand(text, { now, timezone }),
  };
}
