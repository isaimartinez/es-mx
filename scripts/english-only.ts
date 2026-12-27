// The repository is in English, and Spanish is language data. This looks for Spanish anywhere else.
// The idea comes from the `english_only` gate of github.com/isaimartinez/sinred (MIT, same owner).
//
//   npm run english
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** Where Spanish is the data: word lists, test cases, saved replies and the lines of the example. */
export const DATA = [
  /^src\/data\//,
  /^tests\//,
  /^evals\/cases\//,
  /^results\//,
  /^examples\/[^/]+\.data\.mjs$/,
  /^playground\/text\.ts$/,
  /^playground\/tests\//,
];
/** Not written by hand, or not in a language: hashes, names of packages, typefaces and images. */
const SKIPPED = [...DATA, /^package-lock\.json$/, /\.(?:ttf|gif)$/];

/** Names that have no English version, and the one prompt outside the data that a model reads. */
const ALLOWED = [
  "Río de la Plata",
  "Ley Federal del Trabajo",
  "Plan Técnico Fundamental de Numeración",
  "Norma Técnica sobre Domicilios Geográficos",
  "Eres un asistente útil.",
  // The button that changes the language of the playground.
  ">Español<",
];

// Accents, and a few common words that English does not have. Spanish without any of them is not seen.
const SPANISH =
  /[áéíóúñ¿¡]|(?<![\p{L}\p{N}_])(?:el|los|las|del|una|para|por|que|con|su|sus|este|esta|como|pero|sin|hay|porque|cita|modelo|respuesta)(?![\p{L}\p{N}_])/iu;

const CODE = /\.(?:[cm]?[jt]s)$/;
// A comment, a template, a string or a regular expression, whichever starts first.
const TOKEN =
  /(?<comment>\/\/.*|\/\*[\s\S]*?\*\/)|(?<text>`(?:\\[\s\S]|\$\{[^}]*\}|[^`\\])*`|"(?:\\.|[^"\\\n])*")|(?<=[(=,:?&|!]\s*|return\s+|^\s*)\/(?![/*])(?:\\.|\[(?:\\.|[^\]\\\n])*\]|[^/\\\n[])+\/[a-z]*/gmu;

const blank = (text: string) => text.replace(/[^\n]/g, " ");
const withoutQuotes = (text: string) => text.replace(/"[^"\n]*"|«[^»\n]*»/g, blank);
/** The patterns of the rules are Spanish by nature. A text for people has spaces and no escapes. */
const isPattern = (text: string) => /\\|\(\?/.test(text) || !text.trim().includes(" ");

/** The same text with only what has to be in English, in the same lines. */
function prose(file: string, text: string): string {
  if (CODE.test(file)) {
    let kept = "";
    let end = 0;
    for (const { 0: found, index, groups } of text.matchAll(TOKEN)) {
      const keep = groups?.comment ? withoutQuotes(found) : groups?.text && !isPattern(found) ? found : blank(found);
      kept += blank(text.slice(end, index)) + keep;
      end = index + found.length;
    }
    return kept;
  }
  if (!file.endsWith(".md")) return text;
  // What a command prints, quoted phrases and inline code are examples. The rest of the code blocks is read.
  const withoutOutput = text.replace(/^```text\n[\s\S]*?^```$/gm, blank);
  return withoutQuotes(withoutOutput.replace(/(?<!`)`[^`\n]+`(?!`)/g, blank));
}

export type Found = { line: number; text: string };

export function spanishIn(file: string, text: string): Found[] {
  if (SKIPPED.some((pattern) => pattern.test(file))) return [];
  const known = ALLOWED.reduce((rest, name) => rest.replaceAll(name, blank(name)), text);
  const lines = text.split("\n");
  return prose(file, known)
    .split("\n")
    .flatMap((line, i) => (SPANISH.test(line) ? [{ line: i + 1, text: lines[i]?.trim() ?? "" }] : []));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const git = ["ls-files", "-z", "--cached", "--others", "--exclude-standard", "--deduplicate"];
  const files = execFileSync("git", git, { encoding: "utf8" }).split("\0").filter(Boolean);
  const found = files.flatMap((file) =>
    spanishIn(file, readFileSync(file, "utf8")).map(({ line, text }) => `${file}:${line}: ${text.slice(0, 160)}`),
  );
  if (found.length > 0) {
    console.error(
      `${found.join("\n")}\n\nSpanish outside the data folders. Put it in quotes, or move it to src/data/.`,
    );
    process.exitCode = 1;
  } else {
    console.log(`${files.length} files, and Spanish only where it is data.`);
  }
}
