import { type CheckOptions, type Currency, check, type Finding, type Register } from "./check/engine.ts";
import type { Facts } from "./check/grounding.ts";
import type { Message, Provider } from "./providers/types.ts";
import { type Reply, reply } from "./reply/pipeline.ts";
import { clockIn } from "./understand/calendar.ts";
import { DEFAULT_TIMEZONE, type UnderstandOptions, type Understood, understand } from "./understand/understand.ts";

export type { CheckOptions, Currency, Finding, Register, RuleId, Severity, Span } from "./check/engine.ts";
export type { Facts } from "./check/grounding.ts";
export type { Generated, GenerateRequest, Message, Provider, Tokens } from "./providers/types.ts";
export type { Attempt, Reply } from "./reply/pipeline.ts";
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
  /**
   * How the reply should address the person. With "auto", the default, `check` only asks it not to mix
   * both, and `reply` follows the last message of the person, or uses usted if it cannot tell.
   */
  register?: Register;
  /** Where the person is, as in "America/Tijuana". The default is "America/Mexico_City". */
  timezone?: string;
  /** How the reply should sound, in Spanish, as in "cordial". It completes "El tono es ...". */
  tone?: string;
  /** What the prices are in: "MXN", the default, or "USD". `understand` does not look at it. */
  currency?: Currency;
  /** The model that writes the replies. Only `reply` needs it. */
  provider?: Provider;
  /** How many times `reply` can call the model for one reply. The default is 2. */
  maxAttempts?: number;
};

export type Layer = {
  check: (text: string, context?: Pick<CheckOptions, "facts" | "input">) => Finding[];
  understand: (text: string, context: Pick<UnderstandOptions, "now">) => Understood;
  /** Rejects only when it is called wrong. If the model fails, it gives the safe text and `ok: false`. */
  reply: (
    messages: readonly Message[],
    context?: {
      facts?: Facts;
      /** Without it, the model is not told what day it is. */
      now?: Date;
    },
  ) => Promise<Reply>;
};

const REGISTERS: readonly Register[] = ["usted", "tu", "auto"];
const CURRENCIES: readonly Currency[] = ["MXN", "USD"];

export function createLayer({
  register = "auto",
  timezone = DEFAULT_TIMEZONE,
  tone,
  currency = "MXN",
  provider,
  maxAttempts = 2,
}: LayerOptions = {}): Layer {
  // Without this, a typo in plain JavaScript would turn off the register rules in silence.
  if (!REGISTERS.includes(register)) throw new TypeError(`register must be one of: ${REGISTERS.join(", ")}`);
  if (!CURRENCIES.includes(currency)) throw new TypeError(`currency must be one of: ${CURRENCIES.join(", ")}`);
  if (tone?.trim() === "") throw new TypeError("tone cannot be empty");
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1) throw new TypeError("maxAttempts must be 1 or more");
  // Fails now, and not in the first message, if the time zone does not exist.
  clockIn(timezone);
  return {
    check: (text, context) => check(text, { ...context, register, currency }),
    understand: (text, { now }) => understand(text, { now, timezone }),
    reply: async (messages, { facts, now } = {}) => {
      if (!provider) throw new TypeError("reply needs a provider: createLayer({ provider })");
      return reply(messages, { provider, maxAttempts, register, tone, timezone, currency, now, facts });
    },
  };
}
