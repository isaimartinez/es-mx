# Decisions

The owner approved 1 to 9 on 2026-12-23, 10 on 2026-12-24, and the look and the texts of 11 on 2026-12-26.

## 1. Name

On 2026-12-23 none of the three existed on npm or under `isaimartinez` on GitHub. npm can still refuse a name when publishing, for example if it is too close to another one.

| Name | For | Against |
| --- | --- | --- |
| **`es-mx`**, chosen | It is the language code, so it says exactly what it covers | Hard to search for, and it sounds like a translation file |
| `capa-mx` | "Capa" means layer, which is what it is | Says nothing to someone who does not speak Spanish |
| `ahorita` | Easy to remember, and it is the best example of the problem: it can mean now, later or never | Does not say what it does |

**On npm it is `@isaimartinez/es-mx`,** decided by the owner on 2026-12-25. When publishing, npm refused `es-mx` with a 403: "Package name too similar to existing package esm". The repository, the library and the command are still `es-mx`.

## 2. Modules

| Module | Does | Depends on |
| --- | --- | --- |
| `check` | Text in, findings out. Pure | `data` |
| `understand` | Text and `now` in; times, money and IDs out. Pure | `data` |
| `reply` | Instructions, attempts, repair and the safe text | `check`, a provider |
| `providers` | One small interface, with `anthropic` and `openaiCompatible` | Nothing here |
| `data` | Word lists and rest days. The only code folder with Spanish lists | Nothing |

`check` and `understand` work alone, with no provider and no network.

## 3. Folders

```text
src/
  index.ts          createLayer and the public types
  check/            engine.ts and one file per group of rules
  understand/       times.ts, money.ts, ids.ts, rest-days.ts
  reply/            instructions.ts, pipeline.ts
  providers/        types.ts, anthropic.ts, openai-compatible.ts
  data/             Spanish word lists
  cli.ts
tests/
evals/              phase 4: cases and runner
results/            phase 4: saved replies and the summary
examples/           a simulated conversation, with its Spanish in medical-office.data.mjs
playground/         the page to try it in a browser, with its Spanish in text.ts
scripts/            the gate for English
docs/
```

**`npm run english` fails if there is Spanish outside the data.** The idea is Sinred's `english_only` gate, and the code is `scripts/english-only.ts`. The messages of the rules live in `src/data/` too, so the rest of `src/` stays in English.

| It leaves out | Because |
| --- | --- |
| `src/data/`, `tests/`, `evals/cases/`, `results/`, `examples/*.data.mjs`, `playground/text.ts` and `playground/tests/` | There Spanish is the data |
| In docs: text in quotes, inline code, and `text` blocks | They are phrases, or what a command prints |
| In code: patterns, and quoted phrases in the comments | A rule about Spanish is written with Spanish words |
| Six names and phrases, in a list | Such as the name of a law |

It looks for accents and a few common words, so Spanish with none of them goes unseen.

## 4. Changes to the target API

```ts
import { createLayer } from "@isaimartinez/es-mx";
import { anthropic } from "@isaimartinez/es-mx/providers/anthropic";

const layer = createLayer({
  register: "usted", // "usted" | "tu" | "auto"
  tone: "cordial",
  timezone: "America/Mexico_City",
  currency: "MXN",
  provider: anthropic({ model: "claude-haiku-5-5" }),
  maxAttempts: 2,
});

layer.check("Vale, os confirmo la cita.");
// [{ rule: "spain-vale", severity: "error", span: { start: 0, end: 4 }, message }, ...]

layer.understand("¿tiene algo pa'l jueves en la tarde?", { now });
// { times: [{ text, span, start, end, confidence, clarify? }], money: [], ids: [] }

await layer.reply(messages, { facts: { openings: ["2027-03-11T10:00"] } });
// { text, ok, findings, repaired, attempts: [{ text, findings, latencyMs, tokens }] }
```

