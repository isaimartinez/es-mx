import { type Currency, check, type Finding, type Register } from "../check/engine.ts";
import type { Facts } from "../check/grounding.ts";
import { registerOf } from "../check/register.ts";
import { repair, safeText } from "../data/replies.ts";
import type { Generated, GenerateRequest, Message, Provider, Tokens } from "../providers/types.ts";
import { clockIn, localTime } from "../understand/calendar.ts";
import { buildInstructions } from "./instructions.ts";

export type Attempt = {
  text: string;
  /** Their spans are positions in the `text` of this attempt. */
  findings: Finding[];
  /** What failed besides the findings. "error" means that the provider threw. */
  problem?: "empty" | "cut" | "refused" | "error";
  /** What the provider threw. */
  error?: unknown;
  /** Only the call to the provider, with its own retries. */
  latencyMs: number;
  /** `null` when the provider does not say. */
  tokens: Tokens | null;
};

export type Reply = {
  /** The reply, or the safe text when `ok` is false. */
  text: string;
  /** False when no attempt passed. The app decides what to do then. */
  ok: boolean;
  /** Those of the last attempt. With `ok`, they are all warnings. */
  findings: Finding[];
  /** The first attempt failed and a later one passed. */
  repaired: boolean;
  attempts: Attempt[];
};

export type ReplyOptions = {
  provider: Provider;
  maxAttempts: number;
  register: Register;
  tone?: string | undefined;
  timezone: string;
  currency: Currency;
  now?: Date | undefined;
  facts?: Facts;
};

const isError = ({ severity }: Finding) => severity === "error";

function problemOf({ text, stop }: Generated): Attempt["problem"] {
  if (stop !== "complete") return stop;
  return text.trim() === "" ? "empty" : undefined;
}

/** The same conversation, plus what was wrong with the last attempt. */
function repairRequest({ system, messages }: GenerateRequest, { text, findings, problem }: Attempt): GenerateRequest {
  // An assistant turn cannot be empty, so there is nothing to answer to and the note goes with the instructions.
  if (text.trim() === "") return { system: `${system}\n\n${repair.empty}`, messages };
  const failures = findings
    .filter(isError)
    .map(({ span, message }) => repair.failure(text.slice(span.start, span.end), message));
  if (problem === "cut") failures.unshift(repair.cut);
  return {
    system,
    messages: [
      ...messages,
      { role: "assistant", content: text },
      { role: "user", content: repair.request([...new Set(failures)]) },
    ],
  };
}

/** Generates, checks, repairs what has errors, and falls back to a safe text. */
export async function reply(
  conversation: readonly Message[],
  { provider, maxAttempts, register: wanted, now, facts, ...options }: ReplyOptions,
): Promise<Reply> {
  const messages = conversation.flatMap(({ role, content }) => (role === "system" ? [] : [{ role, content }]));
  const last = messages.at(-1);
  if (last?.role !== "user") throw new TypeError("The last message has to be from the user");

  const register = wanted === "auto" ? (registerOf(last.content) ?? "usted") : wanted;
  const clock = now && clockIn(options.timezone)(now);
  const fromApp = conversation.filter(({ role }) => role === "system").map(({ content }) => content);
  const request: GenerateRequest = {
    system: [...fromApp, buildInstructions({ ...options, register, now: clock, facts })].join("\n\n"),
    messages,
  };
  // Today is known, so the reply can name it. The hour is not, or an opening invented for this hour would pass.
  const today = clock ? [localTime(clock.today).slice(0, 10)] : [];
  const input = [...conversation.map(({ content }) => content), ...today].join("\n");

  const attempt = async (sent: GenerateRequest): Promise<Attempt> => {
    const start = performance.now();
    const latency = () => Math.round(performance.now() - start);
    let generated: Generated;
    try {
      generated = await provider.generate(sent);
    } catch (error) {
      return { text: "", findings: [], problem: "error", error, latencyMs: latency(), tokens: null };
    }
    const latencyMs = latency();
    const { text, tokens } = generated;
    const problem = problemOf(generated);
    const findings = check(text, { register, currency: options.currency, facts, input });
    return { text, findings, ...(problem === undefined ? {} : { problem }), latencyMs, tokens };
  };

  const attempts: Attempt[] = [];
  let next = request;
  while (attempts.length < maxAttempts) {
    const current = await attempt(next);
    attempts.push(current);
    const { text, findings, problem } = current;
    if (problem === undefined && !findings.some(isError)) {
      return { text, ok: true, findings, repaired: attempts.length > 1, attempts };
    }
    // The provider already did its own retries, and the same model would refuse again.
    if (problem === "error" || problem === "refused") break;
    next = repairRequest(request, current);
  }
  return { text: safeText, ok: false, findings: attempts.at(-1)?.findings ?? [], repaired: false, attempts };
}
