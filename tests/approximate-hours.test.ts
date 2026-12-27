// "Tipo 5", "a eso de las 5" and "17 hrs" next to a day, and the numbers after a day that nobody understood.
// All the messages are made up. Now is Tuesday, March 9, 2027, at 10:00.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { read, timesOf, when } from "./understand-helpers.ts";

// Written here and not imported, so that a word that disappears from the library is seen.
const BEFORE_HOUR = [
  ...["puedo", "podría", "llego", "llegaría", "paso", "pasaría", "voy", "sería", "nos vemos", "mejor", "pero", "mismo"],
];
const DURATION = ["sin", "con", "antes", "después", "seguidas", "diarias", "al día", "por día", "del día", "de ayuno"];
const COUNTED = ["estudios", "consultas", "adultos", "familiares", "cápsulas", "gotas", "dosis", "grados", "personas"];

const reads = (table: readonly (readonly [text: string, ...times: string[]])[]) => {
  for (const [text, ...times] of table) {
    test(`${text} -> ${times.length === 0 ? "nothing" : times.join(" | ")}`, () => {
      assert.deepEqual(timesOf(text), times);
    });
  }
};

/** Everything but the words: the reading, the confidence and the question. */
const meaning = (text: string) =>
  read(text).times.map((time) => ({ when: when(time), confidence: time.confidence, clarify: time.clarify }));

const sameAs = (model: string, expected: ReturnType<typeof meaning>, phrases: readonly string[]) => {
  test(`${model} is one date`, () => assert.deepEqual(meaning(model), expected));
  for (const phrase of phrases) {
    test(`${phrase} is read as "${model}"`, () => {
      assert.deepEqual(meaning(phrase), expected);
      // All of it is the time, with the words that say that it is not exact.
      assert.deepEqual(
        read(phrase).times.map(({ text }) => text),
        [phrase],
      );
    });
  }
};

