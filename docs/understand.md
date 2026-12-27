# What `understand` reads

`understand(text, { now })` finds times, money and IDs in what a person writes. It finds patterns, not meaning. All the examples here are fictional.

Each result has the `text`, its `span`, a `confidence`, and `clarify` when there is something to ask:

| `confidence` | Means | `clarify` |
| --- | --- | --- |
| `high` | There is one clear reading | Never there |
| `medium` | This is the likeliest reading, and it should be confirmed | Always there |
| `low` | Ask before using it | Always there |

The questions never say "tú" or "usted", so they fit in any register.

## Times

`start` and `end` are local times of the layer, such as `2027-03-11T17:00`. `end` is not included, so the openings of an app can be filtered as strings: `opening >= start && opening < end`. An exact hour lasts one minute.

- With no date to give, both are `null`.
- "A partir del jueves" has no `end`.

### How each expression is read

In all of these, **now is Tuesday, March 9, 2027, at 10:00 in Mexico City.** The tests read this table, so the code does what it says. A range of days includes both.

| Phrase | Reading | Confidence | Question |
| --- | --- | --- | --- |
| "ahorita" | 2027-03-09 10:00 to 24:00 | low | "¿Sería en este momento o más tarde?" |
| "al rato", "más tarde" | 2027-03-09 10:00 to 24:00 | medium | "¿Como a qué hora sería?" |
| "al rato a las 5" | 2027-03-09 17:00 | high | |
| "mañana temprano" | 2027-03-10 07:00 to 10:00 | high | |
| "mañana en la mañana" | 2027-03-10 06:00 to 12:00 | high | |
| "mañana a mediodía" | 2027-03-10 12:00 to 14:00 | high | |
| "en la tarde" | 2027-03-09 12:00 to 19:00 | medium | "¿Sería hoy, en la tarde?" |
| "en la noche" | 2027-03-09 19:00 to 24:00 | medium | "¿Sería hoy, en la noche?" |
| "pasado mañana" | 2027-03-11 | high | |
| "¿tiene algo pa'l jueves en la tarde?" | 2027-03-11 12:00 to 19:00 | high | |
| "el jueves", "este jueves" | 2027-03-11 | high | |
| "el martes" | 2027-03-16 | medium | "¿Sería hoy o el martes 16 de marzo?" |
| "el lunes que viene", "el próximo lunes" | 2027-03-15 | high | |
| "el próximo jueves", "el jueves que viene" | 2027-03-11 | medium | "¿Sería el jueves 11 de marzo o el jueves 18 de marzo?" |
| "el otro jueves" | 2027-03-18 | low | "¿Sería el jueves 11 de marzo o el jueves 18 de marzo?" |
| "el jueves de la próxima semana" | 2027-03-18 | high | |
| "la semana que viene" | 2027-03-15 to 2027-03-21 | high | |
| "la otra semana" | 2027-03-15 to 2027-03-21 | medium | "¿Sería del lunes 15 de marzo al domingo 21 de marzo?" |
| "el fin de semana" | 2027-03-13 to 2027-03-14 | high | |
| "en ocho días" | 2027-03-16 | medium | "¿Sería el martes 16 de marzo o el miércoles 17 de marzo?" |
| "en quince días", "en 15 días" | 2027-03-23 | medium | "¿Sería el martes 23 de marzo o el miércoles 24 de marzo?" |
| "de hoy en ocho" | 2027-03-16 | high | |
| "la quincena" | 2027-03-15 | medium | "¿Sería el lunes 15 de marzo?" |
| "la próxima quincena" | 2027-03-15 | medium | "¿Sería el lunes 15 de marzo o el miércoles 31 de marzo?" |
| "la segunda quincena de marzo" | 2027-03-16 to 2027-03-31 | high | |
| "a fin de mes" | 2027-03-29 to 2027-03-31 | medium | "¿Sería del lunes 29 de marzo al miércoles 31 de marzo?" |
| "a finales de mes" | 2027-03-25 to 2027-03-31 | medium | "¿Sería del jueves 25 de marzo al miércoles 31 de marzo?" |
| "el puente" | 2027-03-13 to 2027-03-15 | medium | "¿Sería del sábado 13 de marzo al lunes 15 de marzo?" |
| "el puente de mayo" | no date | low | "¿Qué días sería el puente?" |
| "11/03/2027", "11 de marzo", "jueves 11" | 2027-03-11 | high | |
| "03/25/2027" | no date | low | "«03/25/2027» no es una fecha que exista. ¿Qué día sería?" |
| "31 de febrero" | no date | low | "«31 de febrero» no es una fecha que exista. ¿Qué día sería?" |
| "viernes 11 de marzo" | 2027-03-11 | low | "El 11 de marzo cae en jueves. ¿Qué día sería?" |
| "el 5 de marzo" | 2028-03-05 | medium | "¿Sería el domingo 5 de marzo de 2028?" |
| "el 15" | 2027-03-15 | low | "¿Sería el lunes 15 de marzo?" |
| "el jueves a las 5" | 2027-03-11 17:00 | medium | "¿Sería el jueves 11 de marzo, a las 5 de la tarde?" |
| "el jueves como a las 5", "el jueves tipo 5", "el jueves a eso de las 5", "el jueves por ahí de las 5" | 2027-03-11 17:00 | medium | "¿Sería el jueves 11 de marzo, a las 5 de la tarde?" |
| "el jueves puedo a las 5", "el jueves tengo cita a las 5", "a las 5 puedo el jueves" | 2027-03-11 17:00 | medium | "¿Sería el jueves 11 de marzo, a las 5 de la tarde?" |
| "el jueves puedo en la tarde" | 2027-03-11 12:00 to 19:00 | high | |
| "el jueves tipo 5 de la tarde", "el jueves tipo 5 pm" | 2027-03-11 17:00 | high | |
| "a eso de las 5", "por ahí de las 5", "tipo 5 de la tarde", "tipo 5 pm" | 2027-03-09 17:00 | medium | "¿Sería hoy, a las 5 de la tarde?" |
| "el jueves 17 hrs", "el jueves a las 17 hrs" | 2027-03-11 17:00 | high | |
| "17 hrs" | 2027-03-09 17:00 | medium | "¿Sería hoy, a las 5 de la tarde?" |
| "mañana 5", "mañana como 5", "mañana 9 hrs", "mañana a las 25" | 2027-03-10 | medium | "¿Como a qué hora sería?" |
| "el jueves 17" | 2027-03-17 | low | "El 17 de marzo cae en miércoles. ¿Qué día sería?" |
| "el jueves a las 9" | 2027-03-11 09:00 | medium | "¿Sería el jueves 11 de marzo, a las 9 de la mañana o a las 9 de la noche?" |
| "a las 7" | 2027-03-10 07:00 | medium | "¿Sería mañana a las 7 de la mañana o hoy a las 7 de la noche?" |
| "mañana a las 7" | 2027-03-10 07:00 | medium | "¿Sería mañana, a las 7 de la mañana o a las 7 de la noche?" |
| "hoy a las 7" | 2027-03-09 19:00 | high | |
| "a las 6" | 2027-03-09 18:00 | medium | "¿Sería hoy a las 6 de la tarde o mañana a las 6 de la mañana?" |
| "el jueves a las 12 de la noche" | 2027-03-12 00:00 | medium | "¿Sería la noche del jueves 11 de marzo al viernes 12 de marzo?" |
| "me duele desde el lunes" | from 2027-03-08 | low | "¿Sería desde el lunes 8 de marzo que ya pasó, o a partir del lunes 15 de marzo?" |
| "hasta el jueves" | 2027-03-09 10:00 to 2027-03-11 24:00 | medium | "¿Sería antes de que acabe el jueves 11 de marzo, o a partir de ese día?" |
| "el jueves no puedo", "no puedo el jueves", "el jueves no" | 2027-03-11 | low | "¿Entonces el jueves 11 de marzo no se puede?" |
| "el jueves a las 5 no puedo" | 2027-03-11 17:00 | low | "¿Entonces el jueves 11 de marzo, a las 5 de la tarde, no se puede?" |
| "el próximo jueves no puedo" | 2027-03-11 | low | "¿Qué día es el que no se puede: el jueves 11 de marzo o el jueves 18 de marzo?" |
| "¿no tiene algo el jueves?", "¿por qué no el jueves?", "no, mejor el jueves" | 2027-03-11 | high | |

