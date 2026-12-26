// Turns the saved replies into the tables of results/. It scores them again every time and never runs
// a model, so a check that was wrong is fixed for every condition at once.
import { createLayer, type Finding, type RuleId, type Tokens } from "../src/index.ts";
import {
  APPOINTMENT_TASKS,
  type Case,
  contextOf,
  type Group,
  groupOf,
  layerOptionsOf,
  messagesOf,
  SINRED_TASKS,
} from "./cases.ts";
import { type Condition, costOf, failed, type Run, type SavedAttempt, type SavedReply, SEEDS } from "./runner.ts";
import { type ProblemKind, score } from "./score.ts";

type Reason = { kind: ProblemKind | "run"; detail: string };
type Scored = SavedReply & { item: Case; reasons: Reason[] };

const passes = ({ reasons }: { reasons: Reason[] }) => reasons.length === 0;
const isError = ({ severity }: Finding) => severity === "error";
const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

export function median(values: number[]): number | null {
  const sorted = values.toSorted((a, b) => a - b);
  const [low, high] = [sorted[Math.floor((sorted.length - 1) / 2)], sorted[Math.ceil((sorted.length - 1) / 2)]];
  return low === undefined || high === undefined ? null : (low + high) / 2;
}

/** Why a text fails, if it can be scored at all. */
function reasonsOf(item: Case, text: string, problem: SavedAttempt["problem"]): Reason[] {
  if (problem !== undefined) return [{ kind: "run", detail: `the reply was ${problem}` }];
  return score(item, text);
}

function scoreReply(item: Case, reply: SavedReply): Scored {
  const last = reply.attempts.at(-1);
  const isSafeText = reply.condition === "layer" && !reply.ok;
  const reasons: Reason[] = isSafeText
    ? [{ kind: "run", detail: "the safe text" }]
    : reasonsOf(item, reply.text, last?.problem);
  return { ...reply, item, reasons };
}

export type Scores = {
  /** Without the failed calls. */
  replies: Scored[];
  failedCalls: number;
  /** Cases with the three tries in both conditions. Only these are compared. */
  complete: Case[];
};

export function scoreRun(run: Pick<Run, "replies">, cases: readonly Case[]): Scores {
  const byId = new Map(cases.map((item) => [item.id, item]));
  const replies = run.replies
    .filter((reply) => !failed(reply))
    .map((reply) => {
      const item = byId.get(reply.id);
      if (!item) throw new Error(`There is no case ${reply.id} any more. Run the evals again.`);
      return scoreReply(item, reply);
    });
  const triesOf = (item: Case, condition: Condition) =>
    new Set(replies.filter((reply) => reply.id === item.id && reply.condition === condition).map(({ seed }) => seed));
  const complete = cases.filter((item) =>
    (["plain", "layer"] as const).every((condition) => triesOf(item, condition).size === SEEDS.length),
  );
  const ids = new Set(complete.map(({ id }) => id));
  return {
    replies: replies.filter(({ id }) => ids.has(id)),
    failedCalls: run.replies.filter(failed).length,
    complete,
  };
}

/** The first attempt of the layer, as if nothing had repaired it: what the instructions do alone. */
const beforeRepair = (reply: Scored): Scored => {
  const [first] = reply.attempts;
  return { ...reply, reasons: reasonsOf(reply.item, first?.text ?? "", first?.problem) };
};

const triesPassed = (replies: Scored[], id: string) =>
  replies.filter((reply) => reply.id === id && passes(reply)).length;

/** Cases where every try passed: a task that works two times out of three cannot be relied on. */
const solid = (replies: Scored[], cases: Case[]) =>
  cases.filter(({ id }) => triesPassed(replies, id) === SEEDS.length).length;

const table = (head: string[], rows: (string | number)[][]) =>
  [head, head.map(() => "---"), ...rows].map((row) => `| ${row.join(" | ")} |`).join("\n");
