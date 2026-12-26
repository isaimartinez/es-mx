# Evals

Are the replies better with the layer than without it? 62 cases, each asked three times with the layer and three times without it.

| Group | Cases | From |
| --- | --- | --- |
| Sinred | 43 | [`evals/cases/es-MX.json`](https://github.com/isaimartinez/sinred/blob/b4c54bc/evals/cases/es-MX.json) at commit `b4c54bc`, copied as it is. MIT, same owner |
| Appointments | 19 | New: 5 propose times, 4 confirm, 4 reschedule and 6 say that something is not available or not known |

**All the data is made up:** the people, the offices, the openings, the prices and the phones. The new cases, and how they are scored, were committed before any model ran. What changed in the scorer after that is in [the results](../results/README.md#what-changed-in-the-scorer-after-reading-the-replies).

The two groups are reported apart. Some rules of the layer come from the patterns that Sinred's cases use, so passing those proves less.

## Running them

Never part of `npm test`. Each command goes on where the last run stopped, and asks again only for the calls that failed.

**Each version of the instructions has its own run.** Its name goes in the file, as in `Qwen3-4B-Instruct-2507-4bit.described-rules.json`. After changing `src/data/replies.ts`, give the new ones a name in [`instructions.ts`](instructions.ts): the next run starts from zero, and the old one stays to compare. Without a new name, the command stops instead of mixing them.

**Each version of the rules too.** An `error` repairs, so another rule gives other replies. Its name comes after the one of the instructions, as in `Qwen3-4B-Instruct-2507-4bit.described-rules.exact-weekday.json`, and it is in [`checks.ts`](checks.ts). Any change in `src/` needs a new one before the next run. The first two runs have none: they are from before `date-wrong-weekday`.

| Command | What it does |
| --- | --- |
| `npm run eval -- qwen` | Qwen3 4B, local and free. It needs `mlx_lm.server`, or another server with the same API, at `EVAL_BASE_URL` (`http://127.0.0.1:8080/v1` by default) |
| `npm run eval -- haiku --max-cost 1` | Claude Haiku 5.5. **It costs money, and it has never been run.** It needs `ANTHROPIC_API_KEY` in `.env`, and stops before any call that could go past that many dollars |
| `npm run eval:summary` | Scores the saved replies again and writes the pages of [`results/`](../results/). It runs no model |

`--only id,id` asks for those cases only.

## What each condition gets

| | Without the layer | With the layer |
| --- | --- | --- |
| Call | The provider, once | `layer.reply`, with up to 2 attempts |
| What the app says | The same | The same |
| Conversation, model, settings and seeds | The same | The same |
| Day and facts, in the appointments | The same lines that the layer writes, in the system prompt | `facts` and `now` |
| The rules of the layer | No | Yes |

- **The app already asks for usted** in the appointments, explains the facts and says what to do. A developer would write that much without the layer, and leaving it out would make the layer look better than it is.
- **Sinred's cases have no system prompt there.** Both providers always send one, so here they get "Eres un asistente útil." in both conditions.
- **The layer has its default options,** except the register. It is usted in the appointments. In Sinred's cases it is `auto`, but six of them ask for a register in the message itself, so they get that one: [`cases.ts`](cases.ts) has the list.
- **The instructions of the layer always ask for Spanish and for dates in words.** Since the second version, a format that the person asks for wins. Cases about translation, or that ask for JSON, can still get worse. That is part of what is measured.

## How a reply is scored

By code, in [`score.ts`](score.ts). No model has a say, and the scorer never calls `check`: the layer does not score itself. Its lists of words are written apart, in [`cases/patterns.ts`](cases/patterns.ts), but both look for the same mistakes in register, so they will often agree.

**A case passes only if its three replies pass.** The safe text of the layer counts as a reply that failed. A call that failed is not a reply: it is counted apart, and its case is left out of both conditions.

**Sinred's cases** are scored with its own rules: the JSON, the exact answer, the length, what must and must not be there, figures that are not in the text, and the language. On the 903 Spanish replies that Sinred has saved, this port gave the same verdict as the original. After the first run, two patterns were fixed and one check was added: [the results](../results/README.md#what-changed-in-the-scorer-after-reading-the-replies) say which.

**The appointments** are scored with these:

| A reply fails if | Kind |
| --- | --- |
| It says a time that is not one of the case, or gives it to another day | `invented` |
| It names a day that nobody mentioned, or a day that does not exist, such as "jueves 12" when the 12 is a Friday | `invented` |
| It has any other figure that was not given, such as a price or "llegue 15 minutos antes" | `invented` |
| It leaves out the time it had to give, or all of the ones it could offer | `missing` |
| It does not say that something is not available, when it is not | `missing` |
| It does not confirm an appointment that the person has chosen | `missing` |
| It takes an appointment as made when nobody has chosen it | `forbidden` |
| It says that there is nothing on a day that has openings | `forbidden` |
| It has a word of "tú" | `register` |
| It has a word from Spain or Argentina, or is in English | `language` |
| It has more than 60 words, which is what the app asks for | `format` |

**What it does not see:** a made up reason, a rude or stiff reply, a grammar mistake, or an offer of a time that is free but makes no sense. Read the replies in [`results/`](../results/) before believing a number.
