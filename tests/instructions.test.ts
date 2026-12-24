import assert from "node:assert/strict";
import { test } from "node:test";
import { buildInstructions, type InstructionOptions } from "../src/reply/instructions.ts";

const build = (options: Partial<InstructionOptions> = {}) =>
  buildInstructions({ register: "usted", timezone: "America/Mexico_City", currency: "MXN", ...options });

test("each option is in the instructions", () => {
  assert.match(build(), /Habla de usted, nunca de tú/);
  assert.match(build({ register: "tu" }), /Habla de tú, nunca de usted/);
  assert.match(build({ tone: "cordial" }), /^- El tono es cordial\.$/m);
  assert.match(build({ timezone: "America/Tijuana" }), /hora local de America\/Tijuana\./);
  assert.match(build(), /pesos mexicanos.*\$1,250\.50/);
  assert.match(build({ currency: "USD" }), /dólares.*USD 1,250\.50/);
});

test("without a tone or facts there is nothing about them", () => {
  assert.doesNotMatch(build(), /El tono|undefined|null/);
  for (const facts of [undefined, null]) assert.equal(build({ facts }), build());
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
