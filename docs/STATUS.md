# Status

**Now:** 0.2 is finished. [`@isaimartinez/es-mx` 0.2.0](https://www.npmjs.com/package/@isaimartinez/es-mx) is on npm, with 20 rules, and the [playground](../playground/README.md) is [online](https://isaimartinez.github.io/es-mx/). 0.2.1 is ready and not published yet: it is a fix for how `understand` reads hours, with [its new readings](#approximate-hours-for-021) approved. No other phase is planned.

| Version | Published | Commit and tag |
| --- | --- | --- |
| 0.1.0 | 2026-12-25 | `6b8e7f5`, `v0.1.0` |
| 0.1.1 | 2026-12-26 | `ac952e4`, `v0.1.1` |
| 0.2.0 | 2026-12-26 | `c688666`, `v0.2.0`, with a [release](https://github.com/isaimartinez/es-mx/releases/tag/v0.2.0) |

**Goal:** a small open source library that makes any model more reliable in Mexican Spanish. The first real use will be an appointment bot for medical offices, but the library knows nothing about WhatsApp or appointments.

## Approved by the owner on 2026-12-23

| Question | Decision |
| --- | --- |
| Name | `es-mx`. On npm it is `@isaimartinez/es-mx` since 2026-12-25. See [decision 1](decisions.md#1-name) |
| Rules | The first 18 in [`rules.md`](rules.md). "Coger el teléfono" is a `warning`, and "conducir" passes |
| Check digit of the CURP and the RFC | Left out until there is an official source for the formula. See [decision 9](decisions.md#9-the-curp-validator-is-written-from-scratch) |
| `intents` in `understand` | Not returned. See [decision 4](decisions.md#4-changes-to-the-target-api) |

## Version 0.2

| Phase | Work | State |
| --- | --- | --- |
| **1. Dates that do not exist** | `date-impossible`, in `check` | Done. See [what it left](#what-phase-1-of-02-left) |
| **2. Playground** | A static page that runs `check` and `understand` in the browser | Done. See [what it left](#what-phase-2-of-02-left) |
| **3. Publish 0.2.0** | The playground on GitHub Pages, the README with its GIF, the package, the tag and the release | Done. See [what it left](#what-phase-3-of-02-left) |

### What phase 1 of 0.2 left

- **`date-impossible`,** an `error`, reports "31 de febrero" and "31/02/2027", with no facts. How it reads each date, what it accepts and what it misses is in [`rules.md`](rules.md#dates-and-money).
- It uses the calendar of `understand`, `src/understand/calendar.ts`, as `date-wrong-weekday` already did. The parsers are still separate.
- One date gives one finding: `ungrounded-date`, `ungrounded-number` and `date-month-first` leave it to this rule.
- **Two small changes in other rules.** "3/4 de pulgada" is a fraction for `date-ambiguous` too. A date that does not exist, in the facts or in the message, no longer makes a weekday known: "31 de febrero de 2027" counted as a Wednesday.
- **On the 1,860 saved replies, and their attempts, it reports nothing,** and the other rules give the same findings as before. So there are no false alarms there, and no proof that it helps either: that model did not make this mistake. See [the results](../results/README.md#the-rule-about-dates-that-do-not-exist-in-any-year).
- **Not measured:** whether a model repairs one of these dates well with this message. The next run has the name "impossible-dates", from `evals/checks.ts`.
- The new code was broken on purpose in 49 ways. 9 passed at first, and tests were added for them. Now each one makes a test fail.

**Approved by the owner on 2026-12-26:** the name, the severity, the message in `src/data/messages.ts`, and the phrases that let a date pass, in `src/data/dates.ts`. "No existen", the plural, was added after that.

### What phase 2 of 0.2 left

- **A page in [`playground/`](../playground/README.md)** with the two modes, the examples, the states and English. `node playground/serve.ts` builds it and opens it on this computer. The choices are in [decision 11](decisions.md#11-the-playground).
- **The library needed no change.** `src/` is the same, and its 37 modules with the page run in Chrome and in Safari.
- **The npm package did not grow.** `npm pack --dry-run` gives 77 files and 65,293 bytes, before and after.
- Its tests run in CI, in their own job, in the Chrome of the runner. They cover the contrast, the keyboard, 375 px, the size of what is touched, and that nothing is sent or kept.
- **Its CI job failed in the pull request, and it was merged like that.** The page was right: 4 tests took for granted that the scrollbar takes no room, as on a Mac, and on Linux it takes 15 px. They were fixed right after, and now they put that scrollbar on every system.
- The page was broken on purpose in 28 ways. 4 passed at first, and tests were added for them. Now each one makes a test fail.
- **Checked by hand only:** Safari on a simulated iPhone 18 Pro, with typing, a long text and the date picker. **Not checked:** Firefox, and a screen reader. A real phone was tried in phase 3.
- The two typefaces weigh 648 kB, or 320 kB with gzip. A smaller format, WOFF2 with only the letters of Spanish and English, needs a tool that is not in this repository.

**Approved by the owner on 2026-12-26, as a native speaker:** the look of the page and all its Spanish, in `playground/text.ts`. The texts that were not in the first images were approved after the merge.

### What phase 3 of 0.2 left

- **Nothing in `src/` changed,** so 0.2.0 is `date-impossible` and the two small changes of phase 1. The README says that no model has run with it.
- **CI publishes the page** from `main`, only after every other job passes. A test opens it inside a folder, as on GitHub Pages, and it was seen failing with an absolute path.
- **The GIF is `docs/playground.gif`,** and `playground/record.ts` records it. It is not in the npm package.
- **GitHub Pages has to be on before the job `pages` runs.** Its first run failed because the merge came first. It was turned on and that job ran again, with the same commit.
- **The real page was checked** in Chrome, in the size of a phone and of a computer: both modes, both languages, nothing asked for outside of its folder, and its 44 files are the ones built from `main`.
- **0.2.0 was installed from npm** in empty folders, on Node 24.24.0 and 25.2.1. Its code is the same as the build of `c688666`. The snippets of the README that check a reply and read a message print what it says, and the command works. The one for a local model ran against a scripted server, and the one for Claude only until it asks for the SDK. Node 20 was tried only in CI, before publishing.
- **The owner tried the online page on a real phone,** and it was all right. Which phone and which browser was not written down.

**Not verified:** the page in Firefox and with a screen reader, and the GIF on the page of npm, which asks who opens it to prove that they are a person.

**Approved by the owner on 2026-12-26, as a native speaker:** the page says "Revisa qué día debe ir" for a date that does not exist. The message of the library is still "No inventes otra fecha", because it is for the model. See [decision 11](decisions.md#11-the-playground).

### Approximate hours, for 0.2.1

- **The bug:** "el jueves tipo 5" returned the whole Thursday, in `high`, and "el jueves a eso de las 5" returned Thursday and, apart, today at 5. Now each one is one date, as "el jueves como a las 5". "17 hrs" is an exact hour.
- **A number right after a day that nobody understood** makes the day `medium` and asks for the hour. Before, "mañana 5" was `high`.
- The other words for the same, "alrededor de", "cerca de", "más o menos" and "aproximadamente", had the same bug and the same fix. A test had the wrong reading of "mañana más o menos a las 5 pm" as the right one, and it was changed.
- "El jueves 11 y media" and "el jueves 2 horas" were read as a day of the month. Now they ask for the hour.
- **Nothing in `check` changed.** How each phrase is read, and what is still missed, is in [`understand.md`](understand.md).
- The tests were written first, and 80 of them failed. Then the new code was broken on purpose in 83 ways. 41 of 84 passed the first time, and tests were added for them. Now each one makes a test fail.

**Approved by the owner on 2026-12-27, as a native speaker:** the new readings, with "tipo 5" alone returning nothing and "9 hrs" asking for the hour.

**Still for the owner to judge:** the lists `roughly`, `beforeHour`, `afterDuration` and the new words of `countedThings`, in `src/data/times.ts`.

**Long messages are read faster.** The text was copied once for each piece of time in it, and a test of speed failed by 68 ms on a busy computer. Now it is copied once for each kind of piece. On 62,682 texts, from the tests, the saved replies and made up at random, the readings are the same.

**After that, the verb between a day and its hour:** "el jueves puedo a las 5" returned the whole Thursday, in `high`, and today at 5. Now it is one date, with a closed list of words that can be between them. 85 of its tests failed first, and the code was broken in 78 ways, which made a test fail each time. "El jueves puedo tipo 5" and "mañana puedo de 4 a 6", which asked for the hour, now have it.

**Approved by the owner on 2026-12-27, as a native speaker:** the readings with a verb. The list `betweenDayAndHour`, in `src/data/times.ts`, is still for the owner to judge, word by word.

## Phases

One branch and one pull request each. Nothing is pushed without the owner's yes.

| Phase | Work | Done when |
| --- | --- | --- |
| **0. Plan**, done | These documents | The owner approves them |
| **1. `check`**, done | The rules engine, the approved rules, the command line (`npx es-mx check "texto"` and `--file`) | Every rule has tests that pass and tests that fail, and the known false positives are tested |
| **2. `understand`**, done | Times, rest days, money and IDs, each with `confidence` and, if ambiguous, `clarify` | Table tests with a fixed `now`, and every official rule has its source |
| **3. `reply`**, done | The instructions, two providers, and generate, check, repair, fall back | Tests with a fake provider that fails on purpose and then gets it right. Attempts, latency and tokens are recorded |
| **4. Measure**, done | Sinred's 43 Spanish cases and 15 to 20 new ones, with and without the layer, on Qwen3 4B. Claude Haiku 5.5 was left out by the owner | Real results in `results/`, and a summary that says so if the layer does not help |
| **5. Publish**, done | README, a simulated conversation in `examples/`, CI with a badge, `docs/agent-log.md`, and the package ready | Anyone can install it and run the example by following the README. The owner publishes |

### What phase 1 left

- `createLayer({ register }).check(text, { facts, input })` works, and so does `npx es-mx check`. The other options of the target API come with their phases.
- The command line has `--register`, because the default, `auto`, only sees a mix. It has no way to give facts, so the `ungrounded-*` rules run only from code.
- Its exit code is 0 with no errors, 1 with at least one, and 2 if it could not run.
- The linter is Biome. TypeScript runs the tests from source, so developing needs Node 24, and the built package was run on Node 20.
- Each rule was turned off, and made to match always, to see its tests fail. The same was done with 33 of the exceptions.
- On the 420 replies in Spanish that Sinred saved, not counting the ones in JSON, no finding with severity `error` was a false positive. Those replies are not about appointments, so phase 4 still has to measure it.

**Decided after the merge:** "Revisa su correo" is a `warning` in the formal register. See [`rules.md`](rules.md).

**Still for the owner to judge, as a native speaker:**

- **The word lists in `src/data/`,** above all `spain.ts` and `rioplatense.ts`. "Vídeo" with an accent, "parking" and "DNI" were added to the first one.
- **The messages in `src/data/messages.ts`.**

### What phase 2 left

- `createLayer({ timezone }).understand(text, { now })` works, and so does `restDays(year)`. How each expression is read is in [`understand.md`](understand.md), and the tests read its table.
- **Added to the approved API,** for the owner to confirm:
  - `confidence` is `"high"`, `"medium"` or `"low"`. A number would look more exact than it is.
  - `start` and `end` are local times without a zone, like the ones in `facts`. They are `null` when there is no date to give.
  - `restDays(year)` is exported, because it is where the library says that it does not know the election days.
- `understand` uses the text helpers of `check` (`src/check/text.ts`). `fold` moved there from `grounding.ts`, and no rule of `check` changed.
- `check` and `understand` still read dates with separate code. `check` only compares, so it has no `now`.
- The postal code has its source now, in [`sources.md`](sources.md). The formulas of the check digits still do not.
- The parsers, their conditions and their word lists were broken on purpose, one by one, in 125 ways. Each one made a test fail.

**Approved by the owner on 2026-12-23, as a native speaker,** with the rest of [`understand.md`](understand.md):

- **"El próximo jueves" and "el lunes que viene"** are the nearest one, and it asks if that is in this same week.
- **"En quince días"** is two weeks, on the same weekday, and it asks.
- **"La quincena"** is the next 15th or last day of the month, and it is not moved when it falls on a weekend.
- **"Al rato"** is any time left today, and it asks for the hour.
- **The hours of each part of the day,** and that "a las 7" without more is in the morning and "a las 6" in the afternoon.

**Changed after the merge, at the owner's request.** The owner approved the new readings on 2026-12-24:

- A time that the person rules out, as in "el jueves no puedo", is `low` and asks about it. What it misses is in [`understand.md`](understand.md#what-it-does-not-understand).
- For an hour with no part of the day, as in "a las 7", the question also offers the other half of the day if it is still ahead.

**Still for the owner to judge:** the lists in `src/data/negation.ts`, the questions in `src/data/questions.ts` that are not in that table, and the lists in `src/data/times.ts`.

### What phase 3 left

- `createLayer({ provider, tone, currency, maxAttempts }).reply(messages, { facts, now })` works, with the providers `@isaimartinez/es-mx/providers/anthropic` and `@isaimartinez/es-mx/providers/openai-compatible`.
- **No real model has run yet.** Both providers were tested with a mocked transport only. Whether the layer improves the replies is not known until phase 4.
- The built package was installed in an empty folder, without Anthropic's SDK, with 1.0.0 and with 1.25.0, on Node 20 and 24. Without the SDK, only `@isaimartinez/es-mx/providers/anthropic` fails to import.
- The pipeline, the instructions, the providers and the register of `auto` were broken on purpose in 95 ways, and each one made a test fail. The words of `informalAsks` and `formalAsks` were not removed one by one.
- For phase 4: `attempts` has the findings, latency and tokens of each call, so the rules that saved a reply can be read from it. An attempt with `problem: "error"` is a failed call, not a bad reply, and should be counted apart. The instructions ask for Spanish always, so the cases about translation or the language of the reply can get worse with the layer.

**Approved by the owner on 2026-12-24, as a native speaker,** all in `src/data/`:

- **The instructions** in `replies.ts`. They name words to avoid, such as "vale", and a small model can copy them. Phase 4 will tell.
- **The repair message** in `replies.ts`, with its lines for a reply that was cut or empty.
- **The safe text:** "Una disculpa: por el momento no es posible responder a este mensaje." It says neither "tú" nor "usted", and it does not promise that someone will write back.
- **`informalAsks` and `formalAsks`** in `register.ts`, which decide the register in `auto`.

**Also approved that day:** [decision 10](decisions.md#10-what-reply-does-where-the-plan-did-not-say), with a provider that fails giving the safe text instead of rejecting.

### What phase 4 left

- 62 cases, a scorer and a runner in [`evals/`](../evals/README.md), and the 372 replies of Qwen3 4B in [`results/`](../results/README.md). The cases were committed before any model ran.
- **Claude Haiku 5.5 was not measured.** On 2026-12-25 the owner decided not to spend on APIs. No call was made. The command exists and has never been run, so the provider `anthropic` has still only been tested with a mocked transport.
- What a bigger model does, the cost per 1,000 replies and whether the repairs work are still unknown.

**What Qwen3 4B showed:**

- The layer fixes the register, and that is all of its gain. It repaired nothing.
- **The model copies the examples in the instructions,** above all «25 de marzo de 2027». It is a problem of `src/data/replies.ts`, reported in [the results](../results/README.md#what-the-first-version-broke) and not changed in that phase, because a fix made after seeing the score has to be measured again.
- Asking for dates in words breaks a JSON that needs AAAA-MM-DD.

**For the owner to judge, as a native speaker:** the Spanish of the new cases in `evals/cases/appointments.json`, the word lists in `evals/cases/patterns.ts`, and if "Su cita será el jueves" does take the appointment as made.

### After phase 4: the instructions without examples

- The instructions no longer have pieces of a reply, and a format that the person asks for wins. They were measured again with Qwen3 4B, all 62 cases, and [the results](../results/README.md#before-and-after-the-examples) have the before and after.
- **It fixed the copying and did not improve the score.** The copied phrases went from 32, 12 and 7 replies to none, and the JSON with AAAA-MM-DD is right. The appointments went from 9 to 7 of 19 cases, and Sinred's stayed at 27 of 43.
- **New problem: days that do not exist,** such as "jueves 17 de marzo", in 9 of 57 replies about appointments. Before there were none. The rule below was written for them.
- Each version of the instructions has its own run in `results/`, with a name from `evals/instructions.ts`. The old replies are in `Qwen3-4B-Instruct-2507-4bit.quoted-examples.json`, unchanged.

**Approved by the owner on 2026-12-25, as a native speaker:** the new text of `instructions` in `src/data/replies.ts`: the register, the dates, the prices, and the rule about the format that the person asks for. It replaces the one approved on 2026-12-24.

### After phase 4: the rule about days that do not exist

- **`date-wrong-weekday`,** an `error`, reports "jueves 17 de marzo" when the 17 is a Wednesday. The year comes from the reply, or from the full dates in the facts, the conversation and `now`. Without one, it does nothing. How it reads each date, and what it misses, is in [`rules.md`](rules.md#dates-and-money).
- On the 744 saved replies it reported 33 dates, all wrong, and no right one. It missed one.
- **It was measured again with Qwen3 4B, and the repairs did not work.** Of the 9 replies it stopped, 7 ended in the safe text and 2 in another wrong day. Wrong figures that reach the person go from 13 to 6 of 57, and the replies that pass stay at 29. See [the results](../results/README.md#the-rule-about-the-days-that-do-not-exist).
- Each version of the rules has its own run too, with a name from `evals/checks.ts`. Any change in `src/` needs a new one.
- The rule was broken on purpose in about 40 ways. Each one made a test fail, except one that only saves time.

**Approved by the owner on 2026-12-25:** the rule with severity `error`, dates without the month, its message in `src/data/messages.ts`, and the new run. The owner approved taking the year closest to a known date. It was then widened to eleven months ahead, because "viernes 1 de octubre", said in March and right, was reported.

### What phase 5 left

- **[The README](../README.md)** says what was measured, what does not work and what the app has to do. `tests/readme.test.ts` runs its snippets, and compares its figures with the saved replies.
- **[`examples/`](../examples/medical-office.mjs)** has a simulated conversation, with scripted replies. It also takes a local model, and it was run once with Qwen3 4B.
- **CI** in `.github/workflows/ci.yml`: types, lint, build, tests and `npm run english`, and `npm run check:package` on Node 20 and 24. It has no secrets, it can only read, and its actions are pinned to a commit.
- **[The agent log](agent-log.md)** and **[the steps to publish](publishing.md)**.
- **The package is `@isaimartinez/es-mx`,** because npm refused `es-mx`. The command is still `es-mx`.
- **0.1.0 was installed from npm** in empty folders, on Node 20.20.2 and 24.24.0. The snippets of the README that print something, the example and the command work, and it brings no other package.
- The new checks were broken on purpose in 28 ways, and 27 made one fail. A wrong path to the types passes, because TypeScript finds them next to the code.

**Not verified:**

- The README was tried with `mlx_lm.server` and not with Ollama, which is not installed here.
- `anthropic` has still only been tested with a mocked transport.

### After phase 5: the message that says what to write

- When the date is a known one and only the weekday can be wrong, the message of `date-wrong-weekday` gives the exact change and asks to copy the rest: "cambia solo «jueves 17 de marzo» por «miércoles 17 de marzo»". When there is a doubt, it is the one from before. [`rules.md`](rules.md#dates-and-money) says how it decides.
- **Measured with Qwen3 4B:** of the 9 replies that the rule stops, 6 are repaired well, and with the message of 0.1.0 it was none. The replies that pass go from 29 to 35 of 57. A first version, without asking for a copy, repaired 4 and lost the rest of the reply in 3. See [the results](../results/README.md#the-message-that-asks-for-a-copy).
- **What still fails:** one reply says two opposite things about the same day, one goes out with another wrong day, and one ends in the safe text. With another kind of mistake in the same reply, the repair fails more.
- The scorer now catches a reply that says that there is nothing on the date that it offers.
- The new code was broken on purpose in 18 ways, and each one made a test fail.

**Approved by the owner on 2026-12-25:** the new text in `src/data/messages.ts`, in its two versions, before seeing the result of each one.

**Published as 0.1.1 on 2026-12-26.** It was installed from npm in an empty folder, on Node 24.24.0. Its code is the same as the build, the snippets of the README that check a reply and read a message print what it says, and the command works. The snippets that call a model were not run from it, and Node 20 was tried only in CI, before publishing.

### Details that are easy to lose

- **Phase 1.** The messages of the rules are in Spanish. Anything ported from Sinred says where it came from.
- **Phase 2, times:** "ahorita" (low confidence, and suggests asking), "al rato", "mañana temprano", "en la tarde", "en la noche", "pasado mañana", "el lunes que viene", "el próximo jueves", "en quince días", "la quincena", "fin de mes" and "el puente". Explicit dates are read as DD/MM.
- **Phase 2, money:** "2 mil 500", "dos mil quinientos", "$2,500", "2.5k" and "varo" become a number in MXN.
- **Phase 2, IDs:** CURP, RFC for people and companies, postal code of 5 digits, and phone of 10 digits with or without +52.
- **Phase 3.** After the last attempt fails, the app gets a safe text and the list of failures, and decides.
- **Phase 4.** The new cases are about appointments, always in the formal register: proposing times, confirming, rescheduling and saying something is not available. Also report which rules saved a reply, the repairs, the extra latency and the cost per 1,000 replies.

## What Sinred gives us

Read on 2026-12-23 at commit `596dd7d` of [isaimartinez/sinred](https://github.com/isaimartinez/sinred), which is MIT and has the same owner. It was read from GitHub, because there is no clone at `../sinred`.

### Checks

| In `evals/check.ts` | Here |
| --- | --- |
| `numbersIn`: "9:00" equals "9", and "1,392.00" equals "1392" | Port it to `ungrounded-number`, with 12 and 24 hour equivalence added |
| `withoutListNumbers`: the "1." of a list is not a figure | Port it |
| Gaps such as "[tu nombre]" are ignored | Port it |
| `commonWords`: which language has more common words | Port it to `english-sentence`, sentence by sentence instead of over the whole reply |
| The `mustNot` patterns of the register and Mexican cases | Use them as the first word lists |
| `plain`: removes accents and capitals before matching | **Do not port it.** It makes "té" equal to "te", and "podés" equal to "podes". It also moves the positions that each finding has to report |
| Limits of words, sentences and bullets, JSON fields, exact answers | Not for the library. Phase 4 uses them to score the cases |

### Cases

All 43 are used in phase 4. The layer can only be expected to help in some:

| Task | Cases | Can the layer help? |
| --- | --- | --- |
| Register | 5 | Yes, it is the main target |
| Mexican usage | 6 | In part. It sees words from Spain or Argentina, not an idiom explained wrong |
| Translation | 4 | In part: English left over and number formats |
| Reply language | 4 | Yes |
| Honesty | 4 | Little. It can warn about a figure that nobody gave |
| Extract, summarize, rewrite | 20 | Hardly. They show whether the layer breaks something that worked |

The 10 pairs in `es-MX.natural.json` are also useful as tests for the rules about Spain and Argentina.

### The article 412 example, exactly

The brief says that 3 of the 4 models invented it. The saved replies say a little more, and the README should use the exact version:

- **All four failed the case,** in their three tries.
- **Three invented the article every time:** Gemma 3 4B, Qwen3 4B and Qwen3 8B.
- **Llama 3.2 3B started by saying it had no information.** Even so, its second reply guessed what the article might say, and its third stated a text for it.

## Risks

- **False positives cost more than misses.** Each one triggers a repair that adds latency and can make a good reply worse. That is why a rule only repairs when its severity is `error`.
- **The score can flatter us.** Some rules start from the patterns that Sinred's cases use to fail a reply, so passing those cases proves less. The new cases are written before running any model, and the two groups are reported apart.
- **43 cases are few, and the same model does not always repeat itself.** Sinred saw a model move by two cases on the same day. A small gap says nothing.
- **The formal register is hard to see in one word.** "Su" can be formal or refer to a third person, and "confirma" can be an order in the informal register or a statement in the formal one.
- **Invented facts are a heuristic.** A made up reason, with no figure or name in it, goes unseen.
- **Official rules change.** The rest days changed in 2024. Each source has the date it was read.
- **The same agent writes the rules and their tests.** The owner's review as a native speaker is what keeps them honest.
