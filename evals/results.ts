// Where the runs are saved, and the pages that come from them.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { loadCases } from "./cases.ts";
import type { Run } from "./runner.ts";
import { emptyPage, headline, nameOf, pageOf, withFigures } from "./summary.ts";

export const RESULTS = new URL("../results/", import.meta.url);
const fileOf = (run: Pick<Run, "model" | "instructions" | "checks">, extension: string) =>
  new URL(`${nameOf(run)}.${extension}`, RESULTS);

export function loadRuns(): Run[] {
  if (!existsSync(RESULTS)) return [];
  return readdirSync(RESULTS)
    .filter((file) => file.endsWith(".json"))
    .map((file) => JSON.parse(readFileSync(new URL(file, RESULTS), "utf8")) as Run)
    .toSorted((a, b) => a.date.localeCompare(b.date) || nameOf(a).localeCompare(nameOf(b)));
}

/** The run to go on with, if there is one. It throws if it would mix replies that cannot be compared. */
export function earlierRun(runs: readonly Run[], run: Run): Run | undefined {
  const earlier = runs.find((other) => nameOf(other) === nameOf(run));
  if (!earlier) return undefined;
  if (earlier.instructions.sha256 !== run.instructions.sha256) {
    throw new Error(`${nameOf(run)} had other instructions. Give the new ones a name in evals/instructions.ts.`);
  }
  if (earlier.checks?.sha256 !== run.checks?.sha256) {
    throw new Error(`${nameOf(run)} had other rules. Give the new ones a name in evals/checks.ts.`);
  }
  const conditions = ({ settings, maxAttempts }: Run) => JSON.stringify([settings, maxAttempts]);
  if (conditions(earlier) !== conditions(run)) {
    throw new Error(`results/ has ${nameOf(run)} with other settings. Delete it to start again.`);
  }
  return earlier;
}

export function saveRun(run: Run) {
  mkdirSync(RESULTS, { recursive: true });
  writeFileSync(fileOf(run, "json"), `${JSON.stringify(run, null, 2)}\n`);
}

/** Each page with its content, without writing it. The tests compare them with the saved ones. */
export function pages(): { url: URL; text: string }[] {
  const [runs, cases] = [loadRuns(), loadCases()];
  const index = new URL("README.md", RESULTS);
  const current = existsSync(index) ? readFileSync(index, "utf8") : emptyPage;
  return [
    ...runs.map((run) => ({ url: fileOf(run, "md"), text: pageOf(run, cases) })),
    { url: index, text: withFigures(current, headline(runs, cases)) },
  ];
}

export function writePages() {
  for (const { url, text } of pages()) writeFileSync(url, text);
}
