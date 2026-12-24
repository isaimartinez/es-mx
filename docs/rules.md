# Rules

The first list, for the owner to approve. All the examples are fictional. Nothing here is implemented.

**Severity.** An `error` triggers a repair. A `warning` is reported and changes nothing.

**What they all share**

- Accents count. "Té" is not "te".
- Text inside quotation marks is skipped, because it may be what someone else said.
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

## Forms from Spain

| Rule | Severity | Should fail | Should pass |
| --- | --- | --- | --- |
| `spain-vosotros` | error | "Os confirmo la cita." <br> "¿Podéis venir el jueves?" | "Les confirmo la cita." <br> "Su cita es el dieciséis de marzo." |
| `spain-vale` | error | "Vale, queda agendado." <br> "Nos vemos el lunes, ¿vale?" | "Traiga su vale de despensa." <br> "La consulta vale $600." |
| `spain-coger` | error | "Puede coger el autobús en la esquina." <br> "Coja su turno en recepción." | "Puede tomar el autobús en la esquina." <br> "Recoja su receta en recepción." |
| `spain-vocabulary` | warning | "Puede aparcar en la entrada." <br> "Abra el enlace en su ordenador." | "Puede estacionarse en la entrada." <br> "Tenemos una unidad móvil de rayos X." |

- **For the owner:** "coger el teléfono" would be a `warning`, not an `error`. Is that right?
- **For the owner:** "conducir" would stay out of the list, because of "licencia de conducir". Is that right?
- "Coche" passes. It is also used in Mexico, and Sinred accepts it.

## Forms from the Río de la Plata

| Rule | Severity | Should fail | Should pass |
| --- | --- | --- | --- |
| `rioplatense-voseo` | error | "¿Podés venir el jueves?" <br> "Si tenés dudas, escribinos." | "¿Puede venir el jueves?" <br> "Después del examen le avisamos." |
| `rioplatense-vocabulary` | warning | "Che, ya quedó su cita." <br> "Nos vemos después del laburo." | "Pase con su turno a la ventanilla 3." <br> "Su anillo es de plata." |

- Verbs also come from a closed list, because "además", "después" and "estás" end the same way.

## English left over

| Rule | Severity | Should fail | Should pass |
| --- | --- | --- | --- |
| `english-sentence` | error | "Your appointment is confirmed for Thursday." <br> "Claro. Please arrive ten minutes early." | "Escríbanos por WhatsApp." <br> "Su estudio es en el área de Check Up." |
| `english-word` | warning | "Su appointment es el jueves." <br> "Haga login para ver sus resultados." | "Inicie sesión para ver sus resultados." <br> "Puede pagar por internet." |

## Dates and money

| Rule | Severity | Should fail | Should pass |
| --- | --- | --- | --- |
| `date-month-first` | error | "Su cita es el 03/25/2027." <br> "Vence el 12/31/2026." | "Su cita es el 25/03/2027." <br> "Vence el 31 de diciembre de 2026." |
| `date-ambiguous` | warning | "Su cita es el 03/04/2027." <br> "Nos vemos el 5/6." | "Su cita es el 3 de abril de 2027." <br> "Nos vemos el 15/6." |
| `money-usd` | error | "La consulta cuesta USD 600." <br> "Son 600 dólares." | "La consulta cuesta $600." <br> "Son 600 pesos." |
| `number-format` | error | "El total es $1.250,50." <br> "Son 12.500,00 pesos." | "El total es $1,250.50." <br> "Pesa 2.5 kg." |

- `money-usd` stays quiet if the dollars were in the message or in the facts.
- "Son 2.500 pesos" is not caught. It could be a decimal, and a rule cannot tell.

## Facts nobody gave

These compare the reply with `facts` and with the conversation. They are a hint, never a certainty, and never trigger a repair. For the examples, `facts` says that there is room on "jueves" at 10:00 and at 16:30.

| Rule | Severity | Should fail | Should pass |
| --- | --- | --- | --- |
| `ungrounded-number` | warning | "Le ofrezco el jueves a las 11:15." <br> "La consulta cuesta $850." | "Le ofrezco el jueves a las 10:00." <br> "Le ofrezco el jueves a las 4:30 de la tarde." |
| `ungrounded-date` | warning | "También hay lugar el viernes." <br> "Su cita es el 12 de abril." | "Hay lugar el jueves." <br> "¿Qué día le acomoda?" |
| `ungrounded-name` | warning | "Lo atiende la doctora Ibarra." <br> "Estamos en la colonia Las Flores." | "Lo atiende la doctora." <br> "¡Buenas tardes! Con gusto." |

## What no rule here detects

- An idiom understood or explained wrong.
- A false statement with no figure, date or name in it.
- Spanish that is correct but stiff, or translated word by word.
- A reply that is right but too familiar or too cold for the moment.
