// What it asks when a person rules out a time, and when an hour can be in the morning or at night.
// All the messages are made up. Without another clock, now is Tuesday, March 9, 2027, at 10:00.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { NOW, read, timesOf, when } from "./understand-helpers.ts";

const asks = (table: readonly (readonly [text: string, reading: string, question: string])[], now = NOW) => {
  for (const [text, reading, question] of table) {
    test(`${text} -> ${reading} ${question}`, () => {
      const [time, ...others] = read(text, now).times;
      assert.ok(time, "nothing found");
      assert.deepEqual(others, []);
      assert.equal(`${when(time)}, ${time.confidence}`, reading);
      assert.equal(time.clarify ?? "", question);
    });
  }
};

const reads = (table: readonly (readonly [text: string, ...times: string[]])[]) => {
  for (const [text, ...times] of table) {
    test(`${text} -> ${times.join(" | ")}`, () => assert.deepEqual(timesOf(text), times));
  }
};

const THURSDAY = "2027-03-11, low";
const NOT_THURSDAY = "¿Entonces el jueves 11 de marzo no se puede?";

describe("a time that the person rules out keeps its days, and asks", () => {
  asks([
    ["el jueves no puedo", THURSDAY, NOT_THURSDAY],
    ["no puedo el jueves", THURSDAY, NOT_THURSDAY],
    ["No puedo ir a la cita del jueves", THURSDAY, NOT_THURSDAY],
    ["El jueves la verdad no voy a poder", THURSDAY, NOT_THURSDAY],
    ["El jueves tengo junta y no puedo ir", THURSDAY, NOT_THURSDAY],
    ["No me queda el jueves", THURSDAY, NOT_THURSDAY],
    ["El jueves se me complica", THURSDAY, NOT_THURSDAY],
    ["el jueves no", THURSDAY, NOT_THURSDAY],
    ["el jueves no, gracias", THURSDAY, NOT_THURSDAY],
    ["el jueves no gracias", THURSDAY, NOT_THURSDAY],
    ["el jueves tampoco", THURSDAY, NOT_THURSDAY],
    ["ni el jueves", THURSDAY, NOT_THURSDAY],
    ["Cualquier día menos el jueves", THURSDAY, NOT_THURSDAY],
    ["que no sea el jueves", THURSDAY, NOT_THURSDAY],
    [
      "el jueves a las 5 p.m. no puedo",
      "2027-03-11 17:00, low",
      "¿Entonces el jueves 11 de marzo, a las 5 de la tarde, no se puede?",
    ],
    ["a las 5 no puedo", "2027-03-09 17:00, low", "¿Entonces a las 5 de la tarde no se puede?"],
    ["en la tarde no puedo", "2027-03-09 12:00 to 19:00, low", "¿Entonces en la tarde no se puede?"],
    [
      "el próximo jueves no puedo",
      THURSDAY,
      "¿Qué día es el que no se puede: el jueves 11 de marzo o el jueves 18 de marzo?",
    ],
    // When the days do not say it well, it repeats the words.
    ["Después del jueves no puedo", "from 2027-03-12, low", "¿Entonces «Después del jueves» no se puede?"],
    ["viernes 11 de marzo no puedo", THURSDAY, "¿Entonces «viernes 11 de marzo» no se puede?"],
    [
      "el jueves a las 12 de la noche no puedo",
      "2027-03-12 00:00, low",
      "¿Entonces «el jueves a las 12 de la noche» no se puede?",
    ],
    [
      "la próxima semana en la tarde no puedo",
      "2027-03-15 to 2027-03-21, low",
      "¿Entonces «la próxima semana en la tarde» no se puede?",
    ],
    ["el 31 de febrero no puedo", "no date, low", "«el 31 de febrero» no es una fecha que exista. ¿Qué día sería?"],
  ]);
});

