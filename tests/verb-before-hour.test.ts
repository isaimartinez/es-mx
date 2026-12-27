// "El jueves puedo a las 5": a day and its hour with a verb between them.
// All the messages are made up. Now is Tuesday, March 9, 2027, at 10:00.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { read, timesOf, when } from "./understand-helpers.ts";

const reads = (table: readonly (readonly [text: string, ...times: string[]])[]) => {
  for (const [text, ...times] of table) {
    test(`${text} -> ${times.join(" | ")}`, () => assert.deepEqual(timesOf(text), times));
  }
};

const meaning = (text: string) =>
  read(text).times.map((time) => ({ when: when(time), confidence: time.confidence, clarify: time.clarify }));

// Written here and not imported, so that a word that disappears from the library is seen.
const BETWEEN = [
  ...["puedo", "podría", "podemos", "podríamos", "puede", "pueden", "puedo ir", "puedo llegar", "puedo pasar"],
  ...["podría ser", "puedo estar", "puedo venir", "puedo asistir", "puedo acudir", "llego", "llegaría", "llegamos"],
  ...["paso", "pasaría", "pasamos", "voy", "vamos", "iría", "sería", "es", "que sea", "estoy", "estaría"],
  ...["tengo cita", "tengo una cita", "mi cita es", "la cita es", "tengo consulta", "tiene", "tienen", "tiene algo"],
  ...["hay", "habrá", "hay lugar", "hay espacio", "tendrá", "tendrán", "disponible", "libre", "me queda bien"],
  ...["nos queda", "me acomoda", "me conviene", "me gustaría", "quiero", "quisiera", "prefiero", "nos vemos"],
  ...["quedamos", "mejor", "sí", "sí puedo", "solo puedo", "yo puedo", "ya puedo", "nada más puedo"],
];

describe("a verb between a day and its hour does not split them", () => {
  for (const words of BETWEEN) {
    test(`el jueves ${words} a las 5`, () => {
      const text = `el jueves ${words} a las 5`;
      assert.deepEqual(meaning(text), meaning("el jueves a las 5"));
      assert.equal(read(text).times[0]?.text, text);
    });
  }

  reads([
    ["el jueves puedo a las 5 pm", "el jueves puedo a las 5 pm: 2027-03-11 17:00, high"],
    ["¿El jueves tiene algo a las 5?", "El jueves tiene algo a las 5: 2027-03-11 17:00, medium"],
    ["mañana llego como a las 5 pm", "mañana llego como a las 5 pm: 2027-03-10 17:00, high"],
    ["el jueves puedo, a las 5", "el jueves puedo, a las 5: 2027-03-11 17:00, medium"],
    ["el jueves puedo en la tarde", "el jueves puedo en la tarde: 2027-03-11 12:00 to 19:00, high"],
    ["el jueves puedo en la tarde a las 5", "el jueves puedo en la tarde a las 5: 2027-03-11 17:00, high"],
    ["el jueves en la tarde puedo a las 5", "el jueves en la tarde puedo a las 5: 2027-03-11 17:00, high"],
    ["el jueves puedo tipo 5", "el jueves puedo tipo 5: 2027-03-11 17:00, medium"],
    ["el jueves puedo 17 hrs", "el jueves puedo 17 hrs: 2027-03-11 17:00, high"],
    ["mañana puedo de 4 a 6", "mañana puedo de 4 a 6: 2027-03-10 16:00 to 18:00, medium"],
    ["la cita del jueves es a las 5", "jueves es a las 5: 2027-03-11 17:00, medium"],
    ["el 15 puedo a las 5 pm", "el 15 puedo a las 5 pm: 2027-03-15 17:00, high"],
    ["la próxima semana puedo a las 5", "la próxima semana puedo a las 5: 2027-03-15 to 2027-03-21, medium"],
    ["el 31 de febrero puedo a las 5", "el 31 de febrero puedo a las 5: no date, low"],
    // The hour first
    ["a las 5 puedo el jueves", "a las 5 puedo el jueves: 2027-03-11 17:00, medium"],
    ["en la tarde puedo el jueves", "en la tarde puedo el jueves: 2027-03-11 12:00 to 19:00, high"],
    // Each day with its own hour
    [
      "el jueves puedo a las 5 el viernes a las 6",
      "el jueves puedo a las 5: 2027-03-11 17:00, medium",
      "el viernes a las 6: 2027-03-12 18:00, medium",
    ],
    [
      "el jueves puedo a las 5 pm y el viernes puedo a las 6 pm",
      "el jueves puedo a las 5 pm: 2027-03-11 17:00, high",
      "el viernes puedo a las 6 pm: 2027-03-12 18:00, high",
    ],
  ]);
});

