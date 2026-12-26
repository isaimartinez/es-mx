import assert from "node:assert/strict";
import { test } from "node:test";
import { safeText } from "../src/data/replies.ts";
import {
  createLayer,
  type Generated,
  type GenerateRequest,
  type LayerOptions,
  type Message,
  type RuleId,
} from "../src/index.ts";

// Everything here is made up. The provider answers what each test says, in order, and keeps what it was asked.
type Answer = string | Partial<Generated> | Error;

function fake(...answers: Answer[]) {
  const requests: GenerateRequest[] = [];
  const generate = async (request: GenerateRequest): Promise<Generated> => {
    const answer = answers[requests.length];
    requests.push(structuredClone(request));
    if (answer === undefined) throw new Error("the test did not expect this call");
    if (answer instanceof Error) throw answer;
    return { text: "", stop: "complete", tokens: null, ...(typeof answer === "string" ? { text: answer } : answer) };
  };
  return { requests, provider: { generate } };
}

const asked: Message[] = [{ role: "user", content: "¿tiene algo pa'l jueves en la tarde?" }];
const facts = { openings: ["2027-03-11T16:30"] };
const good = "Le ofrezco el jueves a las 4:30 de la tarde. ¿Le queda bien?";
const bad = "Vale, os ofrezco el jueves a las 4:30 de la tarde.";

const layerWith = (provider: LayerOptions["provider"], options: LayerOptions = {}) =>
  createLayer({ register: "usted", ...options, ...(provider ? { provider } : {}) });
const rulesOf = (findings: { rule: RuleId }[]) => findings.map(({ rule }) => rule);

test("a reply that is right the first time needs one call", async () => {
  const { provider, requests } = fake(good);
  const result = await layerWith(provider).reply(asked, { facts });
  assert.equal(result.text, good);
  assert.equal(result.ok, true);
  assert.equal(result.repaired, false);
  assert.deepEqual(result.findings, []);
  assert.equal(result.attempts.length, 1);
  assert.equal(requests.length, 1);
  assert.deepEqual(requests[0]?.messages, asked);
});

test("a reply with errors is repaired, and the second call names exactly what failed", async () => {
  const { provider, requests } = fake(bad, good);
  const result = await layerWith(provider).reply(asked, { facts });
  assert.equal(result.text, good);
  assert.equal(result.ok, true);
  assert.equal(result.repaired, true);
  assert.deepEqual(result.findings, []);
  assert.deepEqual(
    result.attempts.map(({ text, findings }) => [text, rulesOf(findings)]),
    [
      [bad, ["spain-vale", "spain-vosotros"]],
      [good, []],
    ],
  );

  assert.equal(requests[1]?.system, requests[0]?.system);
  const [first, draft, repair, ...rest] = requests[1]?.messages ?? [];
  assert.deepEqual([first, draft, rest], [asked[0], { role: "assistant", content: bad }, []]);
  assert.equal(repair?.role, "user");
  assert.deepEqual(
    repair?.content.split("\n").filter((line) => line.startsWith("- ")),
    [
      "- «Vale» para decir que sí es de España. En México se dice «de acuerdo», «claro» o «está bien».",
      "- «os» es de vosotros. En México se habla de ustedes.",
    ],
  );
});

test("the repair says each failure once, quotes what the message does not, and leaves the warnings out", async () => {
  const text = "Os espero. Os aviso. Your appointment is confirmed for Thursday. Abra su ordenador.";
  const { provider, requests } = fake(text, good);
  const result = await layerWith(provider).reply(asked, { facts });
  assert.ok(rulesOf(result.attempts[0]?.findings ?? []).includes("spain-vocabulary"));
  const repair = requests[1]?.messages.at(-1)?.content ?? "";
  assert.equal(repair.split("«Os» es de vosotros").length, 2);
  assert.match(repair, /- «Your appointment is confirmed for Thursday\.»: Esta oración está en inglés\./);
  assert.doesNotMatch(repair, /ordenador/);
});

test("warnings are reported and cause no second call", async () => {
  const text = "Le ofrezco el viernes a las 11:15.";
  const { provider, requests } = fake(text);
  const result = await layerWith(provider).reply(asked, { facts });
  assert.equal(requests.length, 1);
  assert.equal(result.text, text);
  assert.equal(result.ok, true);
  assert.equal(result.repaired, false);
  assert.deepEqual(rulesOf(result.findings), ["ungrounded-date", "ungrounded-number"]);
});

