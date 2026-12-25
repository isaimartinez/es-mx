// Where the runs are saved, and the pages that come from them.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { loadCases } from "./cases.ts";
import type { Run } from "./runner.ts";
import { emptyPage, headline, nameOf, pageOf, withFigures } from "./summary.ts";

export const RESULTS = new URL("../results/", import.meta.url);
const fileOf = (run: Pick<Run, "model">, extension: string) => new URL(`${nameOf(run)}.${extension}`, RESULTS);

export function loadRuns(): Run[] {
  if (!existsSync(RESULTS)) return [];
  return readdirSync(RESULTS)
    .filter((file) => file.endsWith(".json"))
    .toSorted()
    .map((file) => JSON.parse(readFileSync(new URL(file, RESULTS), "utf8")) as Run);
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
