import { type CheckOptions, check, type Finding, type RuleId } from "../src/check/engine.ts";

/** The register that each rule needs. The rest do not look at it. */
export const optionsFor = (rule: string): CheckOptions => {
  if (rule === "register-tu-in-usted") return { register: "usted" };
  if (rule === "register-usted-in-tu") return { register: "tu" };
  // The facts of docs/rules.md: room on "jueves" at 10:00 and at 16:30.
  if (rule.startsWith("ungrounded-")) return { facts: { openings: ["2027-03-11T10:00", "2027-03-11T16:30"] } };
  return {};
};

export const findingsOf = (rule: RuleId, text: string, options: CheckOptions = optionsFor(rule)): Finding[] =>
  check(text, options).filter((finding) => finding.rule === rule);

/** What the rule points at, read from the original text with the span. */
export const foundBy = (rule: RuleId, text: string, options?: CheckOptions): string[] =>
  findingsOf(rule, text, options).map(({ span }) => text.slice(span.start, span.end));

/** Milliseconds of processor, and not of clock, so that other programs on a busy computer do not count. */
export function cpuTime(work: () => void): number {
  const start = process.cpuUsage();
  work();
  const { user, system } = process.cpuUsage(start);
  return (user + system) / 1000;
}
