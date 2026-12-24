import { type CheckOptions, check, type Finding, type Register } from "./check/engine.ts";

export type { CheckOptions, Finding, Register, RuleId, Severity, Span } from "./check/engine.ts";
export type { Facts } from "./check/grounding.ts";

export type LayerOptions = {
  /** How the reply should address the person. "auto", the default, only asks it not to mix both. */
  register?: Register;
};

export type Layer = {
  check: (text: string, context?: Pick<CheckOptions, "facts" | "input">) => Finding[];
};

export const REGISTERS: readonly Register[] = ["usted", "tu", "auto"];

export function createLayer({ register = "auto" }: LayerOptions = {}): Layer {
  // Without this, a typo in plain JavaScript would turn off the register rules in silence.
  if (!REGISTERS.includes(register)) throw new TypeError(`register must be one of: ${REGISTERS.join(", ")}`);
  return { check: (text, context) => check(text, { ...context, register }) };
}
