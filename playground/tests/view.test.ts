import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { messages } from "../../src/data/messages.ts";
import { createLayer } from "../../src/index.ts";
import { fill, modulesFrom } from "../build.ts";
import { fromWall, toWall } from "../clock.ts";
import { examples, labels, results, rulesInEnglish } from "../text.ts";
import { checkView, exampleAfter, readingOf, sizeOf, understandView } from "../view.ts";

const NOW = fromWall("2027-03-09T10:00");
const file = (path: string) => readFileSync(fileURLToPath(new URL(`../${path}`, import.meta.url)), "utf8");
const marked = (text: string, view: { notes: { span: { start: number; end: number } }[] }) =>
  view.notes.map(({ span }) => text.slice(span.start, span.end));

test("the example that opens the page has errors and a warning", () => {
  const [text] = examples.check;
  const view = checkView(text, "auto", "es");
  assert.equal(view.title, "3 errores y 1 aviso");
  assert.deepEqual(marked(text, view), ["Vale", "os", "31 de febrero", "aparcar"]);
  assert.deepEqual(
    view.notes.map(({ mark }) => mark),
    ["error", "error", "error", "warning"],
  );
});

test("every example shows something", () => {
  for (const text of examples.check) assert.ok(checkView(text, "auto", "es").notes.length > 0, text);
  for (const text of examples.understand) assert.ok(understandView(text, NOW, "es").notes.length > 0, text);
});

test("no findings is not a promise that the text is right", () => {
  const view = checkView("Su cita quedó lista para el jueves.", "usted", "es");
  assert.equal(view.title, "Sin hallazgos");
  assert.match(view.detail ?? "", /no dice que el texto esté bien/);
  for (const say of Object.values(results))
    for (const words of [say.noFindings, say.noFindingsDetail])
      assert.doesNotMatch(words, /\b(?:correct[oa]?|perfect[oa]?|sin errores|no mistakes)\b/i);
});

test("the title counts each kind", () => {
  assert.equal(checkView("Puede aparcar en la entrada.", "auto", "es").title, "1 aviso, ningún error");
  assert.equal(checkView("Puede aparcar en la entrada.", "auto", "es").detail, results.es.warningsDetail);
  assert.equal(checkView("Os confirmo la cita.", "auto", "es").title, "1 error");
  assert.equal(checkView("Os confirmo la cita.", "auto", "es").detail, undefined);
  assert.equal(checkView("  \n", "auto", "es").title, "Todavía no hay texto");
});

test("the register changes what is reported", () => {
  const text = "Te esperamos el jueves.";
  assert.equal(checkView(text, "tu", "es").notes.length, 0);
  assert.deepEqual(marked(text, checkView(text, "usted", "es")), ["Te"]);
});

test("in English, each finding is explained and keeps its message in Spanish", () => {
  const [note] = checkView("Vale, queda agendado.", "auto", "en").notes;
  assert.deepEqual(note?.lines, [
    { text: rulesInEnglish["spain-vale"] },
    { text: messages["spain-vale"](), spanish: true },
  ]);
  assert.equal(note?.kind, "Error, rule spain-vale");
  assert.deepEqual(Object.keys(rulesInEnglish).sort(), Object.keys(messages).sort());
});

test("a date that does not exist is explained to the person, and not to the model", () => {
  const text = "Su cita es el 31 de febrero.";
  const forPeople = "«31 de febrero» no existe en el calendario. Revisa qué día debe ir.";
  for (const language of ["es", "en"] as const)
    assert.equal(checkView(text, "auto", language).notes[0]?.lines.at(-1)?.text, forPeople);
  // The library keeps its own message, which is the one that a repair needs.
  assert.match(createLayer().check(text)[0]?.message ?? "", /No inventes otra fecha/);
});

test("a reading says what was understood, and what to ask", () => {
  const text = examples.understand[0];
  const view = understandView(text, NOW, "es");
  assert.equal(view.title, "2 datos entendidos, 1 por confirmar");
  assert.deepEqual(marked(text, view), ["el próximo jueves a las 5", "500 varos"]);
  assert.deepEqual(view.notes[0]?.lines[0], { text: "Jueves 11 de marzo de 2027, a las 17:00" });
  assert.equal(
    view.notes[0]?.lines[1]?.text,
    "«¿Sería el jueves 11 de marzo o el jueves 18 de marzo, a las 5 de la tarde?»",
  );
  assert.deepEqual(view.notes[1]?.lines, [{ text: "500 pesos (MXN)" }]);
  assert.deepEqual(
    view.notes.map(({ mark }) => mark),
    ["warning", "clear"],
  );
  assert.equal(understandView("hola", NOW, "es").title, "Ningún dato entendido");
  assert.equal(understandView("", NOW, "es").title, "Todavía no hay texto");
});

