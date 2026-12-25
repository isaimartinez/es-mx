// Runs the cases against one real model, with the layer and without it, and saves every reply.
//   npm run eval -- qwen
//   npm run eval -- haiku --max-cost 1
// With --only and some ids it asks for those cases only. A run that stopped goes on where it was.
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";
import Anthropic from "@anthropic-ai/sdk";
import type { Provider } from "../src/index.ts";
import { anthropic } from "../src/providers/anthropic.ts";
import { openaiCompatible } from "../src/providers/openai-compatible.ts";
import { loadCases } from "./cases.ts";
import { loadRuns, saveRun, writePages } from "./results.ts";
import { type Budget, failed, type Price, type Run, runCases, SEEDS, spentOn } from "./runner.ts";

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: { only: { type: "string" }, "max-cost": { type: "string" } },
});

type Target = Pick<Run, "model" | "provider" | "settings" | "versions" | "price"> & {
  providerFor: (seed: number) => Provider;
  /** Fails before the first call if it cannot run. */
  ready: () => Promise<void>;
  worstCall?: Budget["worstCall"];
};

const sdkVersion = () => {
  const file = new URL("../node_modules/@anthropic-ai/sdk/package.json", import.meta.url);
  return (JSON.parse(readFileSync(file, "utf8")) as { version: string }).version;
};

/** The exact weights in the cache of Hugging Face. */
function cachedRevision(model: string): string {
  const cache = process.env.HF_HUB_CACHE ?? join(homedir(), ".cache", "huggingface", "hub");
  try {
    return readFileSync(join(cache, `models--${model.replace("/", "--")}`, "refs", "main"), "utf8").trim();
  } catch {
    return "unknown";
  }
}

/** Local and free. The server is the one of Sinred: ./scripts/serve.sh */
function qwen(): Target {
  const model = "mlx-community/Qwen3-4B-Instruct-2507-4bit";
  const baseURL = process.env.EVAL_BASE_URL ?? "http://127.0.0.1:8080/v1";
  // The ones Sinred uses, from the model card of Qwen3 4B Instruct 2507.
  const settings = {
    max_tokens: 1024,
    temperature: 0.7,
    top_p: 0.8,
    top_k: 20,
    chat_template_kwargs: { enable_thinking: false },
  };
  const versions: Run["versions"] = { node: process.versions.node, revision: cachedRevision(model) };
  return {
    model,
    provider: "openai-compatible",
    settings: { ...settings, seeds: SEEDS },
    versions,
    providerFor: (seed) => openaiCompatible({ baseURL, model, timeoutMs: 180_000, body: { ...settings, seed } }),
    // The first request loads the model. It is not a case, so its time is in no score.
    ready: async () => {
      const response = await fetch(`${baseURL}/chat/completions`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ model, max_tokens: 1, messages: [{ role: "user", content: "Di hola." }] }),
        signal: AbortSignal.timeout(180_000),
      });
      if (!response.ok) throw new Error(`The server at ${baseURL} answered ${response.status}`);
      // mlx_lm.server puts here its version, the one of mlx and the system.
      const { system_fingerprint: runtime } = (await response.json()) as { system_fingerprint?: string };
      versions["mlx-lm and mlx"] = runtime?.split("-").slice(0, 2).join(", ") ?? "unknown";
    },
  };
}

/** It costs money, so it needs --max-cost. */
function haiku(): Target {
  const model = "claude-haiku-5-5";
  const maxTokens = 16_000;
  const price: Price = {
    input: 0.1,
    output: 0.5,
    source: "https://platform.claude.com/docs/en/about-claude/pricing",
    readOn: "2026-12-24",
  };
  // No retries: a hidden one can cost money that nobody counts. A failed call is saved, and asked again later.
  const client = () => new Anthropic({ timeout: 60_000, maxRetries: 0 });
  return {
    model,
    provider: "anthropic",
    settings: { max_tokens: maxTokens, effort: "default of the model", tries: SEEDS.length },
    versions: { node: process.versions.node, "@anthropic-ai/sdk": sdkVersion() },
    price,
    worstCall: { input: 4000, output: maxTokens },
    providerFor: () => anthropic({ model, maxTokens, client: client() }),
    ready: async () => {
      if (!process.env.ANTHROPIC_API_KEY) throw new Error("There is no ANTHROPIC_API_KEY. Copy .env.example to .env");
    },
  };
}

const targets: Record<string, () => Target> = { qwen, haiku };
const make = targets[positionals[0] ?? ""];
if (!make) throw new Error(`Say which model: ${Object.keys(targets).join(" or ")}`);
const { providerFor, ready, worstCall, ...about } = make();

const maxCost = Number(values["max-cost"]);
if (about.price && !(maxCost > 0)) throw new Error("This model costs money. Say how much at most: --max-cost 1");
await ready();

const wanted = values.only?.split(",");
const all = loadCases();
const unknown = wanted?.filter((id) => !all.some((item) => item.id === id)) ?? [];
if (unknown.length > 0) throw new Error(`There is no case ${unknown.join(", ")}`);
const cases = wanted ? all.filter(({ id }) => wanted.includes(id)) : all;

const run: Run = { date: new Date().toLocaleDateString("sv"), maxAttempts: 2, ...about, replies: [] };
const earlier = loadRuns().find(({ model }) => model === run.model);
if (earlier) {
  const same =
    JSON.stringify([earlier.settings, earlier.maxAttempts]) === JSON.stringify([run.settings, run.maxAttempts]);
  if (!same) throw new Error(`results/ has a run of ${run.model} with other settings. Delete it to start again.`);
  Object.assign(run, { date: earlier.date, replies: earlier.replies });
}

const budget = about.price && worstCall ? { max: maxCost, price: about.price, worstCall } : undefined;
const { replies, stopped } = await runCases({
  cases,
  providerFor,
  maxAttempts: run.maxAttempts,
  before: run.replies,
  ...(budget ? { budget } : {}),
  onReply: (reply, soFar) => {
    // After every reply, so that a run that dies loses nothing that was paid for.
    saveRun({ ...run, replies: [...soFar] });
    const state = failed(reply) ? "failed call" : reply.ok ? `${reply.attempts.length} attempt(s)` : "no good reply";
    console.log(`${reply.id.padEnd(28)}${reply.seed} ${reply.condition.padEnd(6)} ${state}`);
  },
});
writePages();
if (budget) console.log(`Spent at most $${spentOn(replies, budget).toFixed(4)} of $${budget.max}`);
if (stopped) {
  console.error(
    stopped === "budget" ? "Stopped: the next call could go past --max-cost" : "Stopped: too many failed calls",
  );
  process.exitCode = 1;
}
