// A simulated conversation with a made up medical office. Everything in it is fictional.
//
//   node medical-office.mjs                                      the replies of the model are scripted
//   node medical-office.mjs --model <name> --url <base URL>      a real model, in a local server
//
// Without --model it needs no key, no network and no model.
import { parseArgs } from "node:util";
import { createLayer } from "@isaimartinez/es-mx";
import { openaiCompatible } from "@isaimartinez/es-mx/providers/openai-compatible";
import { fromTheApp, now, office, system, turns } from "./medical-office.data.mjs";

const { values } = parseArgs({
  options: { model: { type: "string" }, url: { type: "string", default: "http://localhost:11434/v1" } },
});

/** Anything with a `generate` like this one is a provider. This one reads its lines. */
const script = turns.flatMap(({ scripted }) => scripted);
/** @type {import("@isaimartinez/es-mx").Provider} */
const scripted = {
  generate: async () => {
    const text = script.shift();
    if (text === undefined) throw new Error("The script has no more replies");
    return { text, stop: "complete", tokens: null };
  },
};

const layer = createLayer({
  register: "usted",
  tone: "cordial",
  timezone: "America/Mexico_City",
  provider: values.model ? openaiCompatible({ baseURL: values.url, model: values.model }) : scripted,
});

/** @param {string} label @param {string} text */
const show = (label, text) => console.log(`  ${label.padEnd(11)} ${text}`);

/**
 * What the app sends for one message.
 * @param {import("@isaimartinez/es-mx").Message[]} conversation
 * @param {string} message
 */
async function answer(conversation, message) {
  // 1. During: what day is the person talking about?
  const { times } = layer.understand(message, { now });
  for (const { text, start, end, confidence } of times)
    show("understand", `"${text}" is ${start} to ${end}, ${confidence}`);
  const question = times.find(({ clarify }) => clarify)?.clarify;
  if (question) {
    show("app", "It is ambiguous, so it asks. No model is called.");
    return question;
  }
  const inRange = office.openings.filter((opening) =>
    times.some(({ start, end }) => (!start || opening >= start) && (!end || opening < end)),
  );
  const facts = { ...office, openings: times.length > 0 ? inRange : office.openings };

  // 2. Before and after: `reply` writes the instructions, calls the model, checks, and asks for one repair.
  const messages = [{ role: /** @type {const} */ ("system"), content: system }, ...conversation];
  const result = await layer.reply([...messages, { role: "user", content: message }], { facts, now });
  for (const { text, findings, problem, error } of result.attempts) {
    show("model", problem ? `(${problem}) ${text || String(error ?? "")}` : text);
    for (const { severity, rule, message } of findings) show(`  ${severity}`, `${rule}: ${message}`);
  }

  // 3. No attempt passed. `result.text` is the safe text, and it promises nothing, so somebody has to follow up.
  if (!result.ok) {
    show("app", "No attempt passed. It sends the safe text and leaves the conversation to a person.");
    return result.text;
  }

  // 4. A warning does not stop the reply: `ok` is true. A figure that is not in the facts is for the app to decide.
  if (result.findings.some(({ rule }) => rule.startsWith("ungrounded-"))) {
    show("app", "It does not send a figure that it cannot find in its data. It writes the reply itself.");
    const own = fromTheApp(facts);
    const findings = layer.check(own, { facts });
    show("check", findings.length === 0 ? "Nothing found in it." : findings.map(({ rule }) => rule).join(", "));
    return own;
  }
  if (result.repaired) show("app", "The second attempt passed, so it sends that one.");
  return result.text;
}

console.log("A made up medical office. Now is Tuesday, March 9, 2027, at 10:00.");
console.log(
  values.model
    ? `The replies come from ${values.model}, so they change each time.`
    : "The replies of the model are SCRIPTED, with mistakes on purpose. No model runs here.",
);

/** @type {import("@isaimartinez/es-mx").Message[]} */
const conversation = [];
for (const { says } of turns) {
  console.log(`\nPerson: ${says}`);
  const sent = await answer(conversation, says);
  console.log(`Office: ${sent}`);
  // Only what was sent goes in. A rejected figure in the conversation would count as known in the next reply.
  conversation.push({ role: "user", content: says }, { role: "assistant", content: sent });
}