describe("an approximate hour goes with its day", () => {
  sameAs(
    "el jueves como a las 5",
    [
      {
        when: "2027-03-11 17:00",
        confidence: "medium",
        clarify: "¿Sería el jueves 11 de marzo, a las 5 de la tarde?",
      },
    ],
    [
      ...["el jueves tipo 5", "el jueves tipo cinco", "el jueves, tipo 5", "el jueves tipo a las 5"],
      ...["el jueves a eso de las 5", "el jueves como a eso de las 5", "el jueves por ahí de las 5"],
      ...["el jueves por ahi de las 5", "el jueves por ahí a las 5", "el jueves como por ahí de las 5"],
      ...["el jueves eso de las 5", "el jueves pero tipo 5", "el jueves como tipo 5"],
      ...["el jueves alrededor de las 5", "el jueves cerca de las 5"],
      ...["el jueves más o menos a las 5", "el jueves aproximadamente a las 5"],
      ...["tipo 5 el jueves", "a eso de las 5 el jueves", "por ahí de las 5 del jueves"],
    ],
  );
  sameAs(
    "el jueves como a las 5 de la tarde",
    [{ when: "2027-03-11 17:00", confidence: "high", clarify: undefined }],
    [
      ...["el jueves tipo 5 de la tarde", "el jueves tipo 5 pm", "el jueves tipo 5pm", "el jueves tipo 5 p.m."],
      ...["el jueves a eso de las 5 de la tarde", "el jueves por ahí de las 5 pm", "el jueves en la tarde tipo 5"],
      ...[
        "el jueves tipo 5 en la tarde",
        "tipo 5 pm el jueves",
        "el jueves por ahí de 5 pm",
        "el jueves más o menos a las 5 pm",
      ],
    ],
  );
  sameAs(
    "el próximo jueves como a las 5",
    [
      {
        when: "2027-03-11 17:00",
        confidence: "medium",
        clarify: "¿Sería el jueves 11 de marzo o el jueves 18 de marzo, a las 5 de la tarde?",
      },
    ],
    ["el próximo jueves tipo 5", "el próximo jueves a eso de las 5"],
  );
  reads([
    ["mañana tipo 12", "mañana tipo 12: 2027-03-10 12:00, high"],
    ["mañana tipo 9", "mañana tipo 9: 2027-03-10 09:00, medium"],
    ["hoy tipo 8", "hoy tipo 8: 2027-03-09 20:00, high"],
    ["al rato tipo 5", "al rato tipo 5: 2027-03-09 17:00, high"],
    ["el 11 tipo 5 pm", "el 11 tipo 5 pm: 2027-03-11 17:00, high"],
    ["el jueves 11 tipo 5", "el jueves 11 tipo 5: 2027-03-11 17:00, medium"],
    ["el jueves tipo 5:30", "el jueves tipo 5:30: 2027-03-11 17:30, medium"],
    ["el jueves tipo 5 y media", "el jueves tipo 5 y media: 2027-03-11 17:30, medium"],
    ["mañana tipo cuarto para las 5", "mañana tipo cuarto para las 5: 2027-03-10 16:45, medium"],
    ["el jueves tipo 5 a 6", "el jueves tipo 5 a 6: 2027-03-11 17:00 to 18:00, medium"],
    ["mañana a eso de la una", "mañana a eso de la una: 2027-03-10 13:00, medium"],
    [
      "el jueves tipo 5 o el viernes tipo 6",
      "el jueves tipo 5: 2027-03-11 17:00, medium",
      "el viernes tipo 6: 2027-03-12 18:00, medium",
    ],
    ["¿Puedo pasar mañana tipo 5?", "mañana tipo 5: 2027-03-10 17:00, medium"],
    ["Llego tipo 5 el jueves", "tipo 5 el jueves: 2027-03-11 17:00, medium"],
    ["el jueves a eso de las 5 no puedo", "el jueves a eso de las 5: 2027-03-11 17:00, low"],
    ["el jueves más o menos a las 5 no puedo", "el jueves más o menos a las 5: 2027-03-11 17:00, low"],
    // No day: today, as "como a las 5"
    ["a eso de las 5", "a eso de las 5: 2027-03-09 17:00, medium"],
    ["por ahí de las 5", "por ahí de las 5: 2027-03-09 17:00, medium"],
    ["tipo 5 de la tarde", "tipo 5 de la tarde: 2027-03-09 17:00, medium"],
    ["tipo 5 pm", "tipo 5 pm: 2027-03-09 17:00, medium"],
  ]);
});

describe("17 hrs is an exact hour", () => {
  sameAs(
    "el jueves a las 17:00",
    [{ when: "2027-03-11 17:00", confidence: "high", clarify: undefined }],
    [
      ...["el jueves 17 hrs", "el jueves 17hrs", "el jueves 17 hrs.", "el jueves 17 hr", "el jueves 17 horas"],
      ...["el jueves 17h", "el jueves, 17 hrs", "17 hrs el jueves", "17 hrs del jueves", "el jueves tipo 17 hrs"],
      ...["el jueves a las 17 hrs", "el jueves las 17 hrs", "el jueves 17 hrs de la tarde"],
    ],
  );
  reads([
    ["17 hrs", "17 hrs: 2027-03-09 17:00, medium"],
    ["el jueves 11, 17 hrs", "el jueves 11, 17 hrs: 2027-03-11 17:00, high"],
    ["el 11 13 hrs", "el 11 13 hrs: 2027-03-11 13:00, high"],
    ["17 hrs de mañana", "17 hrs de mañana: 2027-03-10 17:00, high"],
    ["mañana 23 hrs", "mañana 23 hrs: 2027-03-10 23:00, high"],
    // How long, and not when
    ["hace 17 hrs"],
    ["cada 14 hrs"],
    ["ayuno de 14 horas"],
    ["ayuno de 14 hrs"],
    ["14 hrs de ayuno"],
    ["14 hrs sin comer"],
    ["Dormí 14 hrs"],
    ["14 horas"],
    ["Abren las 24 horas"],
    ["24 hrs"],
    ["mañana con 14 hrs de ayuno", "mañana: 2027-03-10, high"],
  ]);

  test("each word that says how long", () => {
    for (const word of DURATION) assert.deepEqual(timesOf(`14 hrs ${word}`), [], word);
  });
});