const cell = (text: string) =>
  text
    .replaceAll("|", "\\|")
    .replace(/\s*\n\s*/g, " / ")
    .trim();
const short = (text: string) => (text.length > 260 ? `${text.slice(0, 260).trimEnd()}...` : text);
const percent = (part: number, whole: number) => (whole === 0 ? "0%" : `${Math.round((100 * part) / whole)}%`);

const GROUPS: { group: Group; name: string; tasks: readonly string[] }[] = [
  { group: "sinred", name: "Sinred", tasks: SINRED_TASKS },
  { group: "appointments", name: "Appointments", tasks: APPOINTMENT_TASKS },
];

const split = ({ replies }: Scores) => {
  const plain = replies.filter(({ condition }) => condition === "plain");
  const layer = replies.filter(({ condition }) => condition === "layer");
  return { plain, layer, first: layer.map(beforeRepair) };
};

/** The figures of one group, for the headline and for the tests. */
export function figuresOf(scores: Scores, group: Group) {
  const cases = scores.complete.filter((item) => groupOf(item) === group);
  const of = (replies: Scored[]) => {
    const mine = replies.filter(({ item }) => groupOf(item) === group);
    return { cases: solid(mine, cases), replies: mine.filter(passes).length };
  };
  const { plain, layer, first } = split(scores);
  return {
    cases: cases.length,
    replies: cases.length * SEEDS.length,
    plain: of(plain),
    first: of(first),
    layer: of(layer),
  };
}

function scoreTable(scores: Scores): string {
  const { plain, layer, first } = split(scores);
  const rows = GROUPS.flatMap(({ group, name, tasks }) => {
    const { cases, replies, ...figures } = figuresOf(scores, group);
    const total = (key: "plain" | "first" | "layer") => `**${figures[key].cases}**`;
    const tries = (key: "plain" | "first" | "layer") => figures[key].replies;
    return [
      [`**${name}**`, `**${cases}**`, total("plain"), total("first"), total("layer")],
      ...tasks.map((task) => {
        const mine = scores.complete.filter((item) => item.task === task);
        return [task, mine.length, ...[plain, first, layer].map((side) => solid(side, mine))];
      }),
      [`${name}, replies that passed`, replies, tries("plain"), tries("first"), tries("layer")],
    ];
  });
  return table(["Cases passed, all three tries", "Of", "Without", "With, before repairs", "With"], rows);
}

const reasonText = (replies: Scored[]) =>
  cell(
    [...new Set(replies.flatMap(({ reasons }) => reasons.map(({ kind, detail }) => `${kind}: ${detail}`)))].join("; "),
  );

/** The cases where one side passed more tries than the other, the biggest changes first. */
function changes(scores: Scores): { better: string; worse: string } {
  const { plain, layer } = split(scores);
  const moved = scores.complete
    .map((item) => ({ item, from: triesPassed(plain, item.id), to: triesPassed(layer, item.id) }))
    .toSorted((a, b) => Math.abs(b.to - b.from) - Math.abs(a.to - a.from));
  const rows = (losing: Scored[], wanted: (from: number, to: number) => boolean) =>
    moved
      .filter(({ from, to }) => wanted(from, to))
      .map(({ item, from, to }) => {
        const bad = losing.filter((reply) => reply.id === item.id && !passes(reply));
        return [item.id, `${from} of 3`, `${to} of 3`, short(reasonText(bad)), short(cell(bad[0]?.text ?? ""))];
      });
  const head = ["Case", "Without", "With"];
  const better = rows(plain, (from, to) => to > from);
  const worse = rows(layer, (from, to) => to < from);
  return {
    better: better.length > 0 ? table([...head, "What was wrong without it", "One of those replies"], better) : "None.",
    worse: worse.length > 0 ? table([...head, "What is wrong with it", "One of those replies"], worse) : "None.",
  };
}

type Effect = "saved" | "still fails" | "was fine" | "broken";