describe("with a no", () => {
  const notToday = "2027-03-09, low";
  const thursday = "el jueves: 2027-03-11, low";
  reads([
    ["hoy no puedo mañana puedo a las 5 pm", `hoy: ${notToday}`, "mañana puedo a las 5 pm: 2027-03-10 17:00, high"],
    ["hoy no puedo, mañana puedo a las 5 pm", `hoy: ${notToday}`, "mañana puedo a las 5 pm: 2027-03-10 17:00, high"],
    ["el jueves no puedo pero el viernes sí a las 5", thursday, "el viernes sí a las 5: 2027-03-12 17:00, medium"],
    ["no puedo el jueves el viernes puedo a las 5", thursday, "el viernes puedo a las 5: 2027-03-12 17:00, medium"],
    ["el jueves puedo a las 5 no", "el jueves puedo a las 5: 2027-03-11 17:00, low"],
    ["el jueves puedo pero a las 5 no", "el jueves puedo pero a las 5: 2027-03-11 17:00, low"],
    // The day is ruled out, so the hour is not of that day.
    ["no puedo el jueves, puedo a las 5", thursday, "a las 5: 2027-03-09 17:00, medium"],
    ["no puedo el jueves puedo a las 5", thursday, "a las 5: 2027-03-09 17:00, medium"],
    ["a las 5 puedo el jueves no", "a las 5: 2027-03-09 17:00, medium", thursday],
    ["el jueves no puedo a las 5", thursday, "a las 5: 2027-03-09 17:00, low"],
  ]);
});

describe("what does not go together", () => {
  const thursday = "el jueves: 2027-03-11, high";
  const five = "a las 5: 2027-03-09 17:00, medium";
  reads([
    ["a las 5 puedo, el jueves le confirmo", five, thursday],
    ["El jueves puedo. A las 5 le marco", "El jueves: 2027-03-11, high", "A las 5: 2027-03-09 17:00, medium"],
    ["¿El jueves puedo? a las 5 le marco", "El jueves: 2027-03-11, high", five],
    ["el jueves puedo o el viernes a las 5", thursday, "el viernes a las 5: 2027-03-12 17:00, medium"],
    ["mañana a las 5 puedo el jueves", "mañana a las 5: 2027-03-10 17:00, medium", thursday],
    [
      "el jueves a las 5 pm tengo cita en la noche",
      "el jueves a las 5 pm: 2027-03-11 17:00, high",
      "en la noche: 2027-03-09 19:00 to 24:00, medium",
    ],
    ["en la noche puedo a las 5", "en la noche: 2027-03-09 19:00 to 24:00, medium", five],
    // More than one day
    ["hasta el jueves puedo a las 5", "hasta el jueves: 2027-03-09 10:00 to 2027-03-11 24:00, medium", five],
    ["a partir del jueves puedo a las 5", "a partir del jueves: from 2027-03-11, high", five],
    // Words that are not in the list, as docs/understand.md says
    ["el jueves salgo a las 5", thursday, five],
    ["el jueves tengo junta a las 5", thursday, five],
  ]);
});
