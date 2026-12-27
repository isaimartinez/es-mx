import assert from "node:assert/strict";
import { test } from "node:test";
import { createLayer, type Finding } from "../src/index.ts";
import { cpuTime } from "./helpers.ts";

const layer = createLayer({ register: "usted" });
const short = (findings: Finding[], text: string) =>
  findings.map(({ rule, span }) => `${rule}: ${text.slice(span.start, span.end)}`);
const found = (text: string) => short(layer.check(text), text);

test("the example of docs/decisions.md", () => {
  const findings = layer.check("Vale, os confirmo la cita.");
  assert.deepEqual(findings[0], {
    rule: "spain-vale",
    severity: "error",
    span: { start: 0, end: 4 },
    message: "«Vale» para decir que sí es de España. En México se dice «de acuerdo», «claro» o «está bien».",
  });
  assert.deepEqual(findings[1]?.span, { start: 6, end: 8 });
  assert.equal(findings.length, 2);
});

test("a good reply has no findings", () => {
  assert.deepEqual(layer.check("Buenas tardes. Su cita quedó lista para el jueves a las 10:00. Lo esperamos."), []);
  assert.deepEqual(layer.check(""), []);
});

test("quoted text is skipped, with any kind of quote", () => {
  for (const quoted of ['"vale, os espero"', "“vale, os espero”", "«vale, os espero»", "'vale, os espero'"]) {
    assert.deepEqual(found(`Su mensaje dice ${quoted} y nada más.`), [], quoted);
  }
  assert.deepEqual(found('Dice "vale". Os espero.'), ["spain-vosotros: Os"]);
});

test("quotes around the whole reply are not a quotation", () => {
  assert.deepEqual(found('"Os confirmo la cita."'), ["spain-vosotros: Os"]);
  assert.deepEqual(found("«Os confirmo la cita.»"), ["spain-vosotros: Os"]);
});

test("a quote left open hides nothing, and an apostrophe is not a quote", () => {
  assert.deepEqual(found('Mide 5" y os espero.'), ["spain-vosotros: os"]);
  assert.deepEqual(found('Mide 5"\n\nOs espero. Mide 6".'), ["spain-vosotros: Os"]);
  assert.deepEqual(found("Pa'l jueves os espero pa' la cita."), ["spain-vosotros: os"]);
});

test("gaps and addresses are skipped, and the text of a link is not", () => {
  assert.deepEqual(found("Atentamente, [tu nombre]"), []);
  assert.deepEqual(found("Entre a https://example.com/login o escriba a tu@example.com."), []);
  assert.deepEqual(found("Vea [tu cita](https://example.com)."), ["register-tu-in-usted: tu"]);
});

test("spans are of the original text, also when its accents are in two pieces", () => {
  const text = "Mañana sí. ¿Podés venir? Os espero.".normalize("NFD");
  assert.notEqual(text, text.normalize("NFC"));
  assert.deepEqual(found(text), [`rioplatense-voseo: ${"Podés".normalize("NFD")}`, "spain-vosotros: Os"]);
  const emoji = "👨‍👩‍👧 Os espero.";
  assert.deepEqual(found(emoji), ["spain-vosotros: Os"]);
});

test("findings come in the order of the text", () => {
  const starts = layer.check("Che, ¿podés venir? Vale, os espero en tu ordenador.").map(({ span }) => span.start);
  assert.equal(starts.length, 6);
  assert.deepEqual(
    starts,
    starts.toSorted((a, b) => a - b),
  );
});

test("the same text gives the same findings twice", () => {
  const text = "Vale, os espero. ¿Podés? Son USD 600 el 5/6.";
  assert.deepEqual(layer.check(text), layer.check(text));
});

test("a long reply made to be slow is not slow", () => {
  const spent = cpuTime(() => {
    for (const piece of ["1.250.", "a.", "1", '"a ', "[", "Ana de la "]) layer.check(piece.repeat(6000), { facts: {} });
  });
  assert.ok(spent < 1500, `${spent} ms`);
});

test("an unknown register is an error, not a layer that finds nothing", () => {
  // @ts-expect-error: what plain JavaScript could pass
  assert.throws(() => createLayer({ register: "formal" }), /usted, tu, auto/);
});

test("the default register is auto", () => {
  const text = "Usted tiene cita. ¿Puedes venir?";
  assert.deepEqual(short(createLayer().check(text), text), ["register-mixed: Puedes"]);
});