test("when no attempt passes, the app gets the safe text and what failed last", async () => {
  const { provider, requests } = fake(bad, "¿Podés venir?");
  const result = await layerWith(provider).reply(asked, { facts });
  assert.equal(requests.length, 2);
  assert.equal(result.text, safeText);
  assert.equal(result.ok, false);
  assert.equal(result.repaired, false);
  assert.deepEqual(rulesOf(result.findings), ["rioplatense-voseo"]);
  assert.deepEqual(result.findings, result.attempts[1]?.findings);
});

test("maxAttempts is the number of calls, and each repair is about the last attempt only", async () => {
  const once = fake(bad);
  assert.equal((await layerWith(once.provider, { maxAttempts: 1 }).reply(asked)).ok, false);
  assert.equal(once.requests.length, 1);

  const thrice = fake(bad, "¿Podés venir?", good);
  const result = await layerWith(thrice.provider, { maxAttempts: 3 }).reply(asked, { facts });
  assert.equal(result.repaired, true);
  assert.equal(result.attempts.length, 3);
  assert.deepEqual(thrice.requests[2]?.messages.map(({ content }) => content).slice(0, 2), [
    asked[0]?.content,
    "¿Podés venir?",
  ]);
  assert.equal(thrice.requests[2]?.messages.length, 3);
});

test("each attempt has its latency and its tokens, or null if the provider does not say", async (t) => {
  let clock = 1000;
  t.mock.method(performance, "now", () => clock);
  const answers: [number, Generated][] = [
    [820.4, { text: bad, stop: "complete", tokens: { input: 300, output: 25 } }],
    [1310, { text: good, stop: "complete", tokens: null }],
  ];
  const generate = async () => {
    const [ms, answer] = answers.shift() ?? assert.fail();
    clock += ms;
    return answer;
  };
  const { attempts } = await layerWith({ generate }).reply(asked, { facts });
  assert.deepEqual(
    attempts.map(({ latencyMs, tokens }) => ({ latencyMs, tokens })),
    [
      { latencyMs: 820, tokens: { input: 300, output: 25 } },
      { latencyMs: 1310, tokens: null },
    ],
  );
});

test("an empty reply is tried again, with no empty turn in the conversation", async () => {
  const { provider, requests } = fake("  \n", good);
  const result = await layerWith(provider).reply(asked, { facts });
  assert.equal(result.attempts[0]?.problem, "empty");
  assert.equal(result.repaired, true);
  assert.deepEqual(requests[1]?.messages, asked);
  assert.ok(requests[1]?.system.startsWith(requests[0]?.system ?? "?"));
  assert.match(requests[1]?.system ?? "", /llegó vacío/);
});

test("a reply that was cut is not sent, even with no findings, and the repair says so", async () => {
  const { provider, requests } = fake({ text: "Le ofrezco el jueves a las", stop: "cut" }, good);
  const result = await layerWith(provider).reply(asked, { facts });
  assert.deepEqual(rulesOf(result.attempts[0]?.findings ?? []), []);
  assert.equal(result.attempts[0]?.problem, "cut");
  assert.equal(result.text, good);
  assert.match(requests[1]?.messages.at(-1)?.content ?? "", /^- Se cortó antes de terminar/m);

  const thinking = fake({ stop: "cut" }, good);
  await layerWith(thinking.provider).reply(asked, { facts });
  assert.deepEqual(thinking.requests[1]?.messages, asked);
});

test("a refusal is not tried again", async () => {
  const { provider, requests } = fake({ text: "No puedo ayudar con eso.", stop: "refused" });
  const result = await layerWith(provider).reply(asked);
  assert.equal(requests.length, 1);
  assert.deepEqual([result.ok, result.text, result.attempts[0]?.problem], [false, safeText, "refused"]);
});

