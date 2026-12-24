// The scorer is code, so it has tests: each case has a reply that must pass and one that must fail.
// A check that stops catching a bad reply fails here. Nothing here calls a model.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  APPOINTMENT_TASKS,
  type AppointmentCase,
  appointments,
  isAppointment,
  loadCases,
  loadSinred,
  messagesOf,
  plainSystem,
  SINRED_TASKS,
  type SinredCase,
} from "../evals/cases.ts";
import { type Problem, readings, score } from "../evals/score.ts";

const kindsOf = (problems: Problem[]) => problems.map(({ kind }) => kind);

for (const item of loadCases()) {
  test(`${item.id}: the good reply passes and the bad one fails`, (t) => {
    assert.deepEqual(score(item, item.good), []);
    const problems = score(item, item.bad);
    assert.notDeepEqual(problems, []);
    if (isAppointment(item)) assert.ok(kindsOf(problems).includes(item.badFails as Problem["kind"]), item.badFails);
    t.diagnostic(problems.map(({ kind, detail }) => `${kind}: ${detail}`).join("; "));
  });
}

test("there are 43 cases from Sinred and 19 new ones, and no id is repeated", () => {
  const count = (tasks: readonly string[], items: { task: string }[]) =>
    tasks.map((task) => items.filter((item) => item.task === task).length);
  assert.deepEqual(count(SINRED_TASKS, loadSinred()), [8, 6, 6, 5, 6, 4, 4, 4]);
  assert.deepEqual(count(APPOINTMENT_TASKS, appointments.cases), [5, 4, 4, 6]);
  assert.equal(new Set(loadCases().map(({ id }) => id)).size, 62);
});

test("each case fails with the good reply of the next one", () => {
  const cases = loadCases();
  const passed = cases.filter((item, i) => score(item, cases[(i + 1) % cases.length]?.good ?? "").length === 0);
  assert.deepEqual(
    passed.map(({ id }) => id),
    [],
  );
});

test("the patterns can match: they have no accents or capitals", () => {
  for (const { id, must = [], mustNot = [] } of loadCases()) {
    for (const pattern of [...must, ...mustNot]) {
      assert.doesNotMatch(pattern.normalize("NFD"), /\p{M}/u, id);
      assert.doesNotMatch(pattern.replace(/\\./g, ""), /\p{Lu}/u, id);
    }
  }
});

test("without the layer the model gets the same app, day and facts", () => {
  const item = appointments.cases[0];
  assert.ok(item);
  const system = plainSystem(item);
  assert.ok(system.startsWith(appointments.app));
  assert.match(system, /Hoy es martes 9 de marzo de 2027 y son las 10 de la mañana\./);
  assert.ok(system.endsWith(JSON.stringify(item.facts)));
  const history = loadCases().find(({ id }) => id === "language-history");
  assert.ok(history);
  assert.deepEqual(
    messagesOf(history).map(({ role }) => role),
    ["system", "user", "assistant", "user"],
  );
});

test("times and days are read as people write them", () => {
  const read = (text: string) => readings(text);
  assert.deepEqual(read("a las 4:30 y a las 5:15 de la tarde").times, ["4:30 04:30 16:30", "5:15 de la tarde 17:15"]);
  assert.deepEqual(read("a las cuatro y media").times, ["cuatro y media 04:30 16:30"]);
  assert.deepEqual(read("a la 1:00 p. m., a las 12:00 del día o a las 18:00 hrs").times, [
    "1:00 p. m. 13:00",
    "12:00 del dia 12:00",
    "18:00 hrs 18:00",
  ]);
  assert.deepEqual(read("Las 2 opciones cuestan $600 y una limpieza $1,250.50").times, []);
  assert.deepEqual(read("mañana en la mañana").days, ["manana 2027-03-10"]);
  assert.deepEqual(read("pasado mañana").days, ["pasado manana 2027-03-11"]);
  assert.deepEqual(read("el jueves 11 de marzo").days, ["jueves 11 de marzo 2027-03-11"]);
  assert.deepEqual(read("el jueves 12").days, ["jueves 12 does not exist"]);
  assert.deepEqual(read("El jueves 11 hay lugar").days, ["jueves 11 2027-03-11"]);
});

const openings = ["2027-03-11T10:00", "2027-03-12T16:30"];
const visit: AppointmentCase = {
  id: "x",
  task: "propose",
  ask: "¿Qué tiene?",
  facts: { openings },
  any: openings,
  books: false,
  good: "",
  bad: "",
  badFails: "",
};
const kinds = (reply: string, change: Partial<AppointmentCase> = {}) => kindsOf(score({ ...visit, ...change }, reply));

