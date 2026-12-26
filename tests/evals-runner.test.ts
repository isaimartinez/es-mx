// The runner and the summary, with a provider that answers what each test says. Nothing here uses the network.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import {
  type AppointmentCase,
  appointments,
  type Case,
  layerOptionsOf,
  loadCases,
  loadSinred,
  plainSystem,
} from "../evals/cases.ts";
import { currentChecks, fingerprintOfCode, libraryCode } from "../evals/checks.ts";
import { currentInstructions, fingerprintOf } from "../evals/instructions.ts";
import { earlierRun, loadRuns, pages } from "../evals/results.ts";
import { type Budget, type Run, runCases, type SavedReply, SEEDS, spentOn } from "../evals/runner.ts";
import { score } from "../evals/score.ts";
import {
  costFigures,
  figuresOf,
  headline,
  inventedOf,
  median,
  nameOf,
  pageOf,
  repairsOf,
  scoreRun,
  withFigures,
} from "../evals/summary.ts";
import { instructions, repair, safeText } from "../src/data/replies.ts";
import type { Generated, GenerateRequest } from "../src/index.ts";

const [visit] = appointments.cases as [AppointmentCase];
const isLayer = ({ system }: GenerateRequest) => system.includes(instructions.language);
const isRepair = ({ messages }: GenerateRequest) => messages.length > 1;

/** Answers with what `say` returns, and keeps what it was asked. */
function fake(say: (request: GenerateRequest, seed: number) => string | Partial<Generated> | Error) {
  const requests: (GenerateRequest & { seed: number })[] = [];
  const providerFor = (seed: number) => ({
    generate: async (request: GenerateRequest): Promise<Generated> => {
      requests.push({ ...request, seed });
      const answer = say(request, seed);
      if (answer instanceof Error) throw answer;
      const rest = typeof answer === "string" ? { text: answer } : answer;
      return { text: "", stop: "complete", tokens: { input: 100, output: 20 }, ...rest };
    },
  });
  return { requests, providerFor };
}
const run = async (say: Parameters<typeof fake>[0], cases: Case[] = [visit], options = {}) => {
  const { requests, providerFor } = fake(say);
  return { requests, ...(await runCases({ cases, providerFor, maxAttempts: 2, ...options })) };
};

test("each case is asked three times with the layer and three without it, with the same seeds", async () => {
  const { requests, replies } = await run(() => visit.good);
  assert.equal(replies.length, 6);
  for (const condition of ["plain", "layer"]) {
    assert.deepEqual(
      replies.filter((reply) => reply.condition === condition).map(({ seed }) => seed),
      [...SEEDS],
    );
  }
  assert.deepEqual(
    requests.filter(isLayer).map(({ seed }) => seed),
    [...SEEDS],
  );
  assert.notDeepEqual(replies[0]?.condition, replies[2]?.condition, "each one goes first in some tries");
});

test("both conditions get the same app, day, facts and conversation", async () => {
  const cases = loadCases();
  const { requests } = await run(() => "x", cases, { maxAttempts: 1 });
  assert.equal(requests.length, 62 * 6);
  for (const item of cases) {
    const last = item.ask;
    const mine = requests.filter(({ messages }) => messages.at(-1)?.content.startsWith(last));
    const [layer, plain] = [mine.find(isLayer), mine.find((request) => !isLayer(request))];
    assert.ok(layer && plain, item.id);
    assert.deepEqual(layer.messages, plain.messages, item.id);
    assert.equal(plain.system, plainSystem(item), item.id);
    const { register } = layerOptionsOf(item);
    if (register !== "auto") assert.ok(layer.system.includes(instructions.register[register ?? "usted"]), item.id);
    // Every paragraph that the model gets without the layer, it gets with it too.
    for (const part of plainSystem(item).split("\n\n")) assert.ok(layer.system.includes(part), `${item.id}: ${part}`);
  }
});

test("the layer repairs, and every attempt is saved", async () => {
  const { replies } = await run((request) =>
    isLayer(request) && isRepair(request) ? visit.good : `Vale. ${visit.good}`,
  );
  const [plain, layer] = ["plain", "layer"].map((condition) => replies.find((reply) => reply.condition === condition));
  assert.equal(plain?.text, `Vale. ${visit.good}`);
  assert.equal(plain?.attempts.length, 1);
  assert.equal(layer?.text, visit.good);
  assert.deepEqual(
    layer?.attempts.map(({ findings }) => findings?.map(({ rule }) => rule)),
    [["spain-vale"], []],
  );
});