test("a provider that throws gives the safe text at once, with its error", async () => {
  const error = new Error("timeout");
  const first = fake(error);
  const result = await layerWith(first.provider).reply(asked);
  assert.equal(first.requests.length, 1);
  assert.deepEqual([result.ok, result.text, result.findings], [false, safeText, []]);
  assert.equal(result.attempts[0]?.problem, "error");
  assert.equal(result.attempts[0]?.error, error);
  assert.equal(result.attempts[0]?.tokens, null);

  const second = fake(bad, error);
  const later = await layerWith(second.provider).reply(asked);
  assert.equal(later.ok, false);
  assert.deepEqual(
    later.attempts.map(({ problem }) => problem),
    [undefined, "error"],
  );
});

test("auto follows the register of the last message of the person, and is formal if it cannot tell", async () => {
  const cases: [content: string, register: "tu" | "usted"][] = [
    ["¿Me puedes agendar el jueves?", "tu"],
    ["oye me das una cita porfa", "tu"],
    ["avisame si hay lugar", "tu"],
    ["Hola, disculpa, ¿hay lugar el jueves?", "tu"],
    ["Oye, ¿hay lugar el jueves?", "tu"],
    ["¿Estás ahí?".normalize("NFD"), "tu"],
    ["Una disculpa, ¿hay lugar el jueves?", "usted"],
    ["¿Usted me puedes agendar?", "usted"],
    ["Disculpe, ¿me puede agendar el jueves?", "usted"],
    ["¿tiene algo pa'l jueves en la tarde?", "usted"],
    ["Quiero una cita", "usted"],
    ["Oye, ¿me podría dar una cita?", "usted"],
    ['Me escribieron "te esperamos el jueves"', "usted"],
  ];
  for (const [content, register] of cases) {
    const { provider, requests } = fake("Claro.");
    await layerWith(provider, { register: "auto" }).reply([{ role: "user", content }]);
    assert.match(requests[0]?.system ?? "", register === "tu" ? /Habla de tú,/ : /Habla de usted,/, content);
  }
});

test("auto looks at the last message only, and checks the reply in that register", async () => {
  const conversation: Message[] = [
    { role: "user", content: "Disculpe, ¿me puede agendar?" },
    { role: "assistant", content: "Claro. ¿Qué día le acomoda?" },
    { role: "user", content: "el jueves, ¿puedes?" },
  ];
  // It never mixes both, so `auto` alone would let it pass.
  const { provider, requests } = fake("¿Lo confirma usted?", "¿Lo confirmas?");
  const result = await layerWith(provider, { register: "auto" }).reply(conversation);
  assert.equal(requests.length, 2);
  assert.deepEqual(rulesOf(result.attempts[0]?.findings ?? []), ["register-usted-in-tu"]);
  assert.equal(result.text, "¿Lo confirmas?");
});

test("a fixed register wins over the one of the person", async () => {
  const { provider, requests } = fake("Claro.");
  await layerWith(provider).reply([{ role: "user", content: "¿Me puedes agendar?" }]);
  assert.match(requests[0]?.system ?? "", /Habla de usted,/);
});

test("the options of the layer and the facts reach the instructions", async () => {
  const { provider, requests } = fake(good);
  await layerWith(provider, { tone: "cordial", timezone: "America/Tijuana" }).reply(asked, { facts });
  const system = requests[0]?.system ?? "";
  for (const part of ["El tono es cordial.", "America/Tijuana", JSON.stringify(facts)]) {
    assert.ok(system.includes(part), part);
  }
});

test("now reaches the instructions in the time zone of the layer, and today counts as known", async () => {
  const now = new Date("2027-03-10T06:30Z");
  // In Mexico City it is already Wednesday, half past midnight. In Tijuana it is still Tuesday.
  const text = "Hoy es martes 9 de marzo. Le ofrezco a las 22:30.";
  const { provider, requests } = fake(text);
  const { findings } = await layerWith(provider, { timezone: "America/Tijuana" }).reply(asked, { now });
  assert.match(requests[0]?.system ?? "", /Hoy es martes 9 de marzo de 2027 y son las 10:30 de la noche\./);
  // The hour of now is not an opening.
  assert.deepEqual(
    findings.map(({ rule, span }) => [rule, text.slice(span.start, span.end)]),
    [["ungrounded-number", "22:30"]],
  );
  const mexico = fake(good);
  await layerWith(mexico.provider).reply(asked, { now });
  assert.match(mexico.requests[0]?.system ?? "", /Hoy es miércoles 10 de marzo de 2027 y son las 12:30 de la noche\./);
});

