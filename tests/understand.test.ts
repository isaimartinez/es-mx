import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { createLayer } from "../src/index.ts";
import { cpuTime } from "./helpers.ts";
import { NOW, read, when } from "./understand-helpers.ts";

const now = new Date(NOW);

test("the example of docs/decisions.md", () => {
  assert.deepEqual(createLayer().understand("¿tiene algo pa'l jueves en la tarde?", { now }), {
    times: [
      {
        text: "jueves en la tarde",
        span: { start: 17, end: 35 },
        start: "2027-03-11T12:00",
        end: "2027-03-11T19:00",
        confidence: "high",
      },
    ],
    money: [],
    ids: [],
  });
});

test("a message with everything", () => {
  const text = "Deposité $1,200, mi RFC es XAXX850315XX1 y mi cel 55 0000 1234. ¿Puedo ir el jueves a las 5?";
  const { times, money, ids } = read(text);
  assert.deepEqual(
    [...money, ...ids, ...times].map((found) => found.text),
    ["$1,200", "XAXX850315XX1", "55 0000 1234", "el jueves a las 5"],
  );
});

test("the digits of an ID or an amount are not a day", () => {
  const phone = read("Mi número es el 22 0000 1234");
  assert.deepEqual([phone.ids.length, phone.times], [1, []]);
  const dollars = read("El jueves 20 dólares");
  assert.deepEqual([dollars.money[0]?.amount, dollars.times[0]?.text], [20, "El jueves"]);
});

test("text that says nothing returns nothing", () => {
  for (const text of [
    "",
    "   ",
    "Hola, buenas tardes.",
    "Sí, claro, muchas gracias.",
    "¿Dónde están ubicados?",
    "Me duele la cabeza y tengo 3 hijos.",
    "Vea https://example.com/2027/03/11/06700?x=5500001234",
    "Escriba a cita5pm@example.com",
    "👍",
  ]) {
    assert.deepEqual(read(text), { times: [], money: [], ids: [] }, text);
  }
});

describe("positions", () => {
  const texts = [
    "👨‍👩‍👧 ¿Mañana a las 5 o el miércoles? Son 2 mil 500 o 50 dólares, C.P. 06700",
    "Después del jueves, a más tardar el día 20, le deposito $1,500 al 55 0000 1234",
  ];
  for (const text of [...texts, ...texts.map((text) => text.normalize("NFD"))]) {
    test(`are of the original text: ${text.slice(0, 30)}`, () => {
      const { times, money, ids } = read(text);
      assert.ok(times.length >= 2 && money.length >= 1 && ids.length === 1);
      for (const list of [times, money, ids]) {
        for (const { text: found, span } of list) assert.equal(text.slice(span.start, span.end), found);
        const starts = list.map(({ span }) => span.start);
        assert.deepEqual(
          starts,
          starts.toSorted((a, b) => a - b),
        );
      }
    });
  }
});

