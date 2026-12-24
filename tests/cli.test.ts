import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("../src/cli.ts", import.meta.url));
const run = (...args: string[]) => {
  const { status, stdout, stderr } = spawnSync(process.execPath, [cli, ...args], { encoding: "utf8" });
  return { status, stdout, stderr };
};

test("a text with errors exits with 1 and says where they are", () => {
  const { status, stdout } = run("check", "Vale, os confirmo la cita.");
  assert.equal(status, 1);
  assert.match(stdout, /^1:1 {2}error {2}spain-vale {2}«Vale»/m);
  assert.match(stdout, /^1:7 {2}error {2}spain-vosotros {2}«os»/m);
  assert.match(stdout, /^2 errors, 0 warnings$/m);
});

test("a good text, or one with only warnings, exits with 0", () => {
  const good = run("check", "Su cita quedó lista.");
  assert.deepEqual([good.status, good.stdout], [0, "0 errors, 0 warnings\n"]);
  const warning = run("check", "Abra el enlace en su ordenador.");
  assert.equal(warning.status, 0);
  assert.match(warning.stdout, /^0 errors, 1 warning$/m);
});

test("--file reads a file, with the line of each finding", (t) => {
  const folder = mkdtempSync(join(tmpdir(), "es-mx-"));
  t.after(() => rmSync(folder, { recursive: true }));
  const file = join(folder, "reply.txt");
  writeFileSync(file, "Buenas tardes.\n¿Podés venir?\n");
  const { status, stdout } = run("check", "--file", file);
  assert.equal(status, 1);
  assert.match(stdout, /^2:2 {2}error {2}rioplatense-voseo/m);
});

test("--register sets the register", () => {
  const text = "¿Puedes venir?";
  assert.equal(run("check", text).status, 0);
  assert.equal(run("check", text, "--register", "usted").status, 1);
  assert.equal(run("check", text, "--register", "tu").status, 0);
});

test("what cannot run exits with 2 and explains it", () => {
  const cases: [args: string[], message: RegExp][] = [
    [[], /no command/],
    [["revisa", "hola"], /Unknown command: revisa/],
    [["check"], /no text/],
    [["check", "  "], /no text/],
    [["check", "hola", "mundo"], /inside quotes/],
    [["check", "hola", "--file", "x.txt"], /not both/],
    [["check", "--file", "does-not-exist.txt"], /ENOENT/],
    [["check", "hola", "--register", "formal"], /register must be one of/],
    [["check", "hola", "--nope"], /nope/],
  ];
  for (const [args, message] of cases) {
    const { status, stdout, stderr } = run(...args);
    assert.equal(status, 2, args.join(" "));
    assert.equal(stdout, "");
    assert.match(stderr, message);
  }
  assert.equal(run("--help").status, 0);
});
