// Builds the page in site/: the compiler writes the modules, and this adds the rest. No bundler.
//
//   node playground/build.ts
import { execFileSync } from "node:child_process";
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { posix } from "node:path";
import { fileURLToPath } from "node:url";
import { type Label, labels } from "./text.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
export const SITE = `${root}site`;

const escaped = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll('"', "&quot;");

/** Every module that this one needs, so that the browser asks for all of them at once. */
export function modulesFrom(entry: string, read: (path: string) => string, found = new Set<string>()): Set<string> {
  if (found.has(entry)) return found;
  found.add(entry);
  for (const [, path = ""] of read(entry).matchAll(/^(?:import|export)\b[^;"]*"(\.[^"]+)"/gm))
    modulesFrom(posix.join(posix.dirname(entry), path), read, found);
  return found;
}

/** The page comes with its Spanish in place. Without it, the first thing to see would be an empty page. */
export function fill(html: string, modules: Iterable<string>): string {
  const say = (label: string) => {
    const text = labels.es[label as Label];
    if (text === undefined) throw new Error(`playground/text.ts has no "${label}"`);
    return escaped(text);
  };
  const preload = [...modules].map((path) => `<link rel="modulepreload" href="${path}" />`).join("\n    ");
  return html
    .replace(/(data-text="(\w+)"[^>]*>)(?=<\/)/g, (_, tag: string, label: string) => tag + say(label))
    .replace(/data-label="(\w+)"/g, (found, label: string) => `${found} aria-label="${say(label)}"`)
    .replace(/\{\{(\w+)\}\}/g, (_, label: string) => say(label))
    .replace("<!-- modules -->", preload);
}

export function build() {
  rmSync(SITE, { recursive: true, force: true });
  execFileSync(process.execPath, [`${root}node_modules/typescript/bin/tsc`, "-p", `${root}playground/tsconfig.json`], {
    stdio: "inherit",
  });
  mkdirSync(`${SITE}/playground`, { recursive: true });
  for (const path of ["styles.css", "fonts"])
    cpSync(`${root}playground/${path}`, `${SITE}/playground/${path}`, { recursive: true });
  const modules = modulesFrom("playground/app.js", (path) => readFileSync(`${SITE}/${path}`, "utf8"));
  const html = readFileSync(`${root}playground/index.html`, "utf8");
  writeFileSync(`${SITE}/index.html`, fill(html, modules));
  return modules.size;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(`site/ is ready, with ${build()} modules.`);