test("an ID says that only its format was read", () => {
  const [note] = understandView("C.P. 06000", NOW, "es").notes;
  assert.deepEqual(note?.lines, [{ text: "Código postal: 06000" }, { text: results.es.onlyFormat }]);
});

test("the reference date changes the reading", () => {
  const read = (now: string) => understandView("el jueves", fromWall(now), "es").notes[0]?.lines[0]?.text;
  assert.equal(read("2027-03-09T10:00"), "Jueves 11 de marzo de 2027, todo el día");
  assert.equal(read("2027-03-16T10:00"), "Jueves 18 de marzo de 2027, todo el día");
});

for (const [phrase, start, end, es, en] of [
  [
    "one minute",
    "2027-03-11T17:00",
    "2027-03-11T17:01",
    "Jueves 11 de marzo de 2027, a las 17:00",
    "Thursday, March 11, 2027, at 17:00",
  ],
  [
    "an afternoon",
    "2027-03-11T12:00",
    "2027-03-11T19:00",
    "Jueves 11 de marzo de 2027, de 12:00 a 19:00",
    "Thursday, March 11, 2027, from 12:00 to 19:00",
  ],
  [
    "until midnight",
    "2027-03-09T19:00",
    "2027-03-10T00:00",
    "Martes 9 de marzo de 2027, de 19:00 a 24:00",
    "Tuesday, March 9, 2027, from 19:00 to 24:00",
  ],
  [
    "a day",
    "2027-03-11T00:00",
    "2027-03-12T00:00",
    "Jueves 11 de marzo de 2027, todo el día",
    "Thursday, March 11, 2027, all day",
  ],
  [
    "two days",
    "2027-03-13T00:00",
    "2027-03-15T00:00",
    "Del sábado 13 de marzo de 2027 al domingo 14 de marzo de 2027",
    "From Saturday, March 13, 2027 to Sunday, March 14, 2027",
  ],
  [
    "days with hours",
    "2027-03-09T10:00",
    "2027-03-12T00:00",
    "Del martes 9 de marzo de 2027, 10:00, al jueves 11 de marzo de 2027, 24:00",
    "From Tuesday, March 9, 2027, 10:00, to Thursday, March 11, 2027, 24:00",
  ],
  ["no end", "2027-03-11T00:00", null, "Desde el jueves 11 de marzo de 2027", "From Thursday, March 11, 2027 on"],
  ["no date", null, null, "Sin fecha", "No date"],
] as const)
  test(`a reading with ${phrase}`, () => {
    assert.equal(readingOf({ start, end }, "es"), es);
    assert.equal(readingOf({ start, end }, "en"), en);
  });

test("the clock is the one of Mexico City, wherever the person is", () => {
  assert.equal(toWall(new Date("2027-03-09T16:00:00Z")), "2027-03-09T10:00");
  assert.equal(fromWall("2027-03-09T10:00").toISOString(), "2027-03-09T16:00:00.000Z");
  // Mexico City had summer time until 2022.
  assert.equal(fromWall("2022-07-01T10:00").toISOString(), "2022-07-01T15:00:00.000Z");
  assert.equal(fromWall("2022-04-03T03:30").toISOString(), "2022-04-03T08:30:00.000Z");
});

test("the type gets smaller as the text grows", () => {
  assert.deepEqual(
    [110, 111, 320, 321].map((length) => sizeOf("a".repeat(length))),
    ["short", "medium", "medium", "long"],
  );
});

test("the examples go around", () => {
  const all = ["a", "b"] as const;
  assert.deepEqual([exampleAfter(all, "a"), exampleAfter(all, "b"), exampleAfter(all, "mine")], ["b", "a", "a"]);
});

test("the page comes with its Spanish in place", () => {
  const html = fill(file("index.html"), ["a.js"]);
  assert.match(html, /<title data-text="pageTitle">es-mx: lo que no suena a México<\/title>/);
  assert.match(html, /<link rel="modulepreload" href="a\.js" \/>/);
  assert.doesNotMatch(html, /data-text="\w+"[^>]*><|\{\{/);
  for (const [, label = ""] of file("index.html").matchAll(/data-(?:text|label)="(\w+)"/g))
    assert.ok(label in labels.en, label);
  assert.throws(() => fill('<p data-text="missing"></p>', []), /no "missing"/);
});

test("the build finds every module, and once", () => {
  const files: Record<string, string> = {
    "a/one.js": 'import { x,\n  y } from "../b/two.js";\nexport { z } from "./three.js";\n',
    "b/two.js": 'import "../a/three.js";\n',
    "a/three.js": 'import { one } from "./one.js";\n',
  };
  assert.deepEqual([...modulesFrom("a/one.js", (path) => files[path] ?? "")], ["a/one.js", "b/two.js", "a/three.js"]);
});