test("a weekday that does not match its date is repaired, with the year of now", async () => {
  const now = new Date("2027-03-09T16:00Z");
  const wrong = "Le atendemos el jueves 17 de marzo a las 18:00. ¿Desea confirmar?";
  const right = wrong.replace("jueves", "miércoles");
  const { provider, requests } = fake(wrong, right);
  const result = await layerWith(provider).reply(asked, { now });
  assert.deepEqual([result.text, result.repaired], [right, true]);
  assert.match(requests[1]?.messages.at(-1)?.content ?? "", /el 17 de marzo de 2027 es miércoles/);

  // With the date in the facts, the model is told the exact change.
  const known = fake(wrong, right);
  await layerWith(known.provider).reply(asked, { facts: { openings: ["2027-03-17T18:00"] }, now });
  assert.match(
    known.requests[1]?.messages.at(-1)?.content ?? "",
    /cambia solo «jueves 17 de marzo» por «miércoles 17 de marzo»/,
  );

  // Without now and without facts, nobody knows the year.
  const unknown = fake(wrong);
  assert.equal((await layerWith(unknown.provider).reply(asked)).text, wrong);
});

test("the system messages of the app go first, in the instructions, and count as known", async () => {
  const system: Message = { role: "system", content: "Atiendes el consultorio de la doctora Ficticia." };
  const { provider, requests } = fake("La atiende la doctora Ficticia.");
  const result = await layerWith(provider).reply([system, ...asked]);
  assert.ok(requests[0]?.system.startsWith(`${system.content}\n\n- `));
  assert.deepEqual(requests[0]?.messages, asked);
  assert.deepEqual(result.findings, []);
});

test("the reply is compared with the whole conversation", async () => {
  const conversation: Message[] = [
    { role: "user", content: "¿Qué horas hay?" },
    { role: "assistant", content: "Hay a las 9:20." },
    { role: "user", content: "Esa está bien" },
  ];
  const { provider } = fake("Queda a las 9:20.");
  assert.deepEqual((await layerWith(provider).reply(conversation)).findings, []);
});

test("dollars are an error in MXN, and not in USD", async () => {
  const text = "La consulta cuesta USD 60.";
  const context = { facts: { price: 60 } };
  const pesos = fake(text, "La consulta cuesta $60.");
  assert.equal((await layerWith(pesos.provider).reply(asked, context)).repaired, true);
  const dollars = fake(text);
  const layer = layerWith(dollars.provider, { currency: "USD" });
  const { ok, findings } = await layer.reply(asked, context);
  assert.deepEqual([ok, findings], [true, []]);
  assert.deepEqual(layer.check(text), []);
  assert.deepEqual(rulesOf(layerWith(undefined).check(text)), ["money-usd"]);
});

test("the conversation that the app passes is not changed", async () => {
  const conversation = structuredClone(asked);
  await layerWith(fake(bad, good).provider).reply(conversation, { facts });
  assert.deepEqual(conversation, asked);
});

test("what is called wrong rejects, and no model is called", async () => {
  await assert.rejects(createLayer().reply(asked), /reply needs a provider/);
  const { provider, requests } = fake(good);
  const layer = layerWith(provider);
  await assert.rejects(layer.reply([]), /last message has to be from the user/);
  await assert.rejects(layer.reply([...asked, { role: "assistant", content: "Claro." }]), /from the user/);
  await assert.rejects(layer.reply(asked, { now: new Date("nope") }), RangeError);
  assert.equal(requests.length, 0);
});

test("options that do not exist are an error", () => {
  for (const maxAttempts of [0, -1, 1.5, Number.NaN]) {
    assert.throws(() => createLayer({ maxAttempts }), /maxAttempts must be 1 or more/);
  }
  assert.throws(() => createLayer({ tone: " " }), /tone cannot be empty/);
  // @ts-expect-error: what plain JavaScript could pass
  assert.throws(() => createLayer({ currency: "EUR" }), /MXN, USD/);
});

test("the safe text passes the checks in any register", () => {
  for (const register of ["usted", "tu", "auto"] as const) {
    assert.deepEqual(createLayer({ register }).check(safeText, { facts: {}, input: "" }), []);
  }
});