describe("only the time that it is about", () => {
  const thursday = "el jueves: 2027-03-11, low";
  const friday = "el viernes: 2027-03-12, high";
  reads([
    ["el jueves no puedo, pero el viernes sí", thursday, friday],
    ["el jueves no puedo pero el viernes sí", thursday, friday],
    ["el viernes sí y el jueves no", friday, thursday],
    ["no puedo el jueves y el viernes sí", thursday, friday],
    ["el jueves no puedo tiene algo el viernes?", thursday, friday],
    ["el jueves no, mejor el viernes", thursday, friday],
    ["el jueves la verdad no puedo tiene algo el viernes?", thursday, friday],
    ["el jueves no puedo el viernes a las 5 pm", thursday, "el viernes a las 5 pm: 2027-03-12 17:00, high"],
    ["el jueves no el viernes sí", thursday, friday],
    ["no puedo entonces el viernes", friday],
    ["no el jueves, el viernes", thursday, friday],
    ["no puedo ni el jueves ni el viernes", thursday, "el viernes: 2027-03-12, low"],
    ["el jueves y el viernes no puedo", thursday, "el viernes: 2027-03-12, low"],
    ["no puedo el jueves o el viernes", thursday, "el viernes: 2027-03-12, low"],
    ["el jueves no puedo en la mañana", thursday, "en la mañana: 2027-03-09 06:00 to 12:00, low"],
  ]);
});

describe("a no that does not rule out the time", () => {
  reads([
    ["¿no tiene algo el jueves?", "el jueves: 2027-03-11, high"],
    ["¿por qué no el jueves?", "el jueves: 2027-03-11, high"],
    ["porque no el jueves", "el jueves: 2027-03-11, high"],
    ["no, el jueves", "el jueves: 2027-03-11, high"],
    ["no, mejor el jueves", "el jueves: 2027-03-11, high"],
    ["no mejor el jueves", "el jueves: 2027-03-11, high"],
    ["¿no puedo ir el jueves?", "el jueves: 2027-03-11, high"],
    ["¿el jueves no?", "el jueves: 2027-03-11, high"],
    ["No se le olvide el jueves", "el jueves: 2027-03-11, high"],
    ["El jueves no hay problema", "El jueves: 2027-03-11, high"],
    ["No quiero cancelar la cita del jueves", "jueves: 2027-03-11, high"],
    ["No puedo más que el jueves", "el jueves: 2027-03-11, high"],
    ["Ayer pagué y no puedo entrar a la página", "Ayer: 2027-03-08, high"],
    ["Ayer fui y no puedo con el dolor", "Ayer: 2027-03-08, high"],
    ["mañana más o menos a las 5 pm", "mañana: 2027-03-10, high", "a las 5 pm: 2027-03-09 17:00, medium"],
  ]);
  asks([
    [
      "no puedo hasta el jueves",
      "2027-03-09 10:00 to 2027-03-11 24:00, medium",
      "¿Sería antes de que acabe el jueves 11 de marzo, o a partir de ese día?",
    ],
    [
      "No puedo desde el lunes",
      "from 2027-03-08, low",
      "¿Sería desde el lunes 8 de marzo que ya pasó, o a partir del lunes 15 de marzo?",
    ],
    ["No puedo dormir en la noche", "2027-03-09 19:00 to 24:00, medium", "¿Sería hoy, en la noche?"],
  ]);
});

describe("what the lists of negation miss, as docs/understand.md says", () => {
  reads([
    ["el jueves trabajo", "el jueves: 2027-03-11, high"],
    ["el jueves, el viernes no puedo", "el jueves: 2027-03-11, high", "el viernes: 2027-03-12, low"],
    ["si no puedo el jueves le aviso", "el jueves: 2027-03-11, low"],
  ]);
});

