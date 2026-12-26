import assert from "node:assert/strict";
import { test } from "node:test";
import { spanishIn } from "../scripts/english-only.ts";

const linesOf = (file: string, text: string) => spanishIn(file, text).map(({ line }) => line);

test("Spanish in the prose of a document is found, with its line", () => {
  assert.deepEqual(spanishIn("docs/new.md", "# Title\n\nEsta regla busca palabras de España.\n"), [
    { line: 3, text: "Esta regla busca palabras de España." },
  ]);
  assert.deepEqual(linesOf("README.md", "Instala el paquete\n"), [1]);
  assert.deepEqual(linesOf(".github/workflows/ci.yml", "name: pruebas\n# Corre las pruebas\n"), [2]);
  assert.deepEqual(linesOf("package.json", '{ "description": "Una capa para el modelo" }'), [1]);
});

test("quoted phrases, inline code and what a command prints are not prose", () => {
  assert.deepEqual(linesOf("README.md", 'It reads "¿tiene algo el jueves?" and «mañana», and `el jueves`.'), []);
  assert.deepEqual(linesOf("README.md", "```text\nerror: «os» es de vosotros\n```\n"), []);
  // The rest of the code blocks is read.
  assert.deepEqual(linesOf("README.md", "```js\n// revisa la respuesta\n```\n"), [2]);
  // A quote that is not closed does not hide the next lines.
  assert.deepEqual(linesOf("README.md", 'An open " quote\nla respuesta del modelo\n'), [2]);
});

test("in code it reads the comments and the texts, and not the patterns or the names", () => {
  assert.deepEqual(linesOf("src/reply/new.ts", "const a = 1;\n// Llama al modelo\n"), [2]);
  assert.deepEqual(linesOf("src/reply/new.ts", "/**\n * Revisa la respuesta.\n */"), [2]);
  assert.deepEqual(linesOf("src/reply/new.ts", 'throw new Error("No hay respuesta del modelo");'), [1]);
  assert.deepEqual(linesOf("src/reply/new.ts", "throw new Error(`Falta el modelo`);"), [1]);
  assert.deepEqual(linesOf("src/reply/new.ts", '// "El jueves" is a day'), []);
  assert.deepEqual(linesOf("src/understand/new.ts", 'const las = "(?:el|la)\\\\s+jueves";'), []);
  assert.deepEqual(linesOf("src/understand/new.ts", "const DAY = /(?:el|este) jueves/u;"), []);
});

test("the folders with language data are the only ones left out", () => {
  const text = "// La cita del jueves";
  const data = ["src/data/new.ts", "tests/new.test.ts", "evals/cases/new.ts", "examples/medical-office.data.mjs"];
  for (const file of data) assert.deepEqual(linesOf(file, text), [], file);
  for (const file of ["src/data.ts", "src/check/new.ts", "evals/new.ts", "examples/medical-office.mjs"])
    assert.deepEqual(linesOf(file, text), [1], file);
});

test("names with no English version pass, and what is next to them does not", () => {
  assert.deepEqual(linesOf("docs/new.md", "Article 74 of the Ley Federal del Trabajo."), []);
  assert.deepEqual(linesOf("docs/new.md", "Article 74 of the Ley Federal del Trabajo, el artículo."), [1]);
});