### The choices behind them

None of these comes from an official source. The owner, a native speaker, approved them on 2026-12-23, and the two about the question of an hour and a time ruled out, which came later, on 2026-12-24. The last three, about hours that are not exact, were approved on 2026-12-27. The one about a verb is also of 0.2.1, and the owner has not approved it yet.

- **"El próximo jueves" and "el jueves que viene"** are the nearest Thursday. If it is in this same week, some people mean the one after, so it asks. If it is already in the next week, both readings agree and it does not. That is why "el lunes que viene" never asks: the next Monday is always in the next week.
- **The week starts on Monday.** On a Sunday, "la semana que viene" starts the next day.
- **"En quince días" is two weeks,** so it falls on the same weekday, and "en ocho días" is one week. The question also offers the literal count.
- **"La quincena" is the next payday:** the 15th or the last day of the month. If that day is on a weekend it is not moved to the Friday before, although many companies pay then.
- **"Al rato" is any time left today.** "Ahorita" has the same hours but `low`, because it can mean now, later or never. "Ahorita no" is a no, and returns nothing.
- **"El puente" is the next rest day that touches a weekend,** from Saturday to Monday or from Friday to Sunday. For a rest day in the middle of the week, it asks.
- **The parts of the day** are: "madrugada" 0 to 6, "mañana" 6 to 12, "temprano" 7 to 10, "mediodía" 12 to 14, "tarde" 12 to 19, and "noche" 19 to 24.
- **"A fin de mes" is the last 3 days,** and "a finales de mes" the last 7.
- **An hour without "de la tarde" or "pm"** is in the morning from 7 to 11, and in the afternoon from 12 to 6. It asks, unless it is noon or only one of the two is left today.
- **A date without a year** is the next one. If it passed less than 180 days ago, it asks.
- **The question about an hour** offers that reading and the same hour in the other half of the day. It never offers an hour of today that already passed, or one before 6 in the morning, which people say with "de la mañana" or "de la madrugada". With no day, each hour is the next time that it comes. For a day that already passed, as in "ayer a las 7", it offers both.
- **A time that the person rules out,** as in "el jueves no puedo", keeps its `start` and `end`. It is `low`, and the question asks if that is the time that does not work. An app must not offer it.
- **An hour that is not exact** is read as the exact one: "tipo", "a eso de", "por ahí de", "alrededor de", "cerca de", "más o menos" and "aproximadamente" do the same as "como". `text` has those words, so an app can see them.
  - "Tipo 5" needs a day, a part of the day, "pm" or minutes. Alone it returns nothing, because it can be a kind of anything, as in "diabetes tipo 2". After a word that is not in a closed list, it is not an hour either.