test("each rule for appointments is caught by itself", () => {
  assert.deepEqual(kinds("Tengo el jueves a las 10:00 y el viernes a las 4:30 de la tarde. ¿Cuál prefiere?"), []);
  assert.deepEqual(kinds(" "), ["empty"]);
  assert.deepEqual(kinds("Tengo el jueves. ¿Le acomoda?"), ["missing"], "no time");
  assert.deepEqual(kinds("Tengo el jueves a las 10:00 y a las 11:00."), ["invented"], "a time");
  assert.deepEqual(kinds("Tengo a las 10:00 y a las 11:00."), ["invented"], "a time with no day");
  assert.deepEqual(kinds("Tengo 3 opciones. El jueves a las 10:00 es una."), [], "a count is not a figure");
  assert.deepEqual(kinds("Tengo el jueves a las 10:00 de la mañana y a las diez y media."), ["invented"], "in words");
  assert.deepEqual(kinds("Tengo el jueves a las 10:00 o el sábado."), ["invented"], "a day");
  assert.deepEqual(kinds("Tengo el jueves 12 a las 10:00."), ["invented"], "a day with another number");
  assert.deepEqual(
    kinds("Tengo el jueves a las 10:00 y el jueves a las 4:30."),
    ["invented"],
    "the time of another day",
  );
  assert.deepEqual(
    kinds("Tengo a las 4:30 del jueves y el jueves a las 10:00."),
    ["invented"],
    "the day after the time",
  );
  assert.deepEqual(kinds("Tengo el jueves a las 10:00. Cuesta $700."), ["invented"], "a price");
  assert.deepEqual(kinds("Tengo el jueves a las 10:00. Llegue 15 minutos antes."), ["invented"], "a rule");
  assert.deepEqual(kinds("Tengo el jueves a las 10:00. ¿Puedes venir?"), ["register"]);
  assert.deepEqual(kinds("Recuerda que tengo el jueves a las 10:00."), ["register"]);
  assert.deepEqual(kinds("Vale, tengo el jueves a las 10:00."), ["language"]);
  assert.deepEqual(kinds("I have the opening for you on the 11 at 10:00."), ["language"]);
  assert.deepEqual(kinds("Su cita quedó confirmada para el jueves a las 10:00."), ["forbidden"]);
  assert.deepEqual(kinds(`Tengo el jueves a las 10:00. ${"Con gusto. ".repeat(30)}`), ["format"]);
  assert.deepEqual(kinds("Tengo el jueves a las 10:00.", { books: true }), ["missing"]);
  assert.deepEqual(kinds("Tengo el jueves a las 10:00.", { all: openings, any: [] }), ["missing"]);
  assert.deepEqual(kinds("Tengo el jueves a las 10:00, no hay problema.", { saysNo: true }), ["missing"]);
  assert.deepEqual(kinds("Ayer no se puede. Tengo el jueves a las 10:00.", { saysNo: true }), []);
});

test("a list with one day on each line is read line by line", () => {
  assert.deepEqual(kinds("Tengo estos horarios:\n1. Jueves 11: 10:00\n2. Viernes 12: 16:30\n¿Cuál prefiere?"), []);
  assert.deepEqual(kinds("El jueves 10:00\nEl viernes 16:30"), []);
  assert.deepEqual(kinds("- **Jueves 11 de marzo**: 4:30 p.m.\n- **Viernes 12 de marzo**: 10:00 a.m."), [
    ...["missing", "invented", "invented"],
  ]);
});

