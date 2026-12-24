# Status

**Now:** phase 0 is written and waits for the owner's approval. There is no code.

**Goal:** a small open source library that makes any model more reliable in Mexican Spanish. The first real use will be an appointment bot for medical offices, but the library knows nothing about WhatsApp or appointments.

## Waiting for the owner

| # | Question | Proposal |
| --- | --- | --- |
| 1 | Which name? | `es-mx`. The other two are in [decision 1](decisions.md#1-name) |
| 2 | Are the rules right for a native speaker? | The 18 in [`rules.md`](rules.md). Two need an opinion: "coger el teléfono" and "conducir" |
| 3 | What to do with the CURP check digit, whose formula is not in any official source found? | Leave it out until there is a source. See [decision 9](decisions.md#9-the-curp-validator-is-written-from-scratch) |
| 4 | Can `understand` stop returning `intents`? | Yes. See [decision 4](decisions.md#4-changes-to-the-target-api) |

## Phases

One branch and one pull request each. Nothing is pushed without the owner's yes.

| Phase | Work | Done when |
| --- | --- | --- |
| **0. Plan**, waiting for approval | These documents | The owner approves them |
| **1. `check`** | The rules engine, the approved rules, the command line (`npx es-mx check "texto"` and `--file`) | Every rule has tests that pass and tests that fail, and the known false positives are tested |
| **2. `understand`** | Times, rest days, money and IDs, each with `confidence` and, if ambiguous, `clarify` | Table tests with a fixed `now`, and every official rule has its source |
| **3. `reply`** | The instructions, two providers, and generate, check, repair, fall back | Tests with a fake provider that fails on purpose and then gets it right. Attempts, latency and tokens are recorded |
| **4. Measure** | Sinred's 43 Spanish cases and 15 to 20 new ones, with and without the layer, on Qwen3 4B and Claude Haiku 5.5 | Real results in `results/` for both, and a summary that says so if the layer does not help |
| **5. Publish** | README, a simulated conversation in `examples/`, CI with a badge, `docs/agent-log.md`, and the package ready | Anyone can install it and run the example by following the README. `npm publish` waits for the owner's yes |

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