| Change from the brief | Why |
| --- | --- |
| `understand` does not return `intents` | An intent such as "wants an appointment" belongs to the app, and guessing it needs a model. Times, money and IDs do not |
| `provider` is optional | `check` and `understand` do not need one |
| Each provider has its own import | Whoever uses a local model does not install Anthropic's SDK, which is an optional peer dependency |
| `attempts` is a list, not a number | The brief also asks for the latency and tokens of each call. The number is its length |
| `ok` is new | The app has to know when `text` is the safe text |
| `now` is required | A hidden clock makes tests, and bugs, impossible to repeat |

`reply` does not stream. A reply has to be complete before it can be checked.

With `register: "auto"` the layer follows the register of the user's last message, and uses the formal one if it cannot tell.

## 5. When a reply is repaired

Only findings with severity `error` cause a second call, which names the exact failures. After `maxAttempts` the app gets a safe text, `ok: false` and the findings. Warnings are only reported.

## 6. Rules look for closed lists, not for endings

A pattern such as "ends in -éis" also matches "dieciséis". Lists miss some forms, but a miss costs less than a false alarm that rewrites a good reply.

## 7. Tools

- **No runtime dependencies** to start with. The configuration is small enough for types and a few checks. zod comes in only if that stops being true.
- **`Intl` for time zones,** which is part of Node, instead of a date library.
- **`tsc` to build and `node --test` to test,** as in Sinred, plus a linter, because phase 5 asks for one.
- **Node 20 or newer,** as the brief asks. Node 20 stopped getting updates in April 2026, so 22 would be a better minimum if nobody needs 20.

## 8. License

MIT, like Sinred. This was assumed, because the brief only says open source.

## 9. The CURP validator is written from scratch

The owner pointed at a validator that already exists in a private codebase, to reuse its function and tests. Reading it on 2026-12-23 showed three reasons not to copy it:

1. **License.** Its own header says it is based on [ripper2hl/curp](https://github.com/ripper2hl/curp), which is GPL-3.0. Copying it would force this library to be GPL too, instead of MIT. The codebase it lives in is private and unlicensed as well.
2. **The tests cover something else.** All 50 test the function that *builds* a CURP from a name. None calls the one that *validates*, or the check digit. The comparison leaves out the last character, and only 3 of its 49 complete CURPs have the digit the function calculates.
3. **The data.** The tests pair full names with CURPs. Several come from the government's own examples, but that cannot be confirmed for all of them.

**What we do instead:** the format comes from the official sources in [`sources.md`](sources.md), and the tests use made up CURPs. The names in the official rules are not copied either.

**The check digit stays out for now.** The official documents say that it exists and that an algorithm produces it, but none of the ones read says which. Until there is a source, a CURP with the right format returns `checkDigit: "unverified"`. The same goes for the RFC.

## 10. What `reply` does where the plan did not say

All of it is implemented and tested.

### When there is no good reply

| Case | What happens | Why |
| --- | --- | --- |
| The provider throws or times out | No other attempt. The safe text, `ok: false`, and the attempt has `problem: "error"` and the `error` | The provider already did its own retries. The other option is to reject, but then every app needs a second path for "there is no reply", and the attempts already paid for are lost |
| The reply is empty | `problem: "empty"`. It counts as an attempt, and the next one adds a line to the instructions | An API can refuse an empty assistant turn, so the conversation stays as it was |
| The token limit cut the reply | `problem: "cut"`. It is never sent, even with no findings, and the repair asks for a shorter one | Half a sentence can pass every rule |
| The model refuses | `problem: "refused"`. No other attempt | The same model would most likely refuse again. The app can use another one |
| The provider does not report tokens | `tokens: null` | A zero would look like a free call |
| `reply` is called wrong: no provider, or the last message is not from the user | It rejects | It is a mistake in the code, not in the reply |

### Added to the API

- **`problem` and `error` in each attempt.** Without them, an attempt with no findings and `ok: false` explains nothing.
- **Messages with the role `system`.** It is where the app says who the model works for. They go before the instructions of the layer, all together, wherever they were in the conversation.
- **`currency` is `"MXN"` or `"USD"`.** With `"USD"`, `money-usd` stays quiet. `understand` does not look at it.
- **`now` is optional,** next to `facts`. The owner asked for it on 2026-12-24. Without it, the instructions say nothing about today.
- **`tone` is free text in Spanish,** which completes "El tono es ...". Without it, the instructions say nothing about the tone.

### How it works

- Each repair has the original conversation, the last attempt and its errors. Earlier attempts are left out.
- `findings` are those of the last attempt, and their spans are positions in the text of that attempt, not in the safe text.
- `repaired` is true only when a later attempt passed.
- `latencyMs` is the call to the provider, with its own retries. The checks are not in it.
- The `ungrounded-*` rules compare the reply with the facts and the whole conversation, with what the assistant and the app said too. A figure that the assistant invented before counts as known.
- In `auto`, the register comes from closed lists: those of `check`, and `informalAsks` and `formalAsks` in `src/data/register.ts`. With signs of both, or of none, it is usted. The reply is then checked in that register, which is stricter than `auto` in `check`.
- `reply` has no clock of its own. With `now`, the model is told the day and the hour in the time zone of the layer, and that day counts as known for the `ungrounded-*` rules, and gives the year to `date-wrong-weekday`. The hour does not, or an opening invented for that same hour would pass. Other dates that the model works out, such as the one for "mañana", can still be reported as a warning.

### Providers

- **`anthropic`** uses the official SDK, `^1.0.0`. It ran with 1.0.0 and 1.25.0 and a mocked transport. The limit is 16,000 tokens, because thinking counts too. Each try waits 60 seconds, and the SDK does two retries, so a reply can take about three minutes to fail. An app that cannot wait passes its own `client`.
- **`openaiCompatible`** uses `fetch`, waits 60 seconds and does not retry. `body` goes into the request as it is, because servers do not agree on some names: OpenAI replaced `max_tokens` with `max_completion_tokens`, and [Ollama](https://docs.ollama.com/api/openai-compatibility) takes both.
- A server that leaves the thinking of the model inside the text, as in "<think>", is not handled. The server has to separate it.
- Read on 2026-12-24: the [Messages API](https://platform.claude.com/docs/en/api/messages/create), its [stop reasons](https://platform.claude.com/docs/en/build-with-claude/handling-stop-reasons), the types of the SDK 1.25.0, and the [chat completions of OpenAI](https://developers.openai.com/api/reference/resources/chat).

## 11. The playground

A static page in [`playground/`](../playground/README.md) that runs the library in the browser.

| Decision | Why |
| --- | --- |
| No dependencies and no bundler. `tsc` writes the modules, and `playground/build.ts` adds the rest | The library already compiles to modules that a browser runs as they are |
| **Its commands are not in `package.json`** | npm puts that file in the package, and whoever installs the library cannot run them |
| The tests drive Chrome over its DevTools protocol, from Node | The alternative was a dependency that brings its own browser |
| The marks are drawn under a normal `textarea` | It keeps the keyboard, the undo and the screen reader of the browser. An editable `div` has to rebuild them |
| The underline is made of the marks that Spanish puts above its letters: the tilde for an error, the dieresis for a warning, and a plain line for a clear reading | Each one has its own shape, so it does not depend on color |
| In English, each finding has a line in English and then the message of the library in Spanish | The messages exist only in Spanish, and translating them would be a change in the library |
| `date-impossible` has its own message in the page, in `messagesForPeople` | The one of the library is an order to the model that repairs the reply, "No inventes otra fecha", and to a person it sounds like a scolding. The library did not change. Decided by the owner on 2026-12-26 |
| A policy in the page, with `connect-src 'none'` | "Nothing is sent" is then something that the browser enforces, and a test checks it |
| The two typefaces are in the repository, with their license, the OFL | Asking Google for them would tell it who opens the page |
| `?lang=en` opens it in English | So the link can be shared. The text never goes in the address |
| It is on GitHub Pages, and CI publishes it from `main` after every other job passes | The page that goes online is the one that was tested. The job that can write to Pages runs no code of the repository |
| The README takes the GIF from `main`, with its complete address | npm shows the same README, and the GIF does not have to be in the package. **`docs/playground.gif` cannot be moved:** the page of each version on npm keeps asking for it there |
