// Asks for the same reply with the layer and without it, one call at a time, and keeps everything.
import { type Attempt, createLayer, type Finding, type Provider, type Tokens } from "../src/index.ts";
import { type Case, contextOf, layerOptionsOf, messagesOf, plainSystem, turnsOf } from "./cases.ts";
import type { Checks } from "./checks.ts";
import type { Instructions } from "./instructions.ts";

/** Fixed, so that a second run can be compared. Claude does not take a seed: there they only count the tries. */
export const SEEDS = [1, 2, 3] as const;
export const CONDITIONS = ["plain", "layer"] as const;
export type Condition = (typeof CONDITIONS)[number];

/** An attempt as it is saved: the error is a text, because an object does not survive JSON. */
export type SavedAttempt = {
  text: string;
  problem?: NonNullable<Attempt["problem"]>;
  error?: string;
  /** Only with the layer, which is the one that checks. */
  findings?: Finding[];
  latencyMs: number;
  tokens: Tokens | null;
};

export type SavedReply = {
  id: string;
  seed: number;
  condition: Condition;
  /** What the person would get. With the layer it can be the safe text. */
  text: string;
  /** Without the layer, it only says that there was a complete reply. */
  ok: boolean;
  attempts: SavedAttempt[];
};

/** In dollars per million tokens. */
export type Price = { input: number; output: number; source: string; readOn: string };

export type Run = {
  model: string;
  provider: "openai-compatible" | "anthropic";
  date: string;
  /** What each request had, besides the messages. */
  settings: Record<string, unknown>;
  maxAttempts: number;
  /** The ones of the layer. A run never goes on with other ones. */
  instructions: Instructions;
  /** The rules of the layer. The runs from before `date-wrong-weekday` do not have it. */
  checks?: Checks;
  versions: Record<string, string>;
  /** Only for a model that costs money. */
  price?: Price;
  replies: SavedReply[];
};

const saved = ({ error, ...attempt }: Attempt): SavedAttempt => ({
  ...attempt,
  ...(error === undefined ? {} : { error: String(error).slice(0, 300) }),
});

export const failed = ({ attempts }: SavedReply) => attempts.some(({ problem }) => problem === "error");

/** One call with no layer, read in the same way that the pipeline reads its attempts. */
async function askPlain(provider: Provider, item: Case): Promise<Omit<SavedReply, "id" | "seed" | "condition">> {
  const start = performance.now();
  const latency = () => Math.round(performance.now() - start);
  try {
    const { text, stop, tokens } = await provider.generate({ system: plainSystem(item), messages: turnsOf(item) });
    const latencyMs = latency();
    const problem = stop !== "complete" ? stop : text.trim() === "" ? "empty" : undefined;
    return { text, ok: !problem, attempts: [{ text, ...(problem ? { problem } : {}), latencyMs, tokens }] };
  } catch (error) {
    const attempt: Attempt = { text: "", findings: [], problem: "error", error, latencyMs: latency(), tokens: null };
    const { findings: _, ...rest } = saved(attempt);
    return { text: "", ok: false, attempts: [rest] };
  }
}

async function askLayer(
  provider: Provider,
  item: Case,
  maxAttempts: number,
): Promise<Omit<SavedReply, "id" | "seed" | "condition">> {
  const layer = createLayer({ ...layerOptionsOf(item), provider, maxAttempts });
  const { text, ok, attempts } = await layer.reply(messagesOf(item), contextOf(item));
  return { text, ok, attempts: attempts.map(saved) };
}

const MILLION = 1_000_000;
export const costOf = ({ input, output }: Tokens, price: Pick<Price, "input" | "output">) =>
  (input * price.input + output * price.output) / MILLION;

/** Stops a run before a call that could go past `max` dollars. */
export type Budget = {
  max: number;
  price: Pick<Price, "input" | "output">;
  /** The most that one call can use. A call that failed is counted as this, because nobody says what it cost. */
  worstCall: Tokens;
};

export const spentOn = (replies: readonly SavedReply[], { price, worstCall }: Omit<Budget, "max">) =>
  replies.flatMap(({ attempts }) => attempts).reduce((sum, { tokens }) => sum + costOf(tokens ?? worstCall, price), 0);

export type RunOptions = {
  cases: readonly Case[];
  /** One for each seed, because the seed is part of what the provider sends. */
  providerFor: (seed: number) => Provider;
  maxAttempts: number;
  /** What an earlier run already saved. Only what is missing, or failed, is asked again. */
  before?: readonly SavedReply[];
  budget?: Budget;
  onReply?: (reply: SavedReply, all: readonly SavedReply[]) => void;
};

/** In a row. With this many, the server is gone and the rest would fail too. */
const TOO_MANY_FAILURES = 4;

export type Outcome = { replies: SavedReply[]; stopped?: "budget" | "failures" };

export async function runCases(options: RunOptions): Promise<Outcome> {
  const { cases, providerFor, maxAttempts, before = [], budget, onReply } = options;
  const replies = [...before];
  const done = new Set(
    before.filter((reply) => !failed(reply)).map(({ id, seed, condition }) => `${id} ${seed} ${condition}`),
  );
  let failures = 0;
  for (const [i, item] of cases.entries()) {
    for (const seed of SEEDS) {
      const provider = providerFor(seed);
      // Each one goes first half of the times, so that neither always finds the server warm.
      const order = (i + seed) % 2 === 0 ? CONDITIONS : CONDITIONS.toReversed();
      for (const condition of order) {
        if (done.has(`${item.id} ${seed} ${condition}`)) continue;
        if (budget) {
          const next = costOf(budget.worstCall, budget.price) * (condition === "layer" ? maxAttempts : 1);
          if (spentOn(replies, budget) + next > budget.max) return { replies, stopped: "budget" };
        }
        const answer =
          condition === "plain" ? await askPlain(provider, item) : await askLayer(provider, item, maxAttempts);
        const reply: SavedReply = { id: item.id, seed, condition, ...answer };
        replies.push(reply);
        onReply?.(reply, replies);
        failures = failed(reply) ? failures + 1 : 0;
        if (failures === TOO_MANY_FAILURES) return { replies, stopped: "failures" };
      }
    }
  }
  return { replies };
}
