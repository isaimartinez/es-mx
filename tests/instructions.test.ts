import assert from "node:assert/strict";
import { test } from "node:test";
import { loadCases } from "../evals/cases.ts";
import { buildInstructions, type InstructionOptions } from "../src/reply/instructions.ts";
import { dayOf } from "../src/understand/calendar.ts";

const build = (options: Partial<InstructionOptions> = {}) =>
  buildInstructions({ register: "usted", timezone: "America/Mexico_City", currency: "MXN", ...options });

test("each option is in the instructions", () => {
  assert.match(build(), /Habla de usted, nunca de tú/);
  assert.match(build({ register: "tu" }), /Habla de tú, nunca de usted/);
  assert.match(build({ tone: "cordial" }), /^- El tono es cordial\.$/m);
  assert.match(build({ timezone: "America/Tijuana" }), /hora local de America\/Tijuana\./);
  assert.match(build(), /pesos mexicanos.*\$4,380\.50/);
  assert.match(build({ currency: "USD" }), /dólares.*USD 4,380\.50/);
});

test("there is no piece of a reply that a small model can paste, only words and one sample price", () => {
  const pronouns = { usted: ["su", "le", "tu", "te"], tu: ["tu", "te", "su", "le"] };
  const prices = { MXN: "$4,380.50", USD: "USD 4,380.50" };
  for (const register of ["usted", "tu"] as const) {
    for (const currency of ["MXN", "USD"] as const) {
      const text = build({ register, currency });
      const quoted = [...text.matchAll(/«([^»]*)»/g)].map(([, words]) => words);
      const words = ["ustedes", "vosotros", "vale", "coger", "podés"];
      assert.deepEqual(quoted, [...pronouns[register], ...words, prices[currency]]);
      assert.doesNotMatch(text.replace(prices[currency], ""), /\d/, "another figure, or a date");
      assert.doesNotMatch(text, /[¿?¡!]/, "a question already written");
    }
  }
});

test("the sample price is in no case of the evals", () => {
  for (const item of loadCases()) assert.doesNotMatch(JSON.stringify(item), /4,?380/, item.id);
});

test("a format that the person asks for wins, and it is said after the formats of the layer", () => {
  for (const currency of ["MXN", "USD"] as const) {
    const lines = build({ currency }).split("\n");
    const at = (pattern: RegExp) => lines.findIndex((line) => pattern.test(line));
    const wins = at(/piden .*formato.*aunque/);
    assert.ok(wins > at(/fecha.*mes con letra/), "after the dates");
    assert.ok(wins > at(/Los precios son/), "after the prices");
  }
});

test("without a tone or facts there is nothing about them", () => {
  assert.doesNotMatch(build(), /El tono|undefined|null/);
  for (const facts of [undefined, null]) assert.equal(build({ facts }), build());
});

test("now is said in Spanish, and without it there is nothing about today", () => {
  const today = dayOf({ year: 2027, month: 3, day: 9 });
  assert.match(
    build({ now: { today, minute: 600 } }),
    /^- Hoy es martes 9 de marzo de 2027 y son las 10 de la mañana\.$/m,
  );
  assert.match(
    build({ now: { today, minute: 785 } }),
    /^- Hoy es martes 9 de marzo de 2027 y es la 1:05 de la tarde\.$/m,
  );
  assert.doesNotMatch(build(), /Hoy es/);
});

test("the facts go last, as they are", () => {
  const facts = { openings: ["2027-03-11T10:00"], price: 600, note: 'dice "sí"' };
  const text = build({ facts });
  assert.ok(text.startsWith(build()));
  assert.deepEqual(JSON.parse(text.split("\n").at(-1) ?? ""), facts);
});

test("the same options give the same instructions", () => {
  assert.equal(build({ tone: "cordial", facts: { a: 1 } }), build({ tone: "cordial", facts: { a: 1 } }));
});
