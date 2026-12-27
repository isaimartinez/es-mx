# es-mx

[![ci](https://github.com/isaimartinez/es-mx/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/isaimartinez/es-mx/actions/workflows/ci.yml)

A Mexican Spanish layer on top of any language model. TypeScript, no dependencies, Node 20 or newer.

1. **Before:** it writes the instructions, with the register, the tone and the formats used in Mexico.
2. **During:** it reads what people in Mexico write, such as "¿tiene algo pa'l jueves en la tarde?"
3. **After:** it checks the reply, and asks the model to repair it before anyone reads it.

The checks catch patterns, not meaning. **A reply that passes can still be wrong.**

**[Try it in your browser](https://isaimartinez.github.io/es-mx/?lang=en)**, with nothing to install. The page checks a reply and reads a message. It calls no model, and what you type is not sent anywhere.

[![Someone types a reply in the page, and "Vale", "os" and "31 de febrero" are marked as errors. Then they type a message, and the page reads "el próximo jueves a las 5" and "500 varos".](https://raw.githubusercontent.com/isaimartinez/es-mx/main/docs/playground.gif)](https://isaimartinez.github.io/es-mx/?lang=en)

## Does it help?

**In one thing, with the only model measured.** Qwen3 4B, a small local model, keeps the "usted" with the layer and does not without it. In other tasks the layer does not help, and it breaks some.

| Qwen3 4B, three tries for each case | Without the layer | With it |
| --- | --- | --- |
| Appointments: cases where the three replies pass | 4 of 19 | **9 of 19** |
| Appointments: replies that say "tú" when the app asks for "usted" | 31 of 57 | **0 of 57** |
| Appointments: replies with an invented time, day or figure that reach the person | 16 of 57 | **5 of 57** |
| Appointments: people who get the safe text instead of a reply | | 1 of 57 |
| Other tasks, the 43 cases of [Sinred](https://github.com/isaimartinez/sinred): cases that pass | **30 of 43** | 27 of 43 |

- **It breaks things too.** 10 cases go from failing to passing, and 8 from passing to failing. Without the layer the model says that it does not know the price of the dollar today, and with it, it makes one up.
- **The repairs work most of the time, and not always.** A rule stops days that do not exist, such as "jueves 17 de marzo" when the 17 is a Wednesday. It stopped 9 replies, and 6 were repaired well. 1 went out saying two opposite things about the same day, 1 went out with another wrong day, and 1 ended in the safe text.
- **These figures were measured with 0.1.1.** No model has run with 0.2.0 or 0.2.1. 0.2.1 only changes how `understand` reads hours, and `reply` does not use it. 0.2.0 adds the rule about dates such as "31 de febrero". None of the 1,860 saved replies has one of those dates, so it is not known if a model repairs them.
- **In 0.1.0 the repair did not say which day to write,** and none of those 9 was repaired well.
- **A gap of two or three cases can be chance.** The 31 against 0 is not.
- **Nothing is known about bigger models,** or about what the layer costs with a paid one.

Every reply is saved, and [the results](results/README.md) say how they were measured.

## Install

```bash
npm install @isaimartinez/es-mx
```

Only the package has the longer name, because npm does not accept `es-mx`: it is too similar to `esm`. The command is still `es-mx`.

The package is ESM only. Save the examples below as `.mjs` files.

## Check a reply

```js
import { createLayer } from "@isaimartinez/es-mx";

const layer = createLayer({ register: "usted" });
const facts = { openings: ["2027-03-11T10:00", "2027-03-11T16:30"] };

for (const reply of ["Vale, os confirmo la cita.", "Le ofrezco el jueves a las 11:15."]) {
  for (const { rule, severity, span } of layer.check(reply, { facts })) {
    console.log(severity, rule, reply.slice(span.start, span.end));
  }
}
```

```text
error spain-vale Vale
error spain-vosotros os
warning ungrounded-number 11:15
```

Each finding also has a `message` in Spanish. From the command line, in a project that has it installed, and without facts:

```bash
npx es-mx check "Vale, os confirmo la cita."
```

It exits with 1 if there is an error. `--file reply.txt` reads a file, and `--register usted` sets the register.

## Read a message

```js
import { createLayer } from "@isaimartinez/es-mx";

const layer = createLayer({ timezone: "America/Mexico_City" });
const now = new Date("2027-03-09T10:00-06:00"); // A Tuesday

for (const message of ["¿tiene algo pa'l jueves en la tarde?", "¿y el próximo jueves?"]) {
  for (const { start, end, confidence, clarify } of layer.understand(message, { now }).times) {
    console.log(start, end, confidence);
    if (clarify) console.log(clarify);
  }
}
```

```text
2027-03-11T12:00 2027-03-11T19:00 high
2027-03-11T00:00 2027-03-12T00:00 medium
¿Sería el jueves 11 de marzo o el jueves 18 de marzo?
```

When something is ambiguous, `clarify` has the question to ask. It also reads money, and the format of a CURP, an RFC, a phone or a postal code. How each expression is read, and what is not understood, is in [`docs/understand.md`](docs/understand.md).

## Write a reply

With any server that has the API of OpenAI. This one is a local model in [Ollama](https://ollama.com):

```js
import { createLayer } from "@isaimartinez/es-mx";
import { openaiCompatible } from "@isaimartinez/es-mx/providers/openai-compatible";

const layer = createLayer({
  register: "usted",
  tone: "cordial",
  provider: openaiCompatible({ baseURL: "http://localhost:11434/v1", model: "qwen3:4b" }),
});

const messages = [{ role: "user", content: "¿tiene algo pa'l jueves?" }];
const facts = { openings: ["2027-03-11T10:00"] };
const { text, ok, findings, attempts } = await layer.reply(messages, { facts, now: new Date("2027-03-09T10:00-06:00") });

console.log({ text, ok, warnings: findings.length, calls: attempts.length });
```

If the reply has an error, such as "Vale, os confirmo la cita", the model is called again with the exact failures. After two calls (`maxAttempts`), `ok` is `false` and `text` is a safe text: "Una disculpa: por el momento no es posible responder a este mensaje."

For Claude, install `@anthropic-ai/sdk` and set `ANTHROPIC_API_KEY`:

```js
import { createLayer } from "@isaimartinez/es-mx";
import { anthropic } from "@isaimartinez/es-mx/providers/anthropic";

const layer = createLayer({ register: "usted", provider: anthropic({ model: "claude-haiku-5-5" }) });
const { text, ok } = await layer.reply([{ role: "user", content: "¿tiene algo pa'l jueves?" }]);

console.log({ text, ok });
```

**What has been tried.** `openaiCompatible` was measured with `mlx_lm.server`, and has not been run with Ollama. `anthropic` has only been tested with a mocked transport, never against the real API. Any object with a `generate` function is a provider too: [the example](examples/medical-office.mjs) has one.

## What your app has to do

- **Look at `findings`, even when `ok` is true.** An hour, a date or a price that is not in the facts is only a warning, so the reply reaches the person unless your app stops it.
- **Decide what happens when `ok` is false.** The safe text promises nothing. Somebody has to follow up.
- **Set the `register`.** The default is `"auto"`, where `reply` looks only at the last message of the person. If they write "oye, ¿me ayudas?" and then "el jueves", the reply goes from "tú" to "usted" in the middle of the conversation.
- **Give `now`.** Without it, the model is not told what day it is.
- **Keep what you did not send out of the conversation.** A figure that is already there counts as known.

## What it detects, and what it does not

20 rules, all with examples and limits in [`docs/rules.md`](docs/rules.md):

| Looks for | Severity |
| --- | --- |
| "Tú" and "usted" mixed, or the wrong one | error, or warning when it is doubtful |
| Forms from Spain and Argentina, such as "vale", "podéis" and "podés" | error |
| Their vocabulary, such as "ordenador" and "laburo" | warning |
| Sentences in English, and words such as "appointment" | error for a sentence, warning for a word |
| Dates with the month first, dates that do not exist such as "31 de febrero", weekdays that are not the ones of their date, prices in dollars and figures such as "$1.250,50" | error |
| Dates that can be read in two ways, such as "03/04/2027" | warning |
| Hours, dates, prices and names that are not in the facts or in the conversation | warning |

An error asks for a repair. A warning is only reported, and some are false alarms: "llegue 15 minutos antes" is one.

**No rule sees these:**

- A false statement with no figure, date or name in it.
- A real opening offered to someone who asked for another week.
- An idiom explained wrong.
- Spanish that is correct but stiff, or too familiar for the moment.

It only checks the format of a CURP or an RFC. It does not say that they are real, or whose they are.

## From a clone

[`examples/`](examples/medical-office.mjs) has a simulated conversation with a made up medical office. It shows a question for something ambiguous, a reply that is repaired, a warning that the app does not let through, and the safe text. **The replies of the model are scripted,** so it needs no key, no network and no model:

```bash
git clone https://github.com/isaimartinez/es-mx.git
cd es-mx
npm install
npm run example
```

This is one of its turns:

```text
Person: El jueves 11 a las 4:30 de la tarde. ¿Cuánto cuesta la consulta?
  understand  "El jueves 11 a las 4:30 de la tarde" is 2027-03-11T16:30 to 2027-03-11T16:31, high
  model       Con gusto. La consulta cuesta $850.
    warning   ungrounded-number: «850» no aparece en los datos ni en la conversación.
  app         It does not send a figure that it cannot find in its data. It writes the reply itself.
  check       Nothing found in it.
Office: Los horarios libres son: jueves, 11 de marzo a las 16:30. La consulta cuesta $600.
```

With a real model in a local server, it takes its name and its address:

```bash
npm run example -- --model qwen3:4b --url http://localhost:11434/v1
```

To use the clone in another project, make the package and install it there:

```bash
npm pack
```

```bash
npm install ../es-mx/isaimartinez-es-mx-0.2.1.tgz
```

The tests need Node 24, because they run from the TypeScript source: `npm test`.

## More

- [Decisions](docs/decisions.md): the API, and why it is like this
- [Playground](playground/README.md): the page, and how to run it on your computer
- [Sources](docs/sources.md): where each official rule comes from
- [Evals](evals/README.md) and [results](results/README.md): how it was measured, and every reply
- [Agent log](docs/agent-log.md): how it was built with agents, and what went wrong
- [Status](docs/STATUS.md)

## License

[MIT](LICENSE)