/** What happened to each reply that had more than one attempt, or ended in the safe text. */
export function repairsOf(scores: Scores) {
  const { layer } = split(scores);
  const stopped = layer.filter(({ attempts, ok }) => attempts.length > 1 || !ok);
  return stopped.map((reply) => {
    const before = passes(beforeRepair(reply));
    const after = passes(reply);
    const effect: Effect = before ? (after ? "was fine" : "broken") : after ? "saved" : "still fails";
    const [first] = reply.attempts;
    const rules = new Set<RuleId | "cut" | "empty" | "refused">(
      (first?.findings ?? []).filter(isError).map(({ rule }) => rule),
    );
    if (first?.problem && first.problem !== "error") rules.add(first.problem);
    return { reply, effect, rules: [...rules] };
  });
}

function repairTable(scores: Scores): string {
  const repairs = repairsOf(scores);
  if (repairs.length === 0) return "No reply needed a repair.";
  const effects: Effect[] = ["saved", "still fails", "was fine", "broken"];
  const count = (items: typeof repairs) =>
    effects.map((effect) => items.filter((item) => item.effect === effect).length);
  const rules = [...new Set(repairs.flatMap((repair) => repair.rules))].toSorted();
  const rows = rules.map((rule) => {
    const mine = repairs.filter((repair) => repair.rules.includes(rule));
    return [`\`${rule}\``, mine.length, ...count(mine)];
  });
  return table(
    ["What stopped the first attempt", "Replies", "Saved", "Still fails", "Was fine already", "Broken by the repair"],
    [...rows, ["**Any of them**", repairs.length, ...count(repairs)]],
  );
}

const findingsOf = (reply: Scored) => {
  const { now } = contextOf(reply.item);
  // What `reply` compares with too: the conversation, and the day when it is known.
  const known = [...messagesOf(reply.item).map(({ content }) => content), now?.toISOString().slice(0, 10) ?? ""];
  const input = known.join("\n");
  return createLayer(layerOptionsOf(reply.item)).check(reply.text, { ...contextOf(reply.item), input });
};

/** The layer's own rules, run on both sides. In `auto` they only see a mix, so they are kept to the appointments. */
function ruleTable(scores: Scores): string {
  const { plain, layer } = split(scores);
  const inGroup = (replies: Scored[]) => replies.filter(({ item }) => groupOf(item) === "appointments");
  const counts = [plain, layer].map((side) => {
    const rules = inGroup(side).flatMap((reply) => [
      ...new Set(findingsOf(reply).map(({ rule, severity }) => `${rule}|${severity}`)),
    ]);
    const count = new Map<string, number>();
    for (const rule of rules) count.set(rule, (count.get(rule) ?? 0) + 1);
    return count;
  });
  const rules = [...new Set(counts.flatMap((count) => [...count.keys()]))].toSorted();
  if (rules.length === 0) return "No rule found anything.";
  return table(
    ["Rule", "Severity", "Replies without the layer", "Replies with it"],
    rules.map((key) => {
      const [rule = "", severity = ""] = key.split("|");
      return [`\`${rule}\``, severity, ...counts.map((count) => count.get(key) ?? 0)];
    }),
  );
}

/** Figures, times and days that nobody gave, in the appointments. */
export function inventedOf(scores: Scores) {
  const { plain, layer } = split(scores);
  const isInvented = ({ reasons }: Scored) => reasons.some(({ kind }) => kind === "invented");
  const inGroup = (replies: Scored[]) => replies.filter(({ item }) => groupOf(item) === "appointments");
  const warned = ({ attempts }: Scored) =>
    (attempts.at(-1)?.findings ?? []).some(({ rule }) => rule.startsWith("ungrounded-"));
  const mine = inGroup(layer);
  const delivered = mine.filter(isInvented);
  return {
    replies: mine.length,
    plain: inGroup(plain).filter(isInvented).length,
    layer: delivered.length,
    warned: delivered.filter(warned).length,
    falseAlarms: mine.filter((reply) => reply.ok && !isInvented(reply) && warned(reply)).length,
  };
}