describe("an hour that can be in the morning or at night", () => {
  asks([
    ["a las 7", "2027-03-10 07:00, medium", "¿Sería mañana a las 7 de la mañana o hoy a las 7 de la noche?"],
    ["mañana a las 7", "2027-03-10 07:00, medium", "¿Sería mañana, a las 7 de la mañana o a las 7 de la noche?"],
    ["a las 6", "2027-03-09 18:00, medium", "¿Sería hoy a las 6 de la tarde o mañana a las 6 de la mañana?"],
    ["a las 11", "2027-03-09 11:00, medium", "¿Sería hoy, a las 11 de la mañana o a las 11 de la noche?"],
    [
      "después de las 7",
      "2027-03-10 07:00 to 24:00, medium",
      "¿Sería mañana a partir de las 7 de la mañana o hoy a partir de las 7 de la noche?",
    ],
    [
      "el jueves de 7 a 9",
      "2027-03-11 07:00 to 09:00, medium",
      "¿Sería el jueves 11 de marzo, de las 7 de la mañana a las 9 de la mañana o de las 7 de la noche a las 9 de la noche?",
    ],
    // Today at 9 in the morning already passed, and next Tuesday it did not.
    [
      "el martes a las 9",
      "2027-03-16 09:00, medium",
      "¿Sería hoy a las 9 de la noche, o el martes 16 de marzo a las 9 de la mañana o a las 9 de la noche?",
    ],
    ["el martes a las 8 am", "2027-03-16 08:00, medium", "¿Sería el martes 16 de marzo, a las 8 de la mañana?"],
    // Nobody means 5 in the morning, or 10 at night to 2 in the morning, without saying so.
    ["a las 5", "2027-03-09 17:00, medium", "¿Sería hoy, a las 5 de la tarde?"],
    ["el jueves a las 5", "2027-03-11 17:00, medium", "¿Sería el jueves 11 de marzo, a las 5 de la tarde?"],
    [
      "el jueves de 10 a 2",
      "2027-03-11 10:00 to 14:00, medium",
      "¿Sería el jueves 11 de marzo, de las 10 de la mañana a las 2 de la tarde?",
    ],
    // There is only one.
    ["hoy a las 7", "2027-03-09 19:00, high", ""],
    ["a las 7 de la noche", "2027-03-09 19:00, medium", "¿Sería hoy, a las 7 de la noche?"],
    ["a las 7 pm", "2027-03-09 19:00, medium", "¿Sería hoy, a las 7 de la noche?"],
    ["a las 12", "2027-03-09 12:00, medium", "¿Sería hoy, a las 12 del día?"],
    ["19:00", "2027-03-09 19:00, medium", "¿Sería hoy, a las 7 de la noche?"],
  ]);

  describe("at 20:00, when both already passed today", () => {
    asks(
      [
        ["a las 7", "2027-03-10 07:00, medium", "¿Sería mañana, a las 7 de la mañana o a las 7 de la noche?"],
        ["hoy a las 7", "2027-03-09 07:00, medium", "Esa hora de hoy ya pasó. ¿Qué día sería?"],
        ["a las 9", "2027-03-10 09:00, medium", "¿Sería mañana a las 9 de la mañana o hoy a las 9 de la noche?"],
      ],
      "2027-03-09T20:00-06:00",
    );
  });

  describe("near midnight", () => {
    // 23:30 in Mexico City, when it is already another day in UTC
    asks(
      [
        ["a las 7", "2027-03-10 07:00, medium", "¿Sería mañana, a las 7 de la mañana o a las 7 de la noche?"],
        ["a las 11", "2027-03-10 11:00, medium", "¿Sería mañana, a las 11 de la mañana o a las 11 de la noche?"],
      ],
      "2027-03-10T05:30:00Z",
    );
    asks(
      [["a las 11", "2027-03-10 11:00, medium", "¿Sería mañana a las 11 de la mañana o hoy a las 11 de la noche?"]],
      "2027-03-10T04:59:00Z",
    );
    asks(
      [["a las 7", "2027-03-10 07:00, medium", "¿Sería hoy, a las 7 de la mañana o a las 7 de la noche?"]],
      "2027-03-10T06:10:00Z",
    );
  });
});