describe("a number after a day that was not understood lowers the confidence, and asks for the hour", () => {
  const ASKS = "¿Como a qué hora sería?";
  const cases: readonly (readonly [text: string, reading: string])[] = [
    ["mañana 5", "mañana: 2027-03-10, medium"],
    ["mañana cinco", "mañana: 2027-03-10, medium"],
    ["el jueves, 5", "el jueves: 2027-03-11, medium"],
    ["el jueves como 5", "el jueves: 2027-03-11, medium"],
    ["el jueves por ahí 5", "el jueves: 2027-03-11, medium"],
    ["el jueves sobre las 5", "el jueves: 2027-03-11, medium"],
    ["el jueves hacia las 5", "el jueves: 2027-03-11, medium"],
    ["el jueves a las 25", "el jueves: 2027-03-11, medium"],
    ["el jueves tipo 17", "el jueves: 2027-03-11, medium"],
    ["el jueves puedo tipo 5", "el jueves: 2027-03-11, medium"],
    ["mañana puedo de 4 a 6", "mañana: 2027-03-10, medium"],
    ["el jueves 9 hrs", "el jueves: 2027-03-11, medium"],
    ["el jueves 12 hrs", "el jueves: 2027-03-11, medium"],
    ["el jueves 5hrs", "el jueves: 2027-03-11, medium"],
    ["el jueves 14 hrs de ayuno", "el jueves: 2027-03-11, medium"],
    ["mañana tipo 0", "mañana: 2027-03-10, medium"],
    ["mañana casi las 5", "mañana: 2027-03-10, medium"],
    ["mañana puedo desde 5", "mañana: 2027-03-10, medium"],
    ["mañana puedo entre 4 y 6", "mañana: 2027-03-10, medium"],
    ["el jueves 2 horas", "el jueves: 2027-03-11, medium"],
    ["el jueves 1730", "el jueves: 2027-03-11, medium"],
    ["mañana 5.30", "mañana: 2027-03-10, medium"],
    ["el jueves 11 y media", "el jueves: 2027-03-11, medium"],
    ["el jueves 11 o 12", "el jueves 11: 2027-03-11, medium"],
    ["el jueves 11, 5", "el jueves 11: 2027-03-11, medium"],
    ["el jueves en la tarde, 5", "el jueves en la tarde: 2027-03-11 12:00 to 19:00, medium"],
    ["mañana 5 por favor", "mañana: 2027-03-10, medium"],
  ];
  for (const [text, reading] of cases) {
    test(`${text} -> ${reading}`, () => {
      assert.deepEqual(timesOf(text), [reading]);
      assert.equal(read(text).times[0]?.clarify, ASKS);
    });
  }

  test("also after each word of its list", () => {
    for (const word of BEFORE_HOUR) assert.equal(read(`el jueves ${word} 5`).times[0]?.clarify, ASKS, word);
  });

  test("each word that can be before the hour, when the day comes after", () => {
    for (const word of BEFORE_HOUR) {
      assert.deepEqual(timesOf(`Yo ${word} tipo 5 el jueves`), ["tipo 5 el jueves: 2027-03-11 17:00, medium"], word);
    }
  });

  test("of many days, it asks for the day, as with an hour", () => {
    assert.deepEqual(timesOf("la próxima semana 5"), ["la próxima semana: 2027-03-15 to 2027-03-21, medium"]);
    assert.equal(read("la próxima semana 5").times[0]?.clarify, "¿Qué día sería?");
  });

  test("a day that already had a question keeps it", () => {
    const [time] = read("el martes, 5").times;
    assert.equal(time?.confidence, "medium");
    assert.equal(time?.clarify, "¿Sería hoy o el martes 16 de marzo?");
    assert.equal(read("el jueves no puedo, 5").times[0]?.confidence, "low");
  });
});