const total = (attempts: SavedAttempt[]): Tokens | null => {
  const tokens = attempts.map((attempt) => attempt.tokens);
  if (tokens.some((used) => used === null)) return null;
  const known = tokens.filter((used) => used !== null);
  return { input: sum(known.map(({ input }) => input)), output: sum(known.map(({ output }) => output)) };
};

export function costFigures(scores: Scores, price: Run["price"], group?: Group) {
  const of = (replies: Scored[]) => {
    const mine = group ? replies.filter(({ item }) => groupOf(item) === group) : replies;
    const tokens = mine.map(({ attempts }) => total(attempts)).filter((used) => used !== null);
    const mean = (key: keyof Tokens) =>
      tokens.length === 0 ? 0 : sum(tokens.map((used) => used[key])) / tokens.length;
    const used = { input: mean("input"), output: mean("output") };
    return {
      latencyMs: median(mine.map(({ attempts }) => sum(attempts.map(({ latencyMs }) => latencyMs)))) ?? 0,
      ...used,
      per1000: price ? 1000 * costOf(used, price) : null,
    };
  };
  const { plain, layer } = split(scores);
  return { plain: of(plain), layer: of(layer), repaired: of(layer.filter(({ attempts }) => attempts.length > 1)) };
}

function costTable(scores: Scores, price: Run["price"]): string {
  const rows = GROUPS.flatMap(({ group, name }) => {
    const { plain, layer, repaired } = costFigures(scores, price, group);
    const row = (label: string, { latencyMs, input, output, per1000 }: typeof plain) => [
      label,
      `${(latencyMs / 1000).toFixed(2)} s`,
      Math.round(input),
      Math.round(output),
      ...(per1000 === null ? [] : [`$${per1000.toFixed(3)}`]),
    ];
    return [
      row(`${name}, without`, plain),
      row(`${name}, with`, layer),
      ...(repaired.input > 0 ? [row(`${name}, only the ones with a repair`, repaired)] : []),
    ];
  });
  const head = ["", "Median time", "Input tokens, mean", "Output tokens, mean"];
  return table(price ? [...head, "Per 1,000 replies"] : head, rows);
}

function failures(scores: Scores): string {
  const { plain, layer } = split(scores);
  const rows = scores.complete.flatMap(({ id }) =>
    [plain, layer].flatMap((side, i) => {
      const bad = side.filter((reply) => reply.id === id && !passes(reply));
      const [example] = bad;
      if (!example) return [];
      return [
        [id, i === 0 ? "without" : "with", `${bad.length} of 3`, short(reasonText(bad)), short(cell(example.text))],
      ];
    }),
  );
  return rows.length > 0 ? table(["Case", "Layer", "Failed", "Why", "One of the replies"], rows) : "None.";
}

/** The model, the instructions and the rules: two runs of the same model are two results. */
export const nameOf = ({ model, instructions, checks }: Pick<Run, "model" | "instructions" | "checks">) =>
  [model.split("/").at(-1) ?? model, instructions.name, ...(checks ? [checks.name] : [])].join(".");

