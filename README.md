# es-mx

A Mexican Spanish layer on top of any language model.

**Status: in progress.** The checks, the reading of messages and the replies work, and one small model has been measured with them. Nothing is published on npm yet. The plan is in [`docs/STATUS.md`](docs/STATUS.md).

It does three things:

1. **Before:** builds the instructions, with the register, the tone and the formats used in Mexico.
2. **During:** understands what people in Mexico write, such as "¿tiene algo pa'l jueves en la tarde?"
3. **After:** checks the reply, and asks the model to repair it before anyone reads it.

The checks catch patterns, not meaning. A reply that passes can still be wrong. The 19 rules, with what they miss, are in [`docs/rules.md`](docs/rules.md).

## Try the checks

With Node 24, from a clone of this repository:

```bash
npm install
npm run build
npx es-mx check "Vale, os confirmo la cita."
npx es-mx check --file reply.txt --register usted
```

From code:

```ts
import { createLayer } from "es-mx";

const layer = createLayer({ register: "usted" });
layer.check("Le ofrezco el jueves a las 11:15.", { facts: { openings: ["2027-03-11T10:00"] } });
// [{ rule: "ungrounded-number", severity: "warning", span: { start: 27, end: 32 }, message }]
```

## Try the reading of messages

```ts
const layer = createLayer({ timezone: "America/Mexico_City" });
layer.understand("¿tiene algo pa'l jueves en la tarde?", { now: new Date("2027-03-09T10:00-06:00") });
// { times: [{ text: "jueves en la tarde", span: { start: 17, end: 35 },
//     start: "2027-03-11T12:00", end: "2027-03-11T19:00", confidence: "high" }], money: [], ids: [] }
```

When something is ambiguous, `clarify` has the question to ask, in Spanish. How each expression is read, and what is not understood, is in [`docs/understand.md`](docs/understand.md).

## Try the replies

With a local model in [Ollama](https://ollama.com), or any server with the same API as OpenAI:

```ts
import { createLayer } from "es-mx";
import { openaiCompatible } from "es-mx/providers/openai-compatible";

const layer = createLayer({
  register: "usted",
  tone: "cordial",
  provider: openaiCompatible({ baseURL: "http://localhost:11434/v1", model: "qwen3:4b" }),
});
const { text, ok, attempts } = await layer.reply([{ role: "user", content: "¿tiene algo pa'l jueves?" }], {
  facts: { openings: ["2027-03-11T10:00"] },
  now: new Date(),
});
```

Without `now`, the model is not told what day it is.

For Claude, install `@anthropic-ai/sdk` and use `anthropic({ model: "claude-haiku-5-5" })` from `es-mx/providers/anthropic`. It reads `ANTHROPIC_API_KEY`.

If the reply has an error, such as "Vale, os confirmo la cita", the model is called again with the exact failures. After `maxAttempts` calls, 2 by default, `text` is a safe text, `ok` is `false` and the app decides. Warnings are only reported. What happens when the model fails, refuses or is cut is in [decision 10](docs/decisions.md#10-what-reply-does-where-the-plan-did-not-say).

**Does it make replies better?** With Qwen3 4B, the only model measured, it does in one thing: the replies about appointments keep the usted, and 7 of 19 cases pass instead of 4. In 43 cases about other tasks it does not help, and it breaks some. It also gets some dates wrong, such as "jueves 17" when the 17 is a Wednesday. A rule stops most of those, but the model did not repair any of the 9 it stopped, and 7 ended in the safe text. Check the dates in your app. [The results](results/README.md) have every reply.

## License

[MIT](LICENSE)