describe("numbers that are not an hour", () => {
  const thursday = "el jueves: 2027-03-11, high";
  reads([
    ["tipo 5 personas"],
    ["el jueves tipo 5 personas", thursday],
    ["el jueves como 5 personas", thursday],
    ["el jueves 5 personas", thursday],
    ["el jueves a las 5 personas", thursday],
    ["mañana 2 estudios", "mañana: 2027-03-10, high"],
    ["mañana 1/2 tableta", "mañana: 2027-03-10, high"],
    ["mañana 1.5 mg", "mañana: 2027-03-10, high"],
    ["mañana una consulta", "mañana: 2027-03-10, high"],
    ["el jueves y el 12", thursday, "el 12: 2027-03-12, low"],
    ["el jueves 5 pm, 3 por favor", "el jueves 5 pm: 2027-03-11 17:00, high"],
    ["mañana 500 mg", "mañana: 2027-03-10, high"],
    ["la cita de mañana 5 minutos antes", "mañana: 2027-03-10, high"],
    ["mañana 5%", "mañana: 2027-03-10, high"],
    ["el jueves somos 5", thursday],
    ["el jueves en el consultorio 5", thursday],
    ["el jueves llevo a mis hijos de 4 y 6", thursday],
    ["mañana\n5", "mañana: 2027-03-10, high"],
    // The day of the month
    ["el jueves 11", "el jueves 11: 2027-03-11, high"],
    ["el jueves 17", "el jueves 17: 2027-03-17, low"],
    ["el jueves 18", "el jueves 18: 2027-03-18, high"],
    ["el jueves 18, gracias", "el jueves 18: 2027-03-18, high"],
    // What passed has no hour to ask for.
    ["desde ayer 38 de fiebre", "desde ayer: from 2027-03-08, high"],
    // The words around "tipo"
    ["tipo de cambio"],
    ["¿A cómo está el tipo de cambio?"],
    ["El tipo de cambio está en 17"],
    ["el jueves tipo de cambio", thursday],
    ["el jueves tipo de cambio 17", thursday],
    ["Tengo diabetes tipo 2"],
    ["Tengo diabetes tipo 2, el jueves puedo", thursday],
    ["Tengo diabetes tipo 2 el jueves le explico", thursday],
    ["Tengo diabetes tipo 1 y 2, el jueves puedo", thursday],
    ["El jueves le digo si es diabetes tipo 2", "El jueves: 2027-03-11, high"],
    ["Diabetes de tipo 2, el jueves", thursday],
    // Alone it can be a kind of anything, so nothing says that it is an hour.
    ["tipo 5"],
    ["Tipo 2"],
  ]);

  test("each thing that can be counted", () => {
    for (const word of COUNTED) assert.deepEqual(timesOf(`mañana 5 ${word}`), ["mañana: 2027-03-10, high"], word);
  });

  test("the question for the 17 is the one about the day", () => {
    assert.equal(read("el jueves 17").times[0]?.clarify, "El 17 de marzo cae en miércoles. ¿Qué día sería?");
  });
});

describe("what is still missed, as docs/understand.md says", () => {
  const thursday = "el jueves: 2027-03-11, high";
  reads([
    ["el jueves puedo a las 5", thursday, "a las 5: 2027-03-09 17:00, medium"],
    ["el jueves tipo 5 o 6", "el jueves tipo 5: 2027-03-11 17:00, medium"],
    ["el jueves tipo mediodía", thursday],
    ["el jueves a eso del mediodía", thursday, "del mediodía: 2027-03-09 12:00 to 14:00, medium"],
    ["hoy en 2 horas", "hoy: 2027-03-09, medium"],
    ["Tengo diabetes, tipo 2, el jueves puedo", "tipo 2, el jueves: 2027-03-11 14:00, medium"],
    ["el jueves tipo 5 amigos", "el jueves tipo 5: 2027-03-11 17:00, medium"],
    ["mañana 2 cosas", "mañana: 2027-03-10, medium"],
    ["mañana traigo 500", "mañana: 2027-03-10, high"],
    ["el jueves, cita 5", thursday],
    ["mañana una", "mañana: 2027-03-10, high"],
  ]);
});