describe("docs/understand.md", () => {
  const examples = (cell: string) => [...cell.matchAll(/"([^"]+)"/g)].map(([, text]) => text ?? "");
  const rows = readFileSync(new URL("../docs/understand.md", import.meta.url), "utf8")
    .split("\n")
    .filter((line) => /^\| "/.test(line))
    .map((line) => line.split("|").map((cell) => cell.trim()));

  test("has its table", () => assert.ok(rows.length >= 30));

  for (const [, phrases = "", reading, confidence, question = ""] of rows) {
    for (const phrase of examples(phrases)) {
      test(`"${phrase}" is read as it says`, () => {
        const [time, ...others] = read(phrase).times;
        assert.ok(time, "nothing found");
        assert.deepEqual(others, []);
        assert.equal(when(time), reading);
        assert.equal(time.confidence, confidence);
        assert.equal(time.clarify ?? "", examples(question)[0] ?? "");
      });
    }
  }
});

describe("the questions", () => {
  const messages = [
    ...[
      "ahorita",
      "al rato",
      "el próximo jueves a las 5",
      "en quince días",
      "la quincena",
      "el puente",
      "a fin de mes",
    ],
    ...["31 de febrero", "viernes 11 de marzo", "hasta el jueves", "desde el lunes", "el jueves a las 12 de la noche"],
    ...["la próxima semana en la tarde", "el puente de mayo", "el día de las elecciones", "el 31 de abril", "a la 1"],
    ...[
      "mañana 15 de marzo",
      "el 5 de marzo",
      "el jueves después de las 5",
      "el jueves de 4 a 6",
      "2 mil 500",
      "06700",
    ],
    ...["1.500 dólares", "XAXX850230MDFXXX09", "XAXX850230XX1"],
    ...["a las 7", "mañana a las 7", "el jueves no puedo", "el próximo jueves no puedo", "al rato no puedo"],
  ];

  test("are there whenever the confidence is not high, and only then", () => {
    for (const text of [...messages, "mañana", "$500", "C.P. 06700"]) {
      const { times, money, ids } = read(text);
      const [found] = [...times, ...money, ...ids];
      assert.ok(found, text);
      assert.equal(found.clarify === undefined, found.confidence === "high", text);
    }
  });

  test("fit in any register, by the rules of check", () => {
    for (const text of messages) {
      const { times, money, ids } = read(text);
      const question = [...times, ...money, ...ids][0]?.clarify ?? "";
      assert.match(question, /\?$/, text);
      for (const register of ["usted", "tu"] as const) {
        // With the message, because "¿Serían 1,500 dólares?" is fine when the person said dollars.
        const findings = createLayer({ register }).check(question, { input: text });
        assert.deepEqual(
          findings.filter(({ rule }) => !rule.startsWith("ungrounded-")),
          [],
          question,
        );
      }
    }
  });

  test("say both days, and the hour", () => {
    assert.equal(
      read("el próximo jueves a las 5").times[0]?.clarify,
      "¿Sería el jueves 11 de marzo o el jueves 18 de marzo, a las 5 de la tarde?",
    );
  });
});

describe("the clock", () => {
  test("now is required, and has to be a date", () => {
    // @ts-expect-error: what plain JavaScript could pass
    assert.throws(() => createLayer().understand("mañana", {}), /now must be a valid Date/);
    assert.throws(() => createLayer().understand("mañana", { now: new Date("nope") }), /now must be a valid Date/);
  });

  test("a time zone that does not exist fails when the layer is created", () => {
    assert.throws(() => createLayer({ timezone: "America/Ciudad_Inventada" }), RangeError);
  });

  test("the time zone of the layer is the one that counts, and Mexico City is the default", () => {
    const midnight = { now: new Date("2027-03-10T06:30:00Z") };
    const today = (timezone?: string) =>
      createLayer(timezone === undefined ? {} : { timezone }).understand("hoy", midnight).times[0]?.start;
    assert.equal(today(), "2027-03-10T00:00");
    assert.equal(today("America/Mexico_City"), "2027-03-10T00:00");
    assert.equal(today("America/Tijuana"), "2027-03-09T00:00");
  });

  test("the same text and now give the same result, and now does not change", () => {
    const moment = new Date(NOW);
    const layer = createLayer();
    const text = "al rato o el jueves a las 5";
    assert.deepEqual(layer.understand(text, { now: moment }), layer.understand(text, { now: moment }));
    assert.equal(moment.getTime(), now.getTime());
  });
});

test("openings can be filtered with start and end, as strings", () => {
  const openings = ["2027-03-10T16:00", "2027-03-11T11:30", "2027-03-11T12:00", "2027-03-11T18:30", "2027-03-11T19:00"];
  const inside = (text: string) => {
    const [time] = read(text).times;
    return openings.filter((opening) => opening >= (time?.start ?? "") && opening < (time?.end ?? "9999"));
  };
  assert.deepEqual(inside("el jueves en la tarde"), ["2027-03-11T12:00", "2027-03-11T18:30"]);
  assert.deepEqual(inside("el jueves a las 6:30 pm"), ["2027-03-11T18:30"]);
  assert.deepEqual(inside("a partir del jueves"), openings.slice(1));
});

const notSlow = (pieces: readonly string[]) => {
  const spent = cpuTime(() => {
    for (const piece of pieces) read(piece.repeat(4000));
  });
  assert.ok(spent < 2000, `${spent} ms`);
};

test("a long message made to be slow is not slow", () => {
  notSlow([
    "1 ",
    "55 ",
    "mil ",
    "el jueves ",
    "de 4 a 6 ",
    "el ",
    "a ",
    "1.500",
    "XX",
    "manana, ",
    "5-",
    "el jueves no ",
    "no puedo ",
  ]);
});

test("a long message of approximate hours is not slow", () => {
  notSlow([
    "tipo ",
    "tipo 5 ",
    "por ahí de ",
    "más o menos ",
    "mañana puedo como a ",
    "17 hrs ",
    "el jueves puedo a las 5 ",
    "puedo mejor ",
  ]);
});
