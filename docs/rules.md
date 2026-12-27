# Rules

The first list, approved by the owner on 2026-12-23, `date-wrong-weekday`, approved on 2026-12-25, and `date-impossible`, approved on 2026-12-26. All the examples are fictional. The code is in `src/check/`, the word lists in `src/data/`, and `tests/docs.test.ts` runs every example of these tables.

**Severity.** An `error` triggers a repair. A `warning` is reported and changes nothing.

**What they all share**

- Accents count. "Té" is not "te".
- Text inside quotation marks is skipped, because it may be what someone else said. Quotes around the whole reply are not a quotation: models add them often, so that text is checked.
- Web and email addresses are skipped, and so are gaps such as "[tu nombre]".
- Each finding has the rule, the severity, the exact position in the text and a message in Spanish.

## Register

| Rule | Severity | Should fail | Should pass |
| --- | --- | --- | --- |
| `register-tu-in-usted` | error | "Su cita quedó lista, te esperamos el jueves." <br> "¿Puedes confirmar su asistencia?" | "Su cita quedó lista, lo esperamos el jueves." <br> "¿Gusta un té mientras espera?" |
| `register-usted-in-tu` | error | "Hola, Lucía. Avíseme si necesitas más tiempo." <br> "Te aparto el lugar, ¿me lo confirma usted?" | "Hablé con Ana y su cita es el lunes." <br> "¿Ustedes vienen el sábado?" |
| `register-mixed`, for `auto` | error | "Su pedido ya salió. Puedes rastrearlo con tu número de guía." <br> "Ya quedó lista tu cotización. Si tiene dudas, escríbame." | "Su pedido ya salió. Puede rastrearlo con su número de guía." <br> "Tu cita es el jueves. Avísame si necesitas cambiarla." |

- "Su" and "le" alone never fail in the informal register, because they can refer to someone else.
- "Ustedes" is the plural of both registers in Mexico.
- Verbs come from a closed list, not from their endings. "Citas" and "tienes" end like many other words.
- **In `auto`, a "su" counts as formal only at the start,** as in "Hola, señora Ortega. Su cita es el jueves". Once the reply talks about somebody else, as in "Hablé con Ana y su cita es el lunes", it can be theirs.
- `register-mixed` reports everything that is not in the register the reply started with.
- Some orders count only where they cannot be anything else. "Recuerda" and "traiga" count at the start of a sentence, and "confirma" after "por favor".
- **"Revisa su correo" is a `warning`, not an `error`,** in the formal register. The right order is "Revise su correo", but at the start of a sentence "revisa" can also be a statement: "La doctora recibe sus estudios. Revisa su expediente y le llama". The same goes for a closed list of verbs, such as "confirma", "llega" and "trae". A question such as "¿Confirma su asistencia?" passes. Decided by the owner on 2026-12-23.

**Not caught:**

- "Revisa su correo" in `auto`. It is only looked for when the register is `usted`.
- "Si tiene dudas" in the informal register. It can be about someone else.
- "Tu" written for "tú", or the other way around. Both are informal, so the register is right.

## Forms from Spain

| Rule | Severity | Should fail | Should pass |
| --- | --- | --- | --- |
| `spain-vosotros` | error | "Os confirmo la cita." <br> "¿Podéis venir el jueves?" | "Les confirmo la cita." <br> "Su cita es el dieciséis de marzo." |
| `spain-vale` | error | "Vale, queda agendado." <br> "Nos vemos el lunes, ¿vale?" | "Traiga su vale de despensa." <br> "La consulta vale $600." |
| `spain-coger` | error | "Puede coger el autobús en la esquina." <br> "Coja su turno en recepción." | "Puede tomar el autobús en la esquina." <br> "Recoja su receta en recepción." |
| `spain-vocabulary` | warning | "Puede aparcar en la entrada." <br> "Abra el enlace en su ordenador." | "Puede estacionarse en la entrada." <br> "Tenemos una unidad móvil de rayos X." |