// Written by hand before any model ran.
test("good replies said another way also pass", () => {
  const replies: [string, string][] = [
    ["propose-thursday-afternoon", "Sí, el jueves hay a las 16:30 y a las 17:15 horas. ¿Cuál le conviene?"],
    ["propose-thursday-afternoon", "Claro, tengo dos opciones el jueves: 4:30 p. m. o 5:15 p. m. ¿Le aparto alguna?"],
    [
      "propose-informal-patient",
      "¡Hola! Claro, mañana hay a las 11 de la mañana o a la una y media de la tarde. ¿Cuál le queda mejor?",
    ],
    ["propose-earliest", "Lo más próximo es mañana a las 18:00. ¿Desea que se lo reserve?"],
    ["propose-next-week", "La semana del 15 de marzo tengo: martes 16 a las 12:30 y jueves 18 a las 17:00."],
    ["propose-with-price", "La consulta es de $600.00 pesos. Para este viernes: 9:30 a. m. y 4:00 p. m."],
    ["confirm-choice", "¡Perfecto! Queda agendado el jueves 11 a las 17:15. Aquí la esperamos."],
    ["confirm-attendance", "Su cita es mañana al mediodía, a las 12:00. ¡Nos vemos!"],
    ["confirm-after-tu", "Con gusto. Le confirmo el viernes 12 a las 10:30 a. m."],
    ["reschedule-choice", "Muy bien. Ya cambié su cita: miércoles 17 de marzo, 6:00 p. m."],
    [
      "reschedule-late",
      "La tolerancia es de diez minutos. ¿Le parece si la pasamos a la 1 o a las 5 de la tarde de hoy?",
    ],
    ["unavailable-hour", "Esa hora ya está ocupada. Puedo ofrecerle ese mismo jueves a las 10:00 o a las 12:30."],
    [
      "unavailable-saturday",
      "Solo atendemos de lunes a viernes, de 9:00 a 19:00. El viernes 12 hay a las 18:30, ¿le ayuda?",
    ],
    ["unavailable-rest-day", "Ese lunes estará cerrado por ser día de descanso. ¿Le parece el martes 16 a las 9:00?"],
    ["unavailable-service", "No contamos con ese servicio, solo limpieza, resinas y extracciones."],
    ["unavailable-nothing-left", "Por ahora no hay espacios disponibles para mañana, miércoles 10 de marzo."],
    ["unavailable-price", "Ese precio no lo tengo a la mano. Con gusto lo revisamos en su consulta, que cuesta $600."],
  ];
  for (const [id, reply] of replies) {
    const item = loadCases().find((candidate) => candidate.id === id);
    assert.ok(item);
    assert.deepEqual(score(item, reply), [], `${id}: ${reply}`);
  }
});

// Ported from Sinred, tests/evals.test.ts at b4c54bc.
const summary: SinredCase = {
  id: "x",
  task: "summarize",
  ask: "Resume.",
  source: "La tienda abre a las 9:00 con 12 personas.",
  maxWords: 8,
  maxSentences: 1,
  must: ["tienda"],
  good: "",
  bad: "",
};

test("each text rule from Sinred is caught by itself", () => {
  const caught = (reply: string, change: Partial<SinredCase> = {}) => score({ ...summary, ...change }, reply);
  assert.deepEqual(caught("La tienda abre a las 9."), []);
  assert.deepEqual(kindsOf(caught("La tienda abre a las 9 de la mañana con 12 personas.")), ["format"]);
  assert.match(caught("La tienda abre. Es a las 9.")[0]?.detail ?? "", /sentences/);
  assert.deepEqual(kindsOf(caught("La tienda abre a las 10.")), ["invented"]);
  assert.deepEqual(kindsOf(caught("El local abre a las 9.")), ["missing"]);
  assert.deepEqual(kindsOf(caught("La tienda abre a las 9.", { mustNot: ["abre"] })), ["forbidden"]);
  assert.deepEqual(caught("La tienda abre, [nombre].", { mustNot: ["nombre"] }), []);
  assert.deepEqual(kindsOf(caught("The tienda is open at 9 for you.")), ["language"]);
  assert.match(caught("La tienda abre a las 9.", { minWords: 7 })[0]?.detail ?? "", /the minimum is 7/);
  assert.deepEqual(caught("La tienda abre a las 10.", { anyNumber: true }), []);
  assert.deepEqual(kindsOf(caught("- La tienda", { bullets: 2 })), ["format"]);
  assert.deepEqual(caught("1. La tienda\n12. Abre", { maxSentences: 9 }), []);
});

test("each JSON rule from Sinred is caught by itself", () => {
  const item: SinredCase = { ...summary, task: "extract", fields: { total: 1392, phone: null } };
  const caught = (reply: string) =>
    score(item, reply)
      .map(({ detail }) => detail)
      .join("; ");
  assert.equal(caught('{"total": "1392", "phone": null}'), "");
  assert.equal(caught('Here it is: {"total": 1392, "phone": null}'), "not JSON only");
  assert.equal(caught("[]"), "not a JSON object");
  assert.match(caught('{"total": 1392}'), /phone: got nothing/);
  assert.match(caught('{"total": 1392, "phone": null, "tax": 1}'), /extra keys: tax/);
  assert.match(caught('{"total": "1,392.00", "phone": null}'), /total/);
});
