# Agent log

How this library was built with agents, what went wrong and how it was noticed. It all comes from the documents, the commits and the pull requests of this repository, from 2026-12-23 to 2026-12-26.

**How the work was split.** Agents wrote the code, the tests and the documents, one session, one branch and one pull request for each phase. The owner, a native speaker, decided what the library does, approved its Spanish, and gave the yes to everything public. Each phase starts by reading [`STATUS.md`](STATUS.md), because a new session remembers nothing.

## Phase 0: the plan

**The owner decided** the name, the first 18 rules, that the check digits of the CURP and the RFC stay out until there is an official source, and that `understand` does not guess intents. No code was written before that.

### The validator that could not be reused

The owner pointed at a CURP validator that already existed, to reuse its function and its 50 tests. Its header said that it was based on a GPL-3.0 project, and this library is MIT. All the tests were for the function that builds a CURP, and none for the one that validates.

**Noticed** by reading its license and its tests before copying a line.
**Rule:** read the license first, and what the tests call, not how many there are. [Decision 9](decisions.md#9-the-curp-validator-is-written-from-scratch) has the rest.

### A formula that everybody has and nobody signs

The algorithm of the check digits is on many sites. None of the official documents that were read has it.

**Noticed** by looking for the source of each rule before writing it.
**Rule:** what has no official source is not implemented, and the library says `checkDigit: "unverified"`.

## Phase 1: `check`

**The owner decided** that "Revisa su correo" is a warning with "usted". It can be an order in the wrong register or a correct statement about somebody else.

### Rules that worked on their own examples

The rules passed every example of the plan. On 420 real replies saved by Sinred, and on more made up ones, they failed with short dates, with fractions of a tablet and with "haz de His", which is a part of the heart and not an order. Two patterns were also slow on a text made to be slow.

**Noticed** by running them on text that nobody wrote for them.
**Rule:** the examples of a rule prove little, because the same agent wrote both. A rule that repairs has to be quiet on real text first.

## Phase 2: `understand`

**The owner approved** each reading, such as what "al rato" or "la quincena" mean. No official source says it.

### It could offer the day that the person ruled out

"El jueves no puedo" came back as that Thursday, with high confidence and no question. It was written down as a limit, and the phase was merged with it.

**Noticed** in the list of limits, and changed at the owner's request.
**Rule:** a limit that makes an app do the opposite of what it was asked is a bug, even when it is documented.

## Phase 3: `reply`

**The owner decided** that a provider that fails gives the safe text instead of an error, and asked for the optional `now`. The owner also approved the instructions, with a note in `STATUS.md`: a small model can copy the words that they name.

### An approval that was left out

The commit that recorded the owner's approval was not in the merged pull request, so `main` still said that the phase was waiting.

**Noticed** after the merge, and fixed with a pull request of its own.
**Rule:** look at what `main` says after merging, not at the branch.

## Phase 4: measuring

**The owner decided** not to spend on APIs. Only Qwen3 4B was measured, local and free, and Claude Haiku 5.5 never ran.

### The scorer was wrong in both directions

The 62 cases and their scorer were committed before any model ran. The first replies showed that it accepted "No tenemos horarios el jueves" when there were some, and rejected "no incluye la información", which was right. There were ten kinds of mistake.

**Noticed** by reading the replies, the ones that passed too.
**Rule:** a fix goes to both conditions, with a test, and the old score is told. With the first scorer the appointments went from 4 cases to 8, and with the fixed one from 4 to 9, so the conclusion is the same.

### The model copied the examples

The instructions showed pieces of a good reply, such as «25 de marzo de 2027» and «¿puede venir?». The model pasted them into replies about something else: 7 and 32 times in 186. One reply gave the price of the dollar "today" for that date.

**Noticed** by reading the replies. The score alone had gone up.
**Rule:** instructions for a small model describe the rule and do not show a piece of a reply. The text was not changed in that phase, because a fix made after seeing the score has to be measured again.

## After phase 4: two corrections

### The fix worked and the score did not improve

Without the examples the copies went to zero. The appointments went from 9 cases to 7, and a new mistake appeared: days that do not exist, such as "jueves 17 de marzo", in 9 of 57 replies. The copied date had been hiding it, because it had no day of the week.

**Noticed** by measuring all the cases again, and not only the ones that were fixed.
**Rule:** a fix is measured whole, and what it breaks is published next to what it fixes. Both runs are in [the results](../results/README.md).

### Two runs of the same thing were not the same

Without the layer nothing changed between those two runs, not even the seeds. Even so, 48 of 186 replies were different, and Sinred's cases went from 28 to 30.

**Noticed** by comparing the side that should not have moved.
**Rule:** a gap of two cases says nothing, in either direction.

### The rule stopped the wrong days, and the repairs did not work

The new rule found 33 wrong dates in the 744 saved replies, and no right one. An earlier version also reported "viernes 1 de octubre", said in March and right, so the window for the year was made wider.

In a new run it stopped 9 replies. The model repaired none of them well. In 7 the date was right and only the weekday was wrong, and it did not change just that. 7 of the 9 ended in the safe text and 2 in another wrong day.

**Noticed** by scoring the replies after the repair, and not only the first attempt.
**Rule:** finding a mistake and getting it repaired are two different claims. The README makes only the first one.

## Phase 5: getting ready to publish

### A check on Node 20 that ran on Node 24

The package was checked with Node 20 first in the path. `npm` came from a version manager, which quietly changed back to Node 24, and everything passed.

**Noticed** because the check ends by printing the version of Node that ran it.
**Rule:** a check says where it ran. That is why its last line is not only "ok".

### The gate for English stopped its own author

`npm run english` fails if there is Spanish outside the data. It first found two older documents, and then the script that checks the package, which the same agent had just written.

**Noticed** by the gate.
**Rule:** every new check is broken on purpose before it is trusted. This one, the package, the README and the example were broken in 28 ways, and 27 failed. The other one was a wrong path to the types, which TypeScript finds anyway.

### An empty package that installed without an error

`npm publish` ended well and npm answered 200, but what it served was `0.0.0-stage`, a placeholder with two files. `npm install` accepted it. Only the snippets failed, because there was nothing to import. The real 0.1.0 replaced it a bit more than a minute later.

**Noticed** by running the README on the package installed from npm.
**Rule:** after publishing, check the version and run something. That it installs is not enough.

### A free name that npm did not accept

`es-mx` answered 404, and so did the same name with other punctuation, so it looked free. When the owner published, npm refused it for being too similar to `esm`. That filter only runs on a real publish. The package is now `@isaimartinez/es-mx`.

**Noticed** by the owner, in the last step.
**Rule:** a 404 says that nobody has the name, not that npm will give it. A name under the user of the account avoids that filter.

### The last command had never been run as it was written

`npm publish --dry-run` stopped twice, for two different reasons. The agent had tried it with `--ignore-scripts`, to go faster, and had run its checks apart. The second time, the option `--dry-run` reached the `npm pack` that the check of the package runs inside, and it left no tarball.

**Noticed** by the owner, following the steps of [`publishing.md`](publishing.md).
**Rule:** the steps for somebody else are tried exactly as they are written. The shortcut skipped the part that was broken.

### Two tests that failed only in a real terminal

The first time that `npm publish --dry-run` stopped, the same tests had passed in CI and in every run of the agent. In a terminal, `node --test` asks for colors, and two tests of the README compared a text that now had color codes inside.

**Noticed** by the owner, in the last step before publishing.
**Rule:** what the owner will run in a terminal is tried in a terminal. CI does not have one.

### The scripted example, with a real model

The example runs with a script by default. When it was run once with Qwen3 4B, the first reply said "jueves 17 de marzo", the repair answered "miércoles 16 de marzo", and the person got the safe text. It is the same failure that the results describe, in a conversation that is not in the evals.

**Rule:** the README says that those replies are scripted, next to the command.

## After phase 5: the exact message

### The date came back right, and the reply did not

The message of the rule now says which day to write. In a trial with 4 made up replies, the model repaired the 12 tries whole. In the evals it fixed the 7 dates that it was given, and in 3 of them it sent back little more than the date. The library lets those through, because no rule looks at what is missing.

**Noticed** by reading each repair next to its first attempt.
**Rule:** a trial written to try a fix says that it can work. How often it does comes from the cases that were there before.

### The trial did not look like the app

The lost text did not appear in 24 tries with longer replies. It appeared in 13 of 42 when the trial got instructions from an app, such as a limit of words, as the evals have. With that, the new text could be chosen on some replies and confirmed on others.

**Noticed** by comparing what the model gets in the trial and in the evals.
**Rule:** reproduce the failure before fixing it. A trial that cannot fail does not choose anything.

### The scorer passed a reply that contradicts itself

"Martes 16 no tiene horarios abiertos. Su atención será el martes 16" counted as saved. The score was 10 of 19, and it is 9.

**Noticed** by reading the 9 repairs, also the ones that passed.
**Rule:** when a change is good for the score, read what passed too.

## Version 0.2, phase 2: the playground

**The owner approved** the look before any code, from images made with real findings of the library.

### Six broken pages that were caught by a broken test

To close a gap, a test got one more measure. It was wrong and it always failed, so all 6 pages that were broken on purpose looked caught. With the test fixed, one of them passed.

**Noticed** because the 6 failed in the same test, and by running it on the page that was right.
**Rule:** run the tests on the right code before breaking it. A test that always fails proves as little as one that never does.

### Marks that could move without a test failing

The words are in a `textarea` and the marks go where a hidden copy of the text says. When the copy broke its lines somewhere else, every test passed, because the two boxes still had the same size.

**Noticed** by breaking the copy on purpose.
**Rule:** when two things have to match, compare what makes them match, and not only their outline.

## What kept it honest

- **Cases before models.** They were committed before the first run.
- **Breaking the code on purpose.** Phases 2 and 3 broke it in 125 and 95 ways, and the rule about weekdays in about 40. A test that never fails proves nothing.
- **Documents that run.** The tests read the tables of the rules and of the readings, the figures of the results, and the README.
- **A native speaker.** The same agent writes a rule and its tests, so it cannot be the one that says if the Spanish is right.
