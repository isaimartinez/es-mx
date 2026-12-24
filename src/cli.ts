#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";

import { createLayer, type Finding, type Register } from "./index.ts";

const USAGE = `Usage:
  es-mx check "texto"
  es-mx check --file reply.txt

Options:
  --file <path>        Read the text from a file
  --register <name>    usted, tu or auto (default: auto)
  --help               Show this

Exit code: 0 with no errors (there can be warnings), 1 with at least one error, 2 if it could not run.`;

class UsageError extends Error {}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

function report(text: string, findings: Finding[]): string {
  const lines = findings.map(({ rule, severity, span, message }) => {
    const before = text.slice(0, span.start).split("\n");
    const position = `${before.length}:${(before.at(-1)?.length ?? 0) + 1}`;
    return `${position}  ${severity}  ${rule}  ${message}`;
  });
  const errors = findings.filter(({ severity }) => severity === "error").length;
  return [...lines, `${plural(errors, "error")}, ${plural(findings.length - errors, "warning")}`].join("\n");
}

function readText(file: string | undefined, words: string[]): string {
  if (file !== undefined && words.length > 0) throw new UsageError("Give a text or --file, not both.");
  if (words.length > 1) throw new UsageError("Put the text inside quotes.");
  const text = file === undefined ? words[0] : readFileSync(file, "utf8");
  if (text === undefined || text.trim() === "") throw new UsageError("There is no text to check.");
  return text;
}

function run(args: string[]): number {
  const { values, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      file: { type: "string" },
      register: { type: "string", default: "auto" },
      help: { type: "boolean", short: "h", default: false },
    },
  });
  if (values.help) {
    console.log(USAGE);
    return 0;
  }
  const [command, ...words] = positionals;
  if (command !== "check") throw new UsageError(command ? `Unknown command: ${command}` : "There is no command.");

  const text = readText(values.file, words);
  // createLayer rejects a register that does not exist.
  const findings = createLayer({ register: values.register as Register }).check(text);
  console.log(report(text, findings));
  return findings.some(({ severity }) => severity === "error") ? 1 : 0;
}

try {
  process.exitCode = run(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  if (error instanceof UsageError) console.error(`\n${USAGE}`);
  process.exitCode = 2;
}
