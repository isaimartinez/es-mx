// Installs the package as anyone would, from its tarball and in an empty folder, and uses all of it.
// Plain JavaScript, because it also runs on Node 20, which cannot run TypeScript.
//
//   npm run check:package
//
// It downloads Anthropic's SDK from npm. No model is called: a local server and a mocked `fetch` answer.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const { devDependencies } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const folder = mkdtempSync(join(tmpdir(), "es-mx-package-"));
process.on("exit", () => rmSync(folder, { recursive: true, force: true }));

// `npm publish --dry-run` runs this too, and its option would reach the `npm pack` and `npm install` of here.
const env = { ...process.env, npm_config_dry_run: "false" };
/** @param {string} command @param {string[]} args @param {string} [cwd] */
const run = (command, args, cwd = folder) =>
  execFileSync(command, args, { cwd, env, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
/** Runs a module that prints something, in the folder where the package was installed. @param {string} code */
const node = (code) => run(process.execPath, ["--input-type=module", "--eval", code]).trim();
/** @param {string} what */
const passed = (what) => console.log(`ok  ${what}`);

// 1. What is in the tarball. Anything that is not on this list stops the check.
run("npm", ["pack", "--silent", "--pack-destination", folder], root);
const tarball = readdirSync(folder).find((file) => file.endsWith(".tgz")) ?? assert.fail("npm pack left no tarball");
const files = run("tar", ["-tzf", tarball]).trim().split("\n");
const allowed = /^package\/(?:package\.json|README\.md|LICENSE|dist\/(?:[a-z-]+\/)*[a-z-]+\.(?:js|d\.ts))$/;
assert.deepEqual(
  files.filter((file) => !allowed.test(file)),
  [],
  "files that should not be in the package",
);
for (const file of ["package.json", "README.md", "LICENSE", "dist/index.js", "dist/index.d.ts", "dist/cli.js"])
  assert.ok(files.includes(`package/${file}`), `${file} is missing`);
const contents = run("tar", ["-xzOf", tarball]);
for (const path of [root, homedir(), "/Users/", "/home/"])
  assert.ok(!contents.includes(path), `a path of this computer is in the package: ${path}`);
passed(`${tarball}: ${files.length} files, all expected`);

// 2. It installs with nothing else.
const install = ["install", "--no-audit", "--no-fund", "--silent"];
writeFileSync(join(folder, "package.json"), '{ "private": true, "type": "module" }\n');
run("npm", [...install, `./${tarball}`]);
const modules = readdirSync(join(folder, "node_modules"), { recursive: true, encoding: "utf8" })
  .filter((file) => /^(?:@[^/]+\/)?[^/@.][^/]*\/package\.json$/.test(file))
  .map((file) => file.replace("/package.json", ""));
assert.deepEqual(modules, ["@isaimartinez/es-mx"], "it brought other packages");
passed("installs with no dependencies");

// 3. The import, the command line and the example.
const rules = node(`
  import { createLayer } from "@isaimartinez/es-mx";
  console.log(createLayer().check("Vale, os confirmo la cita.").map(({ rule }) => rule).join());
`);
assert.equal(rules, "spain-vale,spain-vosotros");
passed("import");

const cli = spawnSync(join(folder, "node_modules/.bin/es-mx"), ["check", "Vale, os confirmo la cita."], {
  encoding: "utf8",
});
assert.equal(cli.status, 1, cli.stderr);
assert.match(cli.stdout, /2 errors, 0 warnings/);
passed("command line");

cpSync(join(root, "examples"), folder, { recursive: true });
assert.match(run(process.execPath, ["medical-office.mjs"]), /SCRIPTED[\s\S]*The second attempt passed/);
passed("example");

// 4. Both providers. The first one talks to a server in this computer that always says the same.
const local = node(`
  import { createServer } from "node:http";
  import { createLayer } from "@isaimartinez/es-mx";
  import { openaiCompatible } from "@isaimartinez/es-mx/providers/openai-compatible";
  const server = createServer((request, response) => {
    response.setHeader("content-type", "application/json");
    response.end(JSON.stringify({ choices: [{ message: { content: "Con gusto." }, finish_reason: "stop" }] }));
  }).listen(0, "127.0.0.1", async () => {
    const baseURL = "http://127.0.0.1:" + server.address().port + "/v1";
    const layer = createLayer({ provider: openaiCompatible({ baseURL, model: "none" }) });
    const { ok, text } = await layer.reply([{ role: "user", content: "Buenas tardes" }]);
    console.log(ok, text);
    server.close();
    server.closeAllConnections();
  });
`);
assert.equal(local, "true Con gusto.");
passed("@isaimartinez/es-mx/providers/openai-compatible");

const missing = node(`
  await import("@isaimartinez/es-mx/providers/anthropic").catch(({ code, message }) => console.log(code, message));
`);
assert.match(missing, /^ERR_MODULE_NOT_FOUND .*@anthropic-ai\/sdk/);
const sdk = "@anthropic-ai/sdk";
run("npm", [...install, `${sdk}@${devDependencies[sdk]}`]);
const claude = node(`
  import Anthropic from "@anthropic-ai/sdk";
  import { createLayer } from "@isaimartinez/es-mx";
  import { anthropic } from "@isaimartinez/es-mx/providers/anthropic";
  const answer = {
    id: "msg_test", type: "message", role: "assistant", model: "none", stop_reason: "end_turn",
    content: [{ type: "text", text: "Con gusto." }], usage: { input_tokens: 1, output_tokens: 1 },
  };
  const fetch = async () => new Response(JSON.stringify(answer), { headers: { "content-type": "application/json" } });
  const client = new Anthropic({ apiKey: "not-a-key", fetch });
  const layer = createLayer({ provider: anthropic({ model: "none", client }) });
  const { ok, text } = await layer.reply([{ role: "user", content: "Buenas tardes" }]);
  console.log(ok, text);
`);
assert.equal(claude, "true Con gusto.");
passed("@isaimartinez/es-mx/providers/anthropic, which asks for the SDK when it is missing");

// 5. The types, for someone who does not skip the ones of the libraries.
writeFileSync(
  join(folder, "types.ts"),
  `import { createLayer, type Finding, type Provider, restDays } from "@isaimartinez/es-mx";
import { openaiCompatible } from "@isaimartinez/es-mx/providers/openai-compatible";
const provider: Provider = openaiCompatible({ baseURL: "http://localhost:11434/v1", model: "none" });
export const findings: Finding[] = createLayer({ register: "usted", provider }).check("Hola");
export const first: string | undefined = restDays(2027).days[0]?.date;
// @ts-expect-error: if the types were not found, everything would be accepted.
createLayer({ register: "vos" });
`,
);
const tsc = join(root, "node_modules/typescript/bin/tsc");
const flags = ["--noEmit", "--strict", "--module", "nodenext", "--target", "es2023", "--types", ""];
run(process.execPath, [tsc, ...flags, "types.ts"]);
passed("types");

console.log(`The package works on Node ${process.versions.node}.`);
