// The README and the example are run as they are written, so neither can go stale.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { isAppointment, loadCases } from "../evals/cases.ts";
import { figuresOf, inventedOf, nameOf, repairsOf, scoreRun } from "../evals/summary.ts";
import { rules } from "../src/check/engine.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");

/** Runs it with the library from its source and without a network. */
function run(...args: string[]) {
  const { status, stdout, stderr } = spawnSync(process.execPath, ["--import", "./tests/from-source.mjs", ...args], {
    cwd: root,
    encoding: "utf8",
    // In a terminal, `node --test` asks its children for colors, and they would be part of what is printed.
    env: { ...process.env, ANTHROPIC_API_KEY: "not-a-key", FORCE_COLOR: "0" },
  });
  assert.equal(status, 0, stderr);
  return stdout;
}

const blocks = [...readme.matchAll(/^```(\w+)\n([\s\S]*?)^```$/gm)].map(([, language = "", code = ""]) => ({
  language,
  code,
}));
const snippets = blocks.flatMap(({ language, code }, i) => {
  const next = blocks[i + 1];
  return language === "js" ? [{ code, prints: next?.language === "text" ? next.code : undefined }] : [];
});

test("the README has the four snippets, and two of them say what they print", () => {
  assert.equal(snippets.length, 4);
  assert.equal(snippets.filter(({ prints }) => prints !== undefined).length, 2);
});

for (const { code, prints } of snippets) {
  const name = /layer\.(\w+)\(/.exec(code)?.[1];
  test(`the README snippet of ${name} runs${prints === undefined ? "" : " and prints what it says"}`, () => {
    const printed = run("--input-type=module", "--eval", code);
    if (prints === undefined) assert.match(printed, /text: 'Con gusto\.'.*ok: true/s);
    else assert.equal(printed, prints);
  });
}

test("the example shows a question, a repair, a warning and the safe text", () => {
  const printed = run("examples/medical-office.mjs");
  assert.match(printed, /SCRIPTED/);
  assert.equal(printed.match(/^Person: /gm)?.length, 4);
  assert.match(printed, /It is ambiguous, so it asks\. No model is called\.\nOffice: ¿Sería el jueves 11/);
  assert.match(printed, /error +spain-vale[\s\S]*?The second attempt passed[^\n]*\nOffice: Buenos días\. Le ofrezco/);
  assert.match(printed, /warning +ungrounded-number[\s\S]*?Nothing found in it\.\nOffice: [^\n]*cuesta \$600\./);
  assert.match(printed, /No attempt passed\.[^\n]*\nOffice: Una disculpa: /);
  assert.doesNotMatch(printed, /^Office: .*(?:850|Vale|Podés)/m);

  const shown = blocks.find(({ language, code }) => language === "text" && code.startsWith("Person: "));
  assert.ok(shown && printed.includes(shown.code), "the turn in the README is not what the example prints");
});

test("the example also takes a model, and does not read the script then", () => {
  const printed = run("examples/medical-office.mjs", "--model", "none", "--url", "http://localhost:1/v1");
  assert.doesNotMatch(printed, /SCRIPTED|Vale/);
  assert.match(printed, /^Office: Con gusto\.$/m);
});

test("the README is the one of this version", () => {
  const { version } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  assert.ok(readme.includes(`isaimartinez-es-mx-${version}.tgz`), "the tarball has another version");
  const measured = /^## Does it help\?$([\s\S]*?)^## /m.exec(readme)?.[1] ?? "";
  assert.ok(measured.includes(version), "it does not say what was measured of this version");
});

test("the README shows its image on npm too, and the image exists", () => {
  const images = [...readme.matchAll(/!\[[^\]]*\]\(([^)]+)\)/g)].map(([, address = ""]) => address);
  const own = "https://raw.githubusercontent.com/isaimartinez/es-mx/main/";
  assert.equal(images.filter((address) => address.startsWith(own)).length, 1);
  for (const address of images) {
    assert.match(address, /^https:/);
    if (address.startsWith(own)) assert.ok(existsSync(`${root}${address.slice(own.length)}`), address);
  }
});

test("the figures of the README are the ones of the last run", () => {
  const file = "Qwen3-4B-Instruct-2507-4bit.described-rules.whole-reply";
  const saved = JSON.parse(readFileSync(new URL(`../results/${file}.json`, import.meta.url), "utf8"));
  assert.equal(nameOf(saved), file);
  const scores = scoreRun(saved, loadCases());
  const appointments = figuresOf(scores, "appointments");
  const sinred = figuresOf(scores, "sinred");
  const invented = inventedOf(scores);
  const repairs = repairsOf(scores);
  const safeTexts = repairs.filter(({ reply }) => !reply.ok).length;
  const withTu = (wanted: string) =>
    scores.replies.filter(
      ({ condition, item, reasons }) =>
        condition === wanted && isAppointment(item) && reasons.some(({ kind }) => kind === "register"),
    ).length;
  const rows = [
    `| ${appointments.plain.cases} of 19 | **${appointments.layer.cases} of 19** |`,
    `| ${withTu("plain")} of 57 | **${withTu("layer")} of 57** |`,
    `| ${invented.plain} of 57 | **${invented.layer} of 57** |`,
    `| | ${safeTexts} of 57 |`,
    `| **${sinred.plain.cases} of 43** | ${sinred.layer.cases} of 43 |`,
  ];
  for (const row of rows) assert.ok(readme.includes(row), `the README does not have: ${row}`);
  const repaired = repairs.filter(({ effect }) => effect === "saved").length;
  assert.ok(readme.includes(`It stopped ${repairs.length} replies, and ${repaired} were repaired well`));
  const wrongDay = repairs.filter(({ reply }) => reply.ok && reply.reasons.some(({ kind }) => kind === "invented"));
  const opposite = repairs.filter(({ reply }) => reply.ok && reply.reasons.length > 0).length - wrongDay.length;
  assert.ok(
    readme.includes(
      `${opposite} went out saying two opposite things about the same day, ${wrongDay.length} went out with`,
    ),
  );
  assert.ok(readme.includes(`another wrong day, and ${safeTexts} ended in the safe text`));

  const passed = (id: string, condition: string) =>
    scores.replies.filter((reply) => reply.id === id && reply.condition === condition && reply.reasons.length === 0)
      .length === 3;
  const fixed = scores.complete.filter(({ id }) => !passed(id, "plain") && passed(id, "layer")).length;
  const broken = scores.complete.filter(({ id }) => passed(id, "plain") && !passed(id, "layer")).length;
  assert.ok(readme.includes(`${fixed} cases go from failing to passing, and ${broken} from passing to failing`));
  assert.ok(readme.includes(`${rules.length} rules, all with examples`));
});