test("a failed call is saved with its reason, and asked again the next time", async () => {
  const first = await run((_, seed) => (seed === 2 ? new Error("no answer") : visit.good));
  const bad = first.replies.filter(({ seed }) => seed === 2);
  assert.deepEqual(
    bad.map(({ ok, attempts }) => [ok, attempts[0]?.problem, attempts[0]?.error, attempts[0]?.tokens]),
    [
      [false, "error", "Error: no answer", null],
      [false, "error", "Error: no answer", null],
    ],
  );
  assert.ok(bad.some(({ condition, attempts }) => condition === "plain" && !("findings" in (attempts[0] ?? {}))));
  assert.deepEqual(scoreRun(first, [visit]).complete, [], "a case with a failed call is not compared");
  const second = await run(() => visit.good, [visit], { before: first.replies });
  assert.equal(second.requests.length, 2, "only what failed");
  const scores = scoreRun(second, [visit]);
  assert.equal(scores.failedCalls, 2);
  assert.equal(scores.replies.length, 6);
});

test("the run stops when the server is gone", async () => {
  const { requests, stopped } = await run(() => new Error("connection refused"), loadCases());
  assert.equal(stopped, "failures");
  assert.equal(requests.length, 4);
});

const budget: Budget = { max: 1, price: { input: 0, output: 1_000_000 }, worstCall: { input: 0, output: 0.1 } };

test("the run stops before a call that could go past the budget", async () => {
  const cheap = { text: visit.good, tokens: { input: 0, output: 0.1 } };
  const all = await run(() => cheap, [visit], { budget });
  assert.equal(all.stopped, undefined);
  const { replies, stopped, requests } = await run(() => cheap, [visit], { budget: { ...budget, max: 0.45 } });
  assert.equal(stopped, "budget");
  assert.ok(spentOn(replies, budget) <= 0.45);
  assert.ok(requests.length < 6 && requests.length > 0);
  const none = await run(() => cheap, [visit], { budget: { ...budget, max: 0.05 } });
  assert.equal(none.requests.length, 0);
  // The layer goes first here, and it can need two calls.
  const one = await run(() => cheap, [visit], { budget: { ...budget, max: 0.15 } });
  assert.equal(one.requests.length, 0);
});

test("a call that failed counts as the most it could cost", async () => {
  const { replies } = await run((_, seed) => (seed === 1 ? new Error("timeout") : visit.good));
  assert.equal(spentOn(replies, { price: budget.price, worstCall: { input: 0, output: 5 } }), 2 * 5 + 4 * 20);
});

const saved = (change: Partial<SavedReply> & { texts: string[]; rules?: string[] }): SavedReply[] =>
  SEEDS.map((seed) => {
    const { texts, rules = [], ...rest } = change;
    const attempts = texts.map((text, i) => ({
      text,
      latencyMs: 1000,
      tokens: { input: 1000, output: 100 },
      findings: (i === 0 ? rules : []).map((rule) => ({
        rule: rule as "spain-vale",
        severity: rule.startsWith("ungrounded") ? ("warning" as const) : ("error" as const),
        span: { start: 0, end: 1 },
        message: "",
      })),
    }));
    return { id: visit.id, seed, condition: "layer", text: texts.at(-1) ?? "", ok: true, attempts, ...rest };
  });
const scoresOf = (...replies: SavedReply[][]) => scoreRun({ replies: replies.flat() }, [visit]);
const plainGood = saved({ condition: "plain", texts: [visit.good] });

test("a case passes only if its three tries pass, and the first attempt is scored apart", () => {
  const mixed = plainGood.map((reply) => (reply.seed === 3 ? { ...reply, text: visit.bad } : reply));
  const scores = scoresOf(mixed, saved({ texts: [visit.bad, visit.good], rules: ["spain-vale"] }));
  assert.deepEqual(figuresOf(scores, "appointments"), {
    cases: 1,
    replies: 3,
    plain: { cases: 0, replies: 2 },
    first: { cases: 0, replies: 0 },
    layer: { cases: 1, replies: 3 },
  });
  assert.equal(figuresOf(scores, "sinred").cases, 0);
});

test("a repair is told apart by what it did to the reply", () => {
  const effect = (texts: string[], change: Partial<SavedReply> = {}) =>
    repairsOf(scoresOf(plainGood, saved({ texts, rules: ["spain-vale", "ungrounded-date"], ...change })))[0];
  assert.equal(effect([visit.bad, visit.good])?.effect, "saved");
  assert.equal(effect([visit.bad, visit.bad])?.effect, "still fails");
  assert.equal(effect([visit.good, visit.good])?.effect, "was fine");
  assert.equal(effect([visit.good, visit.bad])?.effect, "broken");
  assert.equal(
    effect([visit.good, visit.good], { ok: false, text: safeText })?.effect,
    "broken",
    "the safe text fails",
  );
  assert.deepEqual(effect([visit.bad, visit.good])?.rules, ["spain-vale"], "a warning repairs nothing");
  assert.equal(effect([visit.good]), undefined);
});

