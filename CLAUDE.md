# es-mx

A TypeScript library that puts a Mexican Spanish layer on top of any model. Start every session by reading this file and [`docs/STATUS.md`](docs/STATUS.md).

| Where | What |
| --- | --- |
| `docs/STATUS.md` | Phases, what each one must deliver, open questions and risks |
| `docs/decisions.md` | Modules, public API, names, and why |
| `docs/rules.md` | Every check, with examples that fail and that pass |
| `docs/sources.md` | The official source of each official rule |
| `docs/agent-log.md` | What went wrong while building it, and the rule that it left |
| `docs/publishing.md` | The steps to publish on npm, for the owner |

## Rules

- **One phase per session,** with one branch and one pull request. At the end, update `docs/STATUS.md` and stop.
- **Synthetic data only.** No real names, CURPs, RFCs or phone numbers. Every example is made up and marked as fictional.
- **No official rule from memory.** It needs a source in `docs/sources.md`, with its link and date. If it cannot be confirmed, say so and do not implement it.
- **Do not overpromise.** The checks catch patterns, not meaning.
- **No network in unit tests.** Providers are mocked. A real model runs only through an explicit command.
- **Ask first** before a run against the Anthropic API (with its estimated cost), `git push`, creating the remote repository and `npm publish`.
- **English everywhere:** code, docs, commits and GitHub. Spanish appears only as language data, in test cases, in the messages users read, and in docs as a quoted phrase, such as "al rato".
- **Do not copy code without checking its license.** This repository is MIT. See decision 9.
- Strict TypeScript, no `any`, ESM. Commits follow Conventional Commits.
- A check is not trusted until it has been seen failing.