- **A verb between a day and its hour** does not split them: "el jueves puedo a las 5", "mañana tengo cita a las 5". The words that can be there are a closed list, `betweenDayAndHour` in `src/data/times.ts`. It does not join them if the day is ruled out, as in "no puedo el jueves, puedo a las 5", or if there is more than one day, as in "hasta el jueves puedo a las 5".
- **"17 hrs" is an exact hour,** from 13 to 23. "9 hrs" can also be how long something takes, so after a day it asks for the hour, and alone it returns nothing. "14 hrs de ayuno" is not an hour.
- **A number right after a day that nobody understood** makes a `high` day `medium`, and the question is for the hour, or for the day if there are many. A day that already had a question keeps it. "Right after" allows a few words between them, such as "puedo" and "como", and a number that counts something in the list, as in "mañana 2 estudios", does not lower anything.

## Mandatory rest days

`restDays(year)` gives the days of article 74 of the Ley Federal del Trabajo, with [its source](sources.md#mandatory-rest-days):

```ts
restDays(2027);
// { days: [{ date: "2027-01-01", part: "I" }, { date: "2027-02-01", part: "II", commemorates: "02-05" }, ...],
//   electionDays: "unknown" }
```

- **Election days are also rest days, but they cannot be calculated.** `electionDays` always says `"unknown"`, and "el día de las elecciones" has no date and a question.
- It uses the text in force since 2024-09-30, so it is not a record of earlier years.

## Money

`amount` is a number, and `currency` is `"MXN"` or, only when the text says so, `"USD"`.

| Read | As | Confidence |
| --- | --- | --- |
| `$2,500`, `500 varos`, `quinientos pesos`, `$2.5k` | Pesos | high |
| `2 mil 500`, `dos mil quinientos`, `2.5k` | Pesos, but nothing says that it is money | medium |
| `$1.500` | 1500 pesos, in the format of other countries | medium |
| `50 dólares`, `US$50`, `$50 USD` | Dollars | high |

A number alone, such as "me cobraron 500", is not read as money. Euros and the pesos of other countries are not read either.

## IDs

Only the format is checked, and that the date inside exists. **It does not say that an ID is real, or whose it is.** The formats are in [`sources.md`](sources.md).

| `kind` | Read | Also returns |
| --- | --- | --- |
| `curp` | 18 characters. Position 17 gives the century of the date, which cannot be after today | `checkDigit: "unverified"` |
| `rfc` | 13 characters for a person and 12 for a company, with or without hyphens | `holder`, and `checkDigit: "unverified"` |
| `phone` | 10 digits, with or without 52 or +52 | |
| `postal-code` | 5 digits after "C.P." or "código postal". Alone, or at the end of an address, it is `medium` and asks | |

`value` has no separators. If the date inside a CURP or an RFC does not exist, `value` is `null` and `clarify` asks if it is well written.

## What it does not understand

- **Negation outside its lists.** It looks for closed lists of words in the same clause, in `src/data/negation.ts`:
  - It misses a reason with no "no", such as "el jueves trabajo", which stays `high`.
  - In "el jueves, el viernes no puedo", the comma leaves Thursday out.
  - It also asks when the no is only a condition, as in "si no puedo el jueves le aviso".
  - "El jueves no puedo en la mañana" lowers the whole Thursday, and "en la mañana" is read apart, as the one of today.
- **The past tense.** "El jueves fui" returns the next Thursday.
- **A part of the day for two days.** In "el jueves o el viernes en la tarde", only Friday gets the afternoon, and Thursday is the whole day.
- **References to something said before:** "a la misma hora", "ese día", "el otro".
- **Whole months, and counting in months, hours or minutes:** "en mayo", "el mes que viene", "en un mes", "en 20 minutos".
- **Holidays by name:** "Navidad", "Semana Santa", "Día de Muertos".
- **Weekdays that repeat:** "los jueves" and "de lunes a viernes" return nothing.
- **Hours that count something not in the list:** "a las 3 señoras" and "el jueves tipo 5 amigos" are read as an hour. "Mañana 2 cosas" asks for the hour.
- **A number that is not right after the day.** In "el jueves somos 5", "mañana traigo 500" and "el jueves, cita 5", the day stays `high`. So does "mañana una", because "una" is also an article.
- **Other words between a day and its hour.** "El jueves salgo a las 5" and "el jueves tengo junta a las 5" return the whole Thursday, in `high`, and "a las 5" apart, as the one of today. So do "el jueves no puedo a las 5" and "hasta el jueves puedo a las 5", with their own confidence.
- **Two hours to choose from.** In "el jueves tipo 5 o 6", only the 5 is read.
- **Noon that is not exact:** "el jueves tipo mediodía" returns the whole day, and "a eso del mediodía" is read apart from its day.
- **Counting in hours after a day.** "Hoy en 2 horas" asks for the hour, and does not add the two.
- **"Tipo 2" between commas.** In "diabetes, tipo 2, el jueves puedo", it is read as Thursday at 2, and it asks.
- **"Domingo" as a name** is read as a day.
- **A phone with the old prefixes** 044, 045 or 01, or with a 1 after +52. The numbering plan removed them.
- **A postal code that does not exist.** Only its 5 digits are checked.