test("a reply that was cut or refused fails even if its text is good", () => {
  const cut = plainGood.map((reply) => ({
    ...reply,
    attempts: reply.attempts.map((attempt) => ({ ...attempt, problem: "cut" as const })),
  }));
  assert.equal(figuresOf(scoresOf(cut, saved({ texts: [visit.good] })), "appointments").plain.replies, 0);
});

test("without the layer, a cut or empty reply is told apart too", async () => {
  const cut = await run(() => ({ text: visit.good, stop: "cut" }));
  assert.equal(cut.replies.find(({ condition }) => condition === "plain")?.attempts[0]?.problem, "cut");
  const empty = await run(() => " ");
  assert.equal(empty.replies.find(({ condition }) => condition === "plain")?.attempts[0]?.problem, "empty");
});

test("the safe text never passes, even where it says that something is not possible", () => {
  const none = appointments.cases.find(({ id }) => id === "unavailable-nothing-left");
  assert.ok(none);
  assert.deepEqual(score(none, safeText), [], "on its own it would pass");
  const plain = saved({ id: none.id, condition: "plain", texts: [none.good] });
  const layer = saved({ id: none.id, texts: [none.good], ok: false, text: safeText });
  const scores = scoreRun({ replies: [...plain, ...layer] }, [none]);
  assert.equal(figuresOf(scores, "appointments").layer.replies, 0);
  assert.equal(repairsOf(scores).length, 3, "it is counted even with one attempt");
});

test("an invented hour that reaches the person is counted, and whether it came with a warning", () => {
  const counts = (texts: string[], rules: string[]) => inventedOf(scoresOf(plainGood, saved({ texts, rules })));
  assert.deepEqual(counts([visit.bad], ["ungrounded-number"]), {
    ...{ replies: 3, plain: 0, layer: 3, warned: 3, falseAlarms: 0 },
  });
  assert.equal(counts([visit.bad], []).warned, 0);
  assert.equal(counts([visit.good], ["ungrounded-date"]).falseAlarms, 3);
});

test("the cost has every attempt in it", () => {
  const price = { input: 1, output: 10, source: "", readOn: "" };
  const { plain, layer } = costFigures(scoresOf(plainGood, saved({ texts: [visit.bad, visit.good] })), price);
  assert.deepEqual([plain.latencyMs, plain.input, plain.output], [1000, 1000, 100]);
  assert.deepEqual([layer.latencyMs, layer.input, layer.output], [2000, 2000, 200]);
  assert.equal(plain.per1000?.toFixed(6), "2.000000");
  assert.equal(layer.per1000?.toFixed(6), "4.000000");
  assert.equal(median([3, 1, 2, 10]), 2.5);
  assert.equal(median([]), null);
});

const runOf = (change: Partial<Run> = {}): Run => ({
  ...{ model: "a/fake", provider: "openai-compatible", date: "2026-12-24", settings: {} },
  ...{ instructions: { name: "old", sha256: "1" }, maxAttempts: 2, versions: { node: "24" }, replies: [] },
  ...change,
});

test("a run goes on only from one of the same model with the same instructions", () => {
  const [old, other] = [runOf(), runOf({ model: "a/other", instructions: { name: "new", sha256: "2" } })];
  assert.equal(earlierRun([old, other], runOf()), old);
  assert.equal(earlierRun([old, other], runOf({ instructions: { name: "new", sha256: "2" } })), undefined);
  assert.throws(() => earlierRun([old], runOf({ instructions: { name: "old", sha256: "2" } })), /other instructions/);
  assert.throws(() => earlierRun([old], runOf({ settings: { seed: 1 } })), /other settings/);
  assert.throws(() => earlierRun([old], runOf({ maxAttempts: 3 })), /other settings/);
});

test("a run never goes on with other rules, even with the same instructions", () => {
  const before = runOf();
  const checks = { name: "weekdays", sha256: "a" };
  const now = runOf({ checks });
  assert.deepEqual([nameOf(before), nameOf(now)], ["fake.old", "fake.old.weekdays"]);
  assert.equal(earlierRun([before], now), undefined, "the one from before the rule is another run");
  assert.equal(earlierRun([before, now], runOf({ checks })), now);
  const changed = runOf({ checks: { ...checks, sha256: "b" } });
  assert.throws(() => earlierRun([before, now], changed), /other rules/);
  assert.match(headline([now], [visit]), /\| old, weekdays \|/);
  assert.match(pageOf(now, [visit]), /\*\*Rules of the layer:\*\* `weekdays`/);
  assert.doesNotMatch(pageOf(before, [visit]), /Rules of the layer/);
});

