# Decisions

All of these are proposals until the owner approves phase 0.

## 1. Name

On 2026-12-23 none of the three existed on npm or under `isaimartinez` on GitHub. npm can still refuse a name when publishing, for example if it is too close to another one.

| Name | For | Against |
| --- | --- | --- |
| **`es-mx`**, proposed | It is the language code, so it says exactly what it covers | Hard to search for, and it sounds like a translation file |
| `capa-mx` | "Capa" means layer, which is what it is | Says nothing to someone who does not speak Spanish |
| `ahorita` | Easy to remember, and it is the best example of the problem: it can mean now, later or never | Does not say what it does |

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
examples/
docs/
```

Sinred's `english_only` gate is worth copying. It would skip `src/data/`, `tests/`, `evals/cases/` and `results/`. The messages of the rules live in `src/data/` too, so the rest of `src/` stays in English. In docs it would skip text inside double quotes.

## 4. Changes to the target API

```ts
import { createLayer } from "es-mx";
import { anthropic } from "es-mx/providers/anthropic";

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
