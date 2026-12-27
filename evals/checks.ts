// Which rules a run had. A rule with severity `error` repairs, so another version of them gives other replies.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";

export type Checks = {
  /** It goes in the name of the files, after the one of the instructions. */
  name: string;
  /** Of the code, so that a change in it without a new name is seen. */
  sha256: string;
};

/**
 * Change it when a rule changes, and the next run starts again. "weekdays" is the first with `date-wrong-weekday`,
 * in "exact-weekday" its message says what to write when the date is a known one, and in "whole-reply" it also
 * asks to copy the rest. "impossible-dates" adds `date-impossible`, and no model has run with it yet.
 */
const NAME = "impossible-dates";

const SRC = new URL("../src/", import.meta.url);

/** All of the library, because the rules also use its word lists, its calendar and its pipeline. */
export const libraryCode = (): Record<string, string> =>
  Object.fromEntries(
    readdirSync(SRC, { recursive: true, encoding: "utf8" })
      .filter((file) => file.endsWith(".ts"))
      .map((file) => [file.replaceAll("\\", "/"), readFileSync(new URL(file, SRC), "utf8")]),
  );

export const fingerprintOfCode = (files: Readonly<Record<string, string>>) =>
  createHash("sha256")
    .update(JSON.stringify(Object.entries(files).toSorted(([a], [b]) => (a < b ? -1 : 1))))
    .digest("hex");

export const currentChecks = (): Checks => ({ name: NAME, sha256: fingerprintOfCode(libraryCode()) });