/** One page for each run, written whole. */
export function pageOf(run: Run, cases: readonly Case[]): string {
  const scores = scoreRun(run, cases);
  const { better, worse } = changes(scores);
  const repairs = repairsOf(scores);
  const safeTexts = repairs.filter(({ reply }) => !reply.ok).length;
  const layerReplies = scores.complete.length * SEEDS.length;
  const invented = inventedOf(scores);
  const versions = Object.entries(run.versions).map(([name, version]) => `${name} ${version}`);
  return `# ${nameOf(run)}

Written by \`npm run eval:summary\` from [\`${nameOf(run)}.json\`](${nameOf(run)}.json), which has every reply. How it was measured is in [the evals](../evals/README.md), and what it means in [the summary](README.md).

- **Run:** ${run.date}, with ${versions.join(", ")}
- **Instructions of the layer:** \`${run.instructions.name}\`, with SHA-256 \`${run.instructions.sha256.slice(0, 12)}\`${run.checks ? `\n- **Rules of the layer:** \`${run.checks.name}\`, with SHA-256 of the code \`${run.checks.sha256.slice(0, 12)}\`` : ""}
- **Settings, the same in both conditions:** \`${JSON.stringify(run.settings)}\`
- **Compared:** ${scores.complete.length} of ${cases.length} cases, three tries each. **Failed calls:** ${scores.failedCalls}
${run.price ? `- **Price:** $${run.price.input} per million input tokens and $${run.price.output} per million output tokens, [read on ${run.price.readOn}](${run.price.source})\n` : ""}
## Score

${scoreTable(scores)}

"Before repairs" is the first attempt with the layer: what its instructions do alone.

## What got better

${better}

## What the layer broke

${worse}

## Repairs

${repairs.length} of ${layerReplies} replies with the layer did not pass its rules the first time (${percent(repairs.length, layerReplies)}), and ${safeTexts} ended in the safe text.

${repairTable(scores)}

A reply with two rules counts in both. "Was fine already" passed the scorer before and after, so its repair only cost time.

## The rules of the layer, on the appointments

${ruleTable(scores)}

## Invented figures, on the appointments

${table(
  ["", "Replies"],
  [
    ["Without the layer, with something invented", `${invented.plain} of ${invented.replies}`],
    ["With it, invented and sent to the person", `${invented.layer} of ${invented.replies}`],
    ["Of those, the ones that came with an `ungrounded-*` warning", `${invented.warned} of ${invented.layer}`],
    ["With it, nothing invented and a warning anyway", invented.falseAlarms],
  ],
)}

## Time${run.price ? ", tokens and cost" : " and tokens"}

${costTable(scores, run.price)}

## Every case that failed

${failures(scores)}
`;
}

/** The first table of results/README.md. */
export function headline(runs: readonly Run[], cases: readonly Case[]): string {
  const rows = runs.flatMap((run) => {
    const scores = scoreRun(run, cases);
    return GROUPS.map(({ group, name }) => {
      const { cases: of, replies, plain, first, layer } = figuresOf(scores, group);
      const cost = costFigures(scores, run.price, group);
      const extra = (cost.layer.latencyMs - cost.plain.latencyMs) / 1000;
      return [
        `[${run.model.split("/").at(-1)}](${nameOf(run)}.md)`,
        [run.instructions.name, ...(run.checks ? [run.checks.name] : [])].join(", "),
        name,
        `${plain.cases} of ${of}`,
        `**${layer.cases} of ${of}**`,
        `${plain.replies} of ${replies}`,
        first.replies,
        `**${layer.replies}**`,
        `${extra >= 0 ? "+" : ""}${extra.toFixed(2)} s`,
        cost.plain.per1000 === null || cost.layer.per1000 === null
          ? "free, local"
          : `$${cost.plain.per1000.toFixed(3)} → $${cost.layer.per1000.toFixed(3)}`,
      ];
    });
  });
  return table(
    [
      ...[
        "Model",
        "Instructions",
        "Group",
        "Cases, without",
        "Cases, with",
        "Replies, without",
        "With, before repairs",
        "With",
      ],
      ...["Extra time, median", "Cost per 1,000 replies"],
    ],
    rows,
  );
}

const START = "<!-- figures: npm run eval:summary -->";
const END = "<!-- end of figures -->";

/** Only what is between the marks changes. The rest of the page is written by hand. */
export function withFigures(page: string, figures: string): string {
  const [start, end] = [page.indexOf(START), page.indexOf(END)];
  if (start === -1 || end < start) throw new Error("results/README.md lost the marks around its figures");
  return `${page.slice(0, start)}${START}\n\n${figures}\n\n${page.slice(end)}`;
}
export const emptyPage = `# Results\n\n${START}\n\n${END}\n`;
