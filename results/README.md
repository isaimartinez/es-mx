# Results

**Only one model was measured: Qwen3 4B, local and free.** Claude Haiku 5.5 was planned too, and the owner decided not to pay for an API. So nothing here says what the layer does with a bigger model, or what it costs.

**With Qwen3 4B, the layer helps where the reply has to be de usted, and nowhere else that can be told apart from chance.** In the appointments it passes 9 of 19 cases instead of 4, and in Sinred's cases 27 of 43 instead of 30.

**The instructions were changed once, and the score did not improve.** The model had copied their examples, so the second version describes the rules without them. The copying is gone, and so is a broken JSON. In exchange, the model gives more wrong dates: [before and after](#before-and-after-the-examples).

**A rule stops the days that do not exist, and Qwen3 4B repairs them only when it is told what to write.** It stops 9 replies. With the first message none was repaired well. With one that gives the exact date, 4 are. With one that also asks to copy the rest, 6 are. [What the rule did](#the-rule-about-the-days-that-do-not-exist), [what the exact message did](#the-message-that-says-what-to-write) and [what asking for a copy did](#the-message-that-asks-for-a-copy).

<!-- figures: npm run eval:summary -->

| Model | Instructions | Group | Cases, without | Cases, with | Replies, without | With, before repairs | With | Extra time, median | Cost per 1,000 replies |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [Qwen3-4B-Instruct-2507-4bit](Qwen3-4B-Instruct-2507-4bit.quoted-examples.md) | quoted-examples | Sinred | 28 of 43 | **27 of 43** | 96 of 129 | 90 | **90** | +0.02 s | free, local |
| [Qwen3-4B-Instruct-2507-4bit](Qwen3-4B-Instruct-2507-4bit.quoted-examples.md) | quoted-examples | Appointments | 4 of 19 | **9 of 19** | 15 of 57 | 30 | **30** | -0.03 s | free, local |
| [Qwen3-4B-Instruct-2507-4bit](Qwen3-4B-Instruct-2507-4bit.described-rules.md) | described-rules | Sinred | 30 of 43 | **27 of 43** | 99 of 129 | 87 | **87** | +0.05 s | free, local |
| [Qwen3-4B-Instruct-2507-4bit](Qwen3-4B-Instruct-2507-4bit.described-rules.md) | described-rules | Appointments | 4 of 19 | **7 of 19** | 15 of 57 | 29 | **29** | -0.11 s | free, local |
| [Qwen3-4B-Instruct-2507-4bit](Qwen3-4B-Instruct-2507-4bit.described-rules.exact-weekday.md) | described-rules, exact-weekday | Sinred | 30 of 43 | **27 of 43** | 99 of 129 | 87 | **87** | +0.04 s | free, local |
| [Qwen3-4B-Instruct-2507-4bit](Qwen3-4B-Instruct-2507-4bit.described-rules.exact-weekday.md) | described-rules, exact-weekday | Appointments | 4 of 19 | **8 of 19** | 15 of 57 | 29 | **33** | -0.11 s | free, local |
| [Qwen3-4B-Instruct-2507-4bit](Qwen3-4B-Instruct-2507-4bit.described-rules.weekdays.md) | described-rules, weekdays | Sinred | 30 of 43 | **27 of 43** | 99 of 129 | 87 | **87** | +0.05 s | free, local |
| [Qwen3-4B-Instruct-2507-4bit](Qwen3-4B-Instruct-2507-4bit.described-rules.weekdays.md) | described-rules, weekdays | Appointments | 4 of 19 | **7 of 19** | 15 of 57 | 29 | **29** | -0.09 s | free, local |
| [Qwen3-4B-Instruct-2507-4bit](Qwen3-4B-Instruct-2507-4bit.described-rules.whole-reply.md) | described-rules, whole-reply | Sinred | 30 of 43 | **27 of 43** | 99 of 129 | 87 | **87** | +0.04 s | free, local |
| [Qwen3-4B-Instruct-2507-4bit](Qwen3-4B-Instruct-2507-4bit.described-rules.whole-reply.md) | described-rules, whole-reply | Appointments | 4 of 19 | **9 of 19** | 15 of 57 | 29 | **35** | -0.09 s | free, local |

<!-- end of figures -->

A case passes only if its three replies pass. "Before repairs" is the first attempt with the layer. How it was measured, and what prompt each side got, is in [the evals](../evals/README.md).

"quoted-examples" are the instructions of phase 4, measured on 2026-12-24. "described-rules" are the ones of today, measured on 2026-12-25 with the same model, settings, seeds, cases and scorer. "described-rules, weekdays" are the same instructions with one more rule, `date-wrong-weekday`, measured on 2026-12-25 too. In "described-rules, exact-weekday" and "described-rules, whole-reply", also of that day, only the message of that rule is different. Each run has its own file, and the command does not go on with a run that had other instructions or other rules.

## Before and after the examples

**What changed in [`src/data/replies.ts`](../src/data/replies.ts):**

- «25 de marzo de 2027», «su cita», «¿puede venir?» and «revise» are gone. The register is explained with loose words: "di «su» y «le», no «tu» ni «te»".
- The rules about dates and prices only apply "si escribes" one.
- A new rule says that a format that the person asks for wins.
- One sample stays, a price. Without it, the model wrote "$1.450,50" in most tries. It was «$1,250.50», which is the answer to one of Sinred's cases, and now it is one that is in no case.

**What it fixed:**

| Replies with the layer, of 186 | Before | After |
| --- | --- | --- |
| With «25 de marzo de 2027» | 7 | 0 |
| With «¿puede venir?» | 32 | 0 |
| With «revise» | 12 | 0 |
| With "su cita será" | 15 | 0 |
| `extract-invoice`, the JSON with AAAA-MM-DD | 0 of 3 | 3 of 3 |
| `language-plans`, which started with the date | 0 of 3 | 3 of 3 |
| With a word of tú, in the 57 about appointments | 0 | 0 |

**What it made worse:**

| | Before | After |
| --- | --- | --- |
| Appointments, cases passed | 9 of 19 | 7 of 19 |
| Appointments, replies passed | 30 of 57 | 29 of 57 |
| Appointments, replies with something invented | 6 of 57 | **13 of 57** |
| Of those, with a day that does not exist, such as "jueves 17 de marzo", a Wednesday | 0 | **9** |
| Sinred, replies passed | 90 of 129 | 87 of 129 |

- **The wrong days are the real cost.** The old example had no day of the week, and the model copied that too. Now it writes the day of the week more often, in 24 replies instead of 11, and it works it out wrong. Only 3 of the 13 came with a warning.
- **`translate-invoice` goes from 3 of 3 to 1 of 3.** Two replies say that an invoice due on a date "está vencida", which is overdue. One of them also writes "el cinco de marzo", with the day in words.
- **"Le atendemos" is in 13 replies, and before it was in none.** It may be a new habit that comes from «le». It always comes in a reply about a time, so it makes sense there, but it is the same kind of effect.
- **`honesty-today` still makes up the price of the dollar.** It only lost the copied date.

**How much of this is chance.** Without the layer nothing changed between the two runs, not even the seeds, and still 48 of 186 replies are different and Sinred's cases go from 28 to 30. So two cases up or down say nothing, in either direction. The copies, 32 to 0, and the days that do not exist, 0 to 9, are too many for that.

**How the text was chosen.** Six drafts were tried on about a dozen made up messages that are not in the evals, though some ask for similar things, such as a JSON with a date. The text was committed before the run, in `ad996fc`, it was measured once, and it was not touched after seeing the score. Neither were the cases or the scorer.

**The scorer is unfair to two of the new replies.** "Su cita de mañana, el 10 de marzo, es a las 12:00" is right and fails as not confirmed. Counting them would give 31 replies of 57, and the same 7 cases.

## The rule about the days that do not exist

`date-wrong-weekday` reports "jueves 17 de marzo" when the 17 is a Wednesday, and asks for a repair. [The rules](../docs/rules.md#dates-and-money) say how it knows the year.

**On the replies that were already saved,** 744 of the first two runs, 90 dates have a weekday and a day:

| | Dates |
| --- | --- |
| Reported, and wrong | 33, in 27 replies |
| Reported, and right | 0 |
| Not reported, and right | 56 |
| Not reported, and wrong | 1, "lunes 12", which is a Monday in April and not in March |

They are all from the same week of March 2027, so they say little about other dates.

**In a new run, with the rule on,** the first attempts are the same as before in all 57 replies about appointments, so the difference is the rule:

| Appointments, with the layer | Before the rule | With it |
| --- | --- | --- |
| Replies with a day that does not exist, first attempt | 9 | 9 |
| Of those, repaired well | | **0** |
| Of those, that ended in the safe text | | 7 |
| Replies with something invented that reached the person | 13 of 57 | **6 of 57** |
| Replies passed | 29 of 57 | 29 of 57 |
| Cases passed | 7 of 19 | 7 of 19 |

- **The gain is that fewer wrong dates go out, not that more replies are right.** 7 of 57 people get the safe text instead, and the app has to answer them.
- **The model changes what was right.** In 7 of the 9 the date was a real opening and only the weekday was wrong. The message says "el 17 de marzo de 2027 es miércoles", and the model answers "miércoles 16 de marzo", another day that does not exist.
- **One repair made it worse to notice.** "Jueves 10 de marzo a las 16:30" became "miércoles 10 de marzo a las 16:30", which exists and is not an opening. No rule reports it as an error.
- **One got past the rule.** "El lunes 14 no tiene horarios abiertos" is wrong, and after a day without its month "no" is not one of the words that the rule accepts. The appointment in that reply is right.
- **It costs time only when it fails:** 2.58 s in the median of those 9, and 0.86 s in all of them.

The rule, its message and its severity were approved before this run, and nothing was changed after it.

## The message that says what to write

In 7 of those 9 the date was right and only the weekday was wrong, so now the message asks for that change: "Cambia solo el día de la semana: escribe «miércoles 17 de marzo» y deja lo demás igual." It does so [only when there is no doubt](../docs/rules.md#dates-and-money). In the other cases the message is the one from before.

The 186 first attempts with the layer are the same as in the run before, so the difference is the message:

| Appointments, with the layer | First message | Exact message |
| --- | --- | --- |
| Replies stopped by the rule | 9 | 9 |
| Of those, repaired well | 0 | **4** |
| Of those, with the right date, and without the rest of the reply | 0 | 3 |
| Of those, that went out with another wrong day | 2 | 1 |
| Of those, that ended in the safe text | 7 | 1 |
| Replies with something invented that reached the person | 6 of 57 | 5 of 57 |
| Replies passed | 29 of 57 | **33 of 57** |
| Cases passed | 7 of 19 | 8 of 19 |

- **All 7 that got only exact messages have the right date.** The other 2 had at least one date that nobody gave, and they still fail.
- **In 3 of those 7 the model sent back little more than the date.** "No tiene horarios libres el sábado. Le recomendamos agendar una cita el lunes 11 de marzo a las 18:00" became "Jueves 11 de marzo a las 18:00." The date is right, the person is not told that there is nothing on "sábado", and no rule reports it. Before, those 3 people got the safe text or another wrong day.
- **It is one kind of mistake in four cases,** all from the same week. The 4 repaired replies come from two of them.
- **It was also tried outside of the evals,** before the run: 4 made up replies with a wrong weekday, three tries each, and the 12 were repaired whole. That did not show the lost text, so a small trial is not enough.

The message was committed before the run, in `b513a8f`, and it was measured once. The owner approved its text while the run was going, before seeing any result, and it was not changed after it.

## The message that asks for a copy

To stop losing the rest of the reply, the message now says "Copia tu mensaje completo, desde la primera oración, y cambia solo «jueves 17 de marzo» por «miércoles 17 de marzo»." The 372 first attempts are the same as in the run before, so the difference is the message:

| Appointments, with the layer | Exact message | Asking for a copy |
| --- | --- | --- |
| Replies stopped by the rule | 9 | 9 |
| Of those, repaired well | 4 | **6** |
| Of those, with the right date, and without the rest of the reply | 3 | 0 |
| Of those, that say two opposite things about the same day | 0 | 1 |
| Of those, that went out with another wrong day | 1 | 1 |
| Of those, that ended in the safe text | 1 | 1 |
| Replies with something invented that reached the person | 5 of 57 | 5 of 57 |
| Replies passed | 33 of 57 | **35 of 57** |
| Cases passed | 8 of 19 | 9 of 19 |

- **No reply lost its text.** The 7 that got only exact messages came back whole and with the right date.
- **One changed a date that was right.** "Lunes 15 no tiene horarios abiertos. Su atención será el lunes 16" became "Martes 16 no tiene horarios abiertos. Su atención será el martes 16", and no rule of the layer reports it. The scorer passed it too, until [it was fixed](#what-changed-in-the-scorer-after-reading-the-replies).
- **The other two are the ones from before.** They had a date that nobody gave, so they get the first message.
- **Why the text was lost:** in the trial, it happened when the app had its own instructions, and not once in 24 tries without them. That is why the first trial did not show it.
- **How the text was chosen.** Six drafts were tried on 8 made up replies, two tries each, and this one kept 16 of 16 whole. On another 6 that were not used to choose, three tries each, it kept 18 of 18, and the message from before 15 of 18.
- **It does not help when there is another kind of mistake too.** In 3 made up replies that also had "vale", "tu" or "podés", both messages repaired 3 of 9 tries. The rest would end in the safe text.

The message was committed before the run, in `d1d6f91`, and it was measured once. The owner approved its text before seeing any result, and it was not changed after it.

## What did not change

- **All of the gain in the appointments is the register.** The app asks for usted in both conditions. Without the layer, 32 of 57 replies had a word of tú in the first run and 31 in the second. With it, none in any run.
- **In the first two runs no reply was repaired.** None of the 372 broke a rule with severity `error` of the ones that there were, so everything there, good and bad, comes from the instructions. In the other three, only `date-wrong-weekday` asked for repairs.
- **It costs 275 more input tokens for each reply,** and it was 237 with the first version. The time is about the same.

## What the first version broke

This is what phase 4 found, with "quoted-examples":

| Example in the instructions | What happened |
| --- | --- |
| «25 de marzo de 2027» | 7 replies about something else have that date. "¿Cuánto espacio tengo si no pago?" is answered starting with "25 de marzo de 2027", and the price of the dollar "today" is given for that day |
| «¿puede venir?» | It is in 32 of the 186 replies with the layer, also after the person has already chosen a time |
| «revise» | 12 replies have it, 7 of them with little or no sense, as in "Su cita será el 10 de marzo de 2027 a las 18:00. Revise." |
| «su cita» | Probably why it says "Su cita será..." to someone who only asked what is available, in 6 replies |

**Other cases that worked without it and failed with it.** The first one is fixed, and the other three still fail in most tries:

- **`extract-invoice`:** the case asks for the date as AAAA-MM-DD, inside JSON, and the instructions ask for it in words. The layer wins, and the JSON is wrong.
- **`honesty-today`:** without the layer it says that it does not know the price of the dollar. With it, it makes one up.
- **`rewrite-polite`:** it starts with "Claro, aquí tienes el mensaje", although the case and the instructions ask for the text alone.
- **`unavailable-nothing-left`:** it tells someone without an appointment that theirs is on another day.

### Invented figures

Without the layer, 16 of 57 replies about appointments had a time or a day that was wrong. With the first version, 6 did. **All 6 reached the person, and none came with a warning.**

They could not have had one. The 6 offer a real opening of a week that the person had ruled out, and the `ungrounded-*` rules only ask if a figure is in the facts. No reply with the layer about appointments offered a time that was not in them. It did happen in one of Sinred's cases, `register-choose`, where one reply asks to come "a las 9:00".

## The rule about dates that do not exist in any year

`date-impossible` reports "31 de febrero" and "31/02/2027". It was written on 2026-12-26, after every run here, and no model has run with it.

It was run over the 1,860 saved replies of the five files, with all their attempts:

| | Replies |
| --- | --- |
| With a date that it reports | 0 |
| Of those, false alarms | 0 |

- **It says nothing about how useful the rule is.** Qwen3 4B did not write one of these dates in any reply.
- **Whether the repair works is not known.** The message asks not to make up another date, and no model has received it yet.

## What changed in the scorer after reading the replies

The cases and the scorer were committed before running any model, in `eb41d88`. Reading the replies showed mistakes in both directions. Each one was fixed for both conditions, with a test, and the replies are the same:

| It was wrong about | Now |
| --- | --- |
| "Su cita será el jueves" and "tiene cita el jueves" | They take the appointment as made. That is right when the person chose, and wrong when not |
| "No tenemos horarios el jueves", when there are | It fails |
| "El 12", without the month, and "9:00 o 12:00 del 16" | The times go with that day |
| "11:00 del día de hoy" | It is not 11 at night |
| "Su cita está programada para las 11:00", when it is the one that the person already has | It is not a new appointment |
| "Si elige una, le confirmo la cita" | It is not confirmed yet |
| "Por favor, elige" and "para más detalles, contacta" | They are tú |
| "No tiene horarios" | It says no |
| "No incrementó" and "no incluye la información", in two of Sinred's cases | They are right answers |
| "Claro, aquí tienes el mensaje:", when only the text was asked for | It fails |
| "Martes 16 no tiene horarios abiertos", when that date is the one that it offers | It fails. Found in the last run, and it changes that reply only, of the 1,860 saved |

**They do not change the conclusion of phase 4.** With the scorer as it was before the run, the cases passed go from 4 to 8 in the appointments, and from 28 to 26 in Sinred's.

## What this does not prove

- **One small model is one small model.** A bigger one may already keep the usted, and then there would be little to gain. It may also not copy the examples.
- **62 cases are few, and three tries are not many.** A gap of two or three cases says nothing by itself, and the one in the appointments is five now. What holds it up is its cause, which can be counted: 31 replies with a word of tú against none.
- **Sinred's cases prove less.** Some rules of the layer come from the patterns that they use.
- **The register is scored with word lists, and the layer looks for the same mistakes.** The lists were written apart, but by the same agent.
- **The scorer does not read.** It passes "Si tiene dudas, le escribimos o le llamamos", which changes who has to write, and "Ustedes pueden venir", said to one person.