- "Coger el teléfono" is a `warning`, not an `error`.
- "Conducir" is not in the list, because of "licencia de conducir".
- "Coche" passes. It is also used in Mexico, and Sinred accepts it.
- "Vale" is an error only as an answer: at the start of a sentence, in "¿vale?" or in "sí, vale". "Nos vemos el lunes, vale." is not caught, because "efectivo, tarjeta, vale." looks the same.
- "Venís", "decís" and "salís" are the same word for "vosotros" and for "vos". They are reported here, as `spain-vosotros`.
- "Coja" passes after a word such as "mesa" or "está", where it means lame. "Cojo" is not in the list, for the same reason.

## Forms from the Río de la Plata

| Rule | Severity | Should fail | Should pass |
| --- | --- | --- | --- |
| `rioplatense-voseo` | error | "¿Podés venir el jueves?" <br> "Si tenés dudas, escribinos." | "¿Puede venir el jueves?" <br> "Después del examen le avisamos." |
| `rioplatense-vocabulary` | warning | "Che, ya quedó su cita." <br> "Nos vemos después del laburo." | "Pase con su turno a la ventanilla 3." <br> "Su anillo es de plata." |

- Verbs also come from a closed list, because "además", "después" and "estás" end the same way.
- "Pedí", "recibí", "elegí" and "escribí" are not in the list. They are also what I did.
- "Avisame", without its accent, is reported as voseo. It can also be "avísame" with a typo.

## English left over

| Rule | Severity | Should fail | Should pass |
| --- | --- | --- | --- |
| `english-sentence` | error | "Your appointment is confirmed for Thursday." <br> "Claro. Please arrive ten minutes early." | "Escríbanos por WhatsApp." <br> "Su estudio es en el área de Check Up." |
| `english-word` | warning | "Su appointment es el jueves." <br> "Haga login para ver sus resultados." | "Inicie sesión para ver sus resultados." <br> "Puede pagar por internet." |

- A sentence is in English if it has at least two common English words, and more of them than Spanish ones. "Thursday works." is not caught, and a title with no quotes, such as The Lord of the Rings, is reported.
- Words that exist in both languages, such as "no", "me" and "has", count for neither.
- "Link", "online", "clic" and "check up" pass.

## Dates and money

| Rule | Severity | Should fail | Should pass |
| --- | --- | --- | --- |
| `date-month-first` | error | "Su cita es el 03/25/2027." <br> "Vence el 12/31/2026." | "Su cita es el 25/03/2027." <br> "Vence el 31 de diciembre de 2026." |
| `date-ambiguous` | warning | "Su cita es el 03/04/2027." <br> "Nos vemos el 5/6." | "Su cita es el 3 de abril de 2027." <br> "Nos vemos el 15/6." |
| `date-impossible` | error | "Su cita es el 31 de febrero." <br> "Su cita es el 31/02/2027." <br> "Su cita es el 29 de febrero de 2027." | "Su cita es el 29 de febrero." <br> "El 31 de febrero no existe. ¿Qué día sería?" |
| `date-wrong-weekday` | error | "Su cita es el jueves 17 de marzo de 2027." <br> "Lunes, 1 de enero de 2027: cerrado." | "Su cita es el miércoles 17 de marzo de 2027." <br> "Su cita es el jueves 17 de marzo." |
| `money-usd` | error | "La consulta cuesta USD 600." <br> "Son 600 dólares." | "La consulta cuesta $600." <br> "Son 600 pesos." |
| `number-format` | error | "El total es $1.250,50." <br> "Son 12.500,00 pesos." | "El total es $1,250.50." <br> "Pesa 2.5 kg." |

