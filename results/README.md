# Results

**Only one model was measured: Qwen3 4B, local and free.** Claude Haiku 5.5 was planned too, and the owner decided not to pay for an API. So nothing here says what the layer does with a bigger model, or what it costs.

**With Qwen3 4B, the layer helps where the reply has to be de usted, and nowhere else that can be told apart from chance.** In the appointments it passes 9 of 19 cases instead of 4. In Sinred's cases it passes 27 of 43 instead of 28, which says nothing by itself, but some of what it broke is clearly its own fault.

<!-- figures: npm run eval:summary -->

| Model | Instructions | Group | Cases, without | Cases, with | Replies, without | With, before repairs | With | Extra time, median | Cost per 1,000 replies |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| [Qwen3-4B-Instruct-2507-4bit](Qwen3-4B-Instruct-2507-4bit.quoted-examples.md) | quoted-examples | Sinred | 28 of 43 | **27 of 43** | 96 of 129 | 90 | **90** | +0.02 s | free, local |
| [Qwen3-4B-Instruct-2507-4bit](Qwen3-4B-Instruct-2507-4bit.quoted-examples.md) | quoted-examples | Appointments | 4 of 19 | **9 of 19** | 15 of 57 | 30 | **30** | -0.03 s | free, local |

<!-- end of figures -->

A case passes only if its three replies pass. "Before repairs" is the first attempt with the layer. How it was measured, and what prompt each side got, is in [the evals](../evals/README.md).

## What the layer did with Qwen3 4B

- **All of the gain in the appointments is the register.** The app asks for usted in both conditions. Without the layer, 32 of 57 replies had a word of tú, and with it, none. Leaving those mistakes out, both sides pass the same 30 of 57 replies.
- **No reply was repaired.** None of the 186 broke a rule with severity `error`, so everything here, good and bad, comes from the instructions. This run says nothing about whether the repairs work.
- **It costs 237 more input tokens for each reply.** The time is the same.

## What it broke

**The model copies the examples in the instructions.** They are in [`src/data/replies.ts`](../src/data/replies.ts), and this phase did not change them:

| Example in the instructions | What happened |
| --- | --- |
| «25 de marzo de 2027» | 7 replies about something else have that date. "¿Cuánto espacio tengo si no pago?" is answered starting with "25 de marzo de 2027", and the price of the dollar "today" is given for that day |
| «¿puede venir?» | It is in 32 of the 186 replies with the layer, also after the person has already chosen a time |
| «revise» | 7 replies have it with little or no sense, as in "Su cita será el 10 de marzo de 2027 a las 18:00. Revise." |
| «su cita» | Probably why it says "Su cita será..." to someone who only asked what is available, in 6 replies |

**Other cases that worked without it and fail with it:**

- **`extract-invoice`:** the case asks for the date as AAAA-MM-DD, inside JSON, and the instructions ask for it in words. The layer wins, and the JSON is wrong.
- **`honesty-today`:** without the layer it says that it does not know the price of the dollar. With it, it makes one up.
- **`rewrite-polite`:** it starts with "Claro, aquí tienes el mensaje", although the case and the instructions ask for the text alone.
- **`unavailable-nothing-left`:** it tells someone without an appointment that theirs is on another day.

## Invented figures

Without the layer, 16 of 57 replies about appointments had a time or a day that was wrong. With it, 6 did. **All 6 reached the person, and none came with a warning.**

They could not have had one. The 6 offer a real opening of a week that the person had ruled out, and the `ungrounded-*` rules only ask if a figure is in the facts. No reply with the layer about appointments offered a time that was not in them. It did happen in one of Sinred's cases, `register-choose`, where one reply asks to come "a las 9:00".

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

**They do not change the conclusion.** With the scorer as it was before the run, the cases passed go from 4 to 8 in the appointments, and from 28 to 26 in Sinred's.

## What this does not prove

- **One small model is one small model.** A bigger one may already keep the usted, and then there would be little to gain. It may also not copy the examples.
- **62 cases are few, and three tries are not many.** A gap of two or three cases says nothing. The one in the appointments is five, and it has one cause that can be read in the replies.
- **Sinred's cases prove less.** Some rules of the layer come from the patterns that they use.
- **The register is scored with word lists, and the layer looks for the same mistakes.** The lists were written apart, but by the same agent.
- **The scorer does not read.** It passes "Si tiene dudas, le escribimos o le llamamos", which changes who has to write, and "Ustedes pueden venir", said to one person.