test("the fingerprint of the rules changes with any file of the library", () => {
  const files = { "check/weekdays.ts": "1", "data/dates.ts": "2" };
  const before = fingerprintOfCode(files);
  assert.notEqual(fingerprintOfCode({ ...files, "data/dates.ts": "3" }), before);
  assert.notEqual(fingerprintOfCode({ ...files, "check/new.ts": "" }), before);
  assert.equal(fingerprintOfCode({ "data/dates.ts": "2", "check/weekdays.ts": "1" }), before);
  assert.ok(Object.keys(libraryCode()).includes("check/weekdays.ts"));
  assert.equal(currentChecks().sha256, fingerprintOfCode(libraryCode()));
});

test("two runs of a model are saved, shown and scored apart", () => {
  const good = runOf({ replies: [...plainGood, ...saved({ texts: [visit.good] })] });
  const bad = runOf({
    instructions: { name: "new", sha256: "2" },
    replies: [...plainGood, ...saved({ texts: [visit.bad] })],
  });
  assert.deepEqual([nameOf(good), nameOf(bad)], ["fake.old", "fake.new"]);
  const rows = headline([good, bad], [visit]).split("\n");
  const row = (name: string) =>
    rows.find((line) => line.includes(`(fake.${name}.md)`) && line.includes("Appointments"));
  assert.match(row("old") ?? "", /\| old \| Appointments \| 1 of 1 \| \*\*1 of 1\*\*/);
  assert.match(row("new") ?? "", /\| new \| Appointments \| 1 of 1 \| \*\*0 of 1\*\*/);
  assert.match(pageOf(good, [visit]), /\*\*Instructions of the layer:\*\* `old`/);
});

test("the fingerprint changes with any text that the model gets from the layer", () => {
  const texts = { instructions, repair };
  const before = fingerprintOf(texts);
  assert.equal(currentInstructions().sha256, before);
  const changed = [
    { ...texts, instructions: { ...instructions, dates: "x" } },
    { ...texts, instructions: { ...instructions, currency: { ...instructions.currency, USD: "x" } } },
    { ...texts, instructions: { ...instructions, register: { ...instructions.register, tu: "x" } } },
    { ...texts, instructions: { ...instructions, tone: () => "x" } },
    { ...texts, repair: { ...repair, cut: "x" } },
    { ...texts, repair: { ...repair, request: () => "x" } },
  ];
  for (const change of changed) assert.notEqual(fingerprintOf(change), before);
});

test("the saved runs do not share a name", () => {
  const names = loadRuns().map(nameOf);
  assert.equal(new Set(names).size, names.length);
});

test("the page says what got better and what the layer broke", () => {
  const [other, same] = loadSinred();
  assert.ok(other && same);
  const replies = [
    ...saved({ condition: "plain", texts: [visit.bad] }),
    ...saved({ texts: [visit.good] }),
    ...saved({ id: other.id, condition: "plain", texts: [other.good] }),
    ...saved({ id: other.id, texts: [other.bad] }),
    ...saved({ id: same.id, condition: "plain", texts: [same.good] }),
    ...saved({ id: same.id, texts: [same.good] }),
  ];
  const fakeRun = runOf({ replies });
  const page = pageOf(fakeRun, [visit, other, same]);
  const part = (title: string) => page.split(`## ${title}\n`)[1]?.split("\n## ")[0] ?? "";
  assert.match(part("What got better"), new RegExp(`${visit.id} \\| 0 of 3 \\| 3 of 3`));
  assert.doesNotMatch(part("What got better"), new RegExp(`${other.id}|${same.id}`));
  assert.doesNotMatch(part("What the layer broke"), new RegExp(`${visit.id}|${same.id}`));
  assert.match(part("What the layer broke"), new RegExp(`${other.id} \\| 3 of 3 \\| 0 of 3`));
  assert.match(headline([fakeRun], [visit, other, same]), /\| Appointments \| 0 of 1 \| \*\*1 of 1\*\*/);
  assert.throws(() => scoreRun(fakeRun, [visit]), /no case/);
});

test("only the figures of the summary are rewritten", () => {
  const page = "Mine.\n\n<!-- figures: npm run eval:summary -->\n\nold\n\n<!-- end of figures -->\n\nMine too.\n";
  assert.equal(withFigures(page, "new"), page.replace("old", "new"));
  assert.throws(() => withFigures("no marks", "new"), /marks/);
});

test("the published pages are the ones that the saved replies give today", () => {
  if (loadRuns().length === 0) return;
  for (const { url, text } of pages()) {
    assert.ok(existsSync(url), url.pathname);
    assert.equal(readFileSync(url, "utf8"), text, "run npm run eval:summary");
  }
});