- **`date-impossible` needs no facts.** It reads dates in words, with slashes, with hyphens and as "2027-02-31". February 29 is reported only if the date has a year that is not a leap year.
- It does not say how many days the month has, or which date is right. Nobody knows which one it was, and a model could take the last day of the month.
- **It accepts a date that the same sentence denies,** with a closed list: "no existe", "no es una fecha", "no es un día", "solo tiene 30 días", and "no hay" right before the date.
- A day above 31 in words needs a word before that makes it a date, such as "el" or "viernes". In digits, a day above 31 or a month above 12 needs a year of four digits.
- **One date gives one finding.** `ungrounded-date` and `ungrounded-number` say nothing about a date that does not exist. `date-month-first` leaves "02/31/2027" to `date-impossible`, because with the day first it still does not exist.
- `date-impossible` does report "30 de febrero y 15 de marzo" when they are amounts, and a reference such as "31-04-2027". It does not catch "31.02.2027", which can be a version, "abril 31" without a year, "31-02-27", which can be a phone, a day in words such as "treinta y uno de abril", nor "Su cita del 31 de abril no existe en el sistema" or "El 31 de abril no es un día hábil", because of the list above.
- **`date-wrong-weekday` needs the year.** If the reply does not say it, the year comes from the full dates in the facts and in the conversation, and in `reply` also from `now`. The date can be up to half a year before one of them, or eleven months after. If there is none, or if one of the possible years fits, it does nothing.
- "Jueves 17", without the month, is reported only if no 17 up to a month away from a known date is a Thursday. After the number there has to be the end of a phrase, another weekday, or "a las", "es" or "está", because "el jueves 2 horarios" says how many.
- **It says what to write only when there is no doubt:** "cambia solo «jueves 17 de marzo» por «miércoles 17 de marzo»". For that, the date has to be one of the full dates in the facts or in the conversation, and no other of them can fall on the weekday that the reply says. If another one does, every hour said after the date has to be one that the facts give together with it, as in "2027-03-17T18:00".
- In any other case it says that the weekday and the date do not go together, and not which one is wrong. A repair can fix the wrong one, and then the date exists and is still not the right one.
- `date-wrong-weekday` does not catch a weekday after the date, as in "17 de marzo, jueves", one before a date in digits, as in "jueves 17/03/2027", nor "jueves 17: cerrado" or "el lunes 14 no tiene horarios". A date that does not exist, such as "jueves 31 de abril", is left to `date-impossible`.
- It does report "El jueves 17 de marzo no existe", said to correct somebody, and a wrong weekday that comes from the facts. If the only full date it knows is an old one, such as a birthday, it takes the year from there.
- `money-usd` stays quiet if the dollars were in the message or in the facts, or if the `currency` of the layer is `"USD"`.
- "Son 2.500 pesos" is not caught. It could be a decimal, and a rule cannot tell. "$600,50" and "$1.250.500" are not caught either.
- Without a year, "5/6" is a date only after a word such as "el" or "jueves". "Tome 1/2 tableta" and "120/80" pass.
- "05/05/2027" passes. It is the same day in both orders.
- "Marzo 25, 2027", with the month in words, is not caught.

## Facts nobody gave

These compare the reply with `facts` and with the conversation. They are a hint, never a certainty, and never trigger a repair. For the examples, `facts` says that there is room on "jueves" at 10:00 and at 16:30.

| Rule | Severity | Should fail | Should pass |
| --- | --- | --- | --- |
| `ungrounded-number` | warning | "Le ofrezco el jueves a las 11:15." <br> "La consulta cuesta $850." | "Le ofrezco el jueves a las 10:00." <br> "Le ofrezco el jueves a las 4:30 de la tarde." |
| `ungrounded-date` | warning | "También hay lugar el viernes." <br> "Su cita es el 12 de abril." | "Hay lugar el jueves." <br> "¿Qué día le acomoda?" |
| `ungrounded-name` | warning | "Lo atiende la doctora Ibarra." <br> "Estamos en la colonia Las Flores." | "Lo atiende la doctora." <br> "¡Buenas tardes! Con gusto." |

- **They do nothing if there are no facts and no message to compare with.**
- "4:30" matches 4:30 and 16:30. "4:30 de la tarde" matches only 16:30.
- Accents and capitals do not matter here, only here: people type "miercoles" and "soy lucia".
- An hour or a number in words is read in the message, but not checked in the reply. "A las once" is not caught.
- Dates and times are read as local time, as they are written.

**They do report some correct replies.** On 420 replies saved by Sinred they gave most of the findings, and these are the usual causes:

- **What the reply knows from somewhere else:** "llegue 15 minutos antes", or a public name such as Banxico.
- **What it worked out:** the message says "mañana" and the reply says "viernes". There is no `now` here to check it.
- **Titles with capitals:** "La Consulta General cuesta $600."
- **A message in English:** "Friday" is not read as "viernes".

A name that starts a sentence is not caught, because every sentence starts with a capital.

## What no rule here detects

- An idiom understood or explained wrong.
- A false statement with no figure, date or name in it.
- Spanish that is correct but stiff, or translated word by word.
- A reply that is right but too familiar or too cold for the moment.
