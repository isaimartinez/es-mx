// Every example of docs/rules.md has to behave as the table says, so the document cannot drift.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { rules } from "../src/check/engine.ts";
import { findingsOf } from "./helpers.ts";

type Row = { rule: string; severity: string; fails: string[]; passes: string[] };

const examples = (cell: string) => [...cell.matchAll(/"([^"]+)"/g)].map(([, text]) => text ?? "");

const rows: Row[] = readFileSync(new URL("../docs/rules.md", import.meta.url), "utf8")
  .split("\n")
  .filter((line) => /^\| `[a-z-]+`/.test(line))
  .map((line) => {
    const [, name = "", severity = "", fails = "", passes = ""] = line.split("|").map((cell) => cell.trim());
    return { rule: /`([a-z-]+)`/.exec(name)?.[1] ?? "", severity, fails: examples(fails), passes: examples(passes) };
  });

test("the document has the same 18 rules as the code", () => {
  assert.equal(rules.length, 18);
  assert.deepEqual(rows.map(({ rule }) => rule).toSorted(), rules.map(({ id }) => id).toSorted());
});

for (const rule of rules) {
  const row = rows.find((candidate) => candidate.rule === rule.id);
  assert.ok(row, `${rule.id} is not in docs/rules.md`);

  test(`${rule.id} finds the examples that should fail`, () => {
    assert.ok(row.fails.length >= 2);
    for (const text of row.fails) {
      const findings = findingsOf(rule.id, text);
      assert.ok(findings.length > 0, `nothing found in: ${text}`);
      assert.ok(
        findings.every(({ severity }) => severity === row.severity),
        text,
      );
    }
  });

  test(`${rule.id} accepts the examples that should pass`, () => {
    assert.ok(row.passes.length >= 2);
    for (const text of row.passes) assert.deepEqual(findingsOf(rule.id, text), [], text);
  });
}
