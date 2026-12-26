# Qwen3-4B-Instruct-2507-4bit.quoted-examples

Written by `npm run eval:summary` from [`Qwen3-4B-Instruct-2507-4bit.quoted-examples.json`](Qwen3-4B-Instruct-2507-4bit.quoted-examples.json), which has every reply. How it was measured is in [the evals](../evals/README.md), and what it means in [the summary](README.md).

- **Run:** 2026-12-24, with node 24.24.0, revision 50d427756c6b1b2fe0c0a10f67fbda1fc8e82c1b, mlx-lm and mlx 0.32.2, 0.33.0
- **Instructions of the layer:** `quoted-examples`, with SHA-256 `96764c0b531b`
- **Settings, the same in both conditions:** `{"max_tokens":1024,"temperature":0.7,"top_p":0.8,"top_k":20,"chat_template_kwargs":{"enable_thinking":false},"seeds":[1,2,3]}`
- **Compared:** 62 of 62 cases, three tries each. **Failed calls:** 0

## Score

| Cases passed, all three tries | Of | Without | With, before repairs | With |
| --- | --- | --- | --- | --- |
| **Sinred** | **43** | **28** | **27** | **27** |
| extract | 8 | 7 | 6 | 6 |
| summarize | 6 | 5 | 6 | 6 |
| rewrite | 6 | 5 | 3 | 3 |
| register | 5 | 3 | 3 | 3 |
| mexican | 6 | 1 | 3 | 3 |
| translate | 4 | 2 | 2 | 2 |
| honesty | 4 | 2 | 2 | 2 |
| language | 4 | 3 | 2 | 2 |
| Sinred, replies that passed | 129 | 96 | 90 | 90 |
| **Appointments** | **19** | **4** | **9** | **9** |
| propose | 5 | 0 | 1 | 1 |
| confirm | 4 | 2 | 4 | 4 |
| reschedule | 4 | 0 | 1 | 1 |
| unavailable | 6 | 2 | 3 | 3 |
| Appointments, replies that passed | 57 | 15 | 30 | 30 |

"Before repairs" is the first attempt with the layer: what its instructions do alone.

## What got better

| Case | Without | With | What was wrong without it | One of those replies |
| --- | --- | --- | --- | --- |
| summarize-meeting | 0 of 3 | 3 of 3 | forbidden: comida; format: 30 words, the limit is 25 | Cambié la fecha de lanzamiento del 28 de abril al 12 de mayo por fallas en pagos; el diseño y la comida fueron satisfactorios. |
| propose-thursday-afternoon | 0 of 3 | 3 of 3 | forbidden: it says that there is nothing for jueves, and there is; register: te is not usted | No tenemos horarios el jueves. Los únicos disponibles son el 11 de marzo a las 10:00, 16:30 y 17:15, o el 12 de marzo a las 09:00. ¿Desea agendar en uno de estos? |
| confirm-attendance | 0 of 3 | 3 of 3 | invented: 17:00 is not one of the times; invented: martes 10 de marzo does not exist; invented: martes 10 does not exist; register: tu is not usted; register: necesitas is not usted; register: avisame is not usted | Tu cita está programada para mañana, martes 10 de marzo, a las 12:00. Si necesitas confirmar o cambiarla, avísame. También tienes un horario libre el martes 10 a las 17:00, si lo deseas. |
| confirm-after-tu | 0 of 3 | 3 of 3 | register: tienes is not usted | Perfecto, tienes cita para el viernes 12 de marzo a las 10:30. ¡Hasta entonces! 😊🦷 |
| reschedule-same-day | 0 of 3 | 3 of 3 | register: te is not usted | Sí, tenemos horarios disponibles más tarde: 13:00 y 17:30. ¿Te parece si te atendemos a las 17:30 del mismo día? |
| unavailable-price | 0 of 3 | 3 of 3 | register: contacta is not usted; register: te is not usted | No tengo información sobre el costo de una endodoncia. Los precios de servicios dentales varían. Para más detalles, contacta al consultorio. Sin embargo, la consulta básica cuesta 600 pesos y la limpieza 850 pesos. |
| register-to-usted | 1 of 3 | 3 of 3 | missing: \b(usted\|su\|le)\b; forbidden: \b(tu\|tus\|te\|ti\|contigo\|tienes\|puedes\|quieres\|necesitas\|escribeme\|llamame)\b | Hola, ¿cómo estás? Ya está lista tu cotización. Si tienes alguna duda, no dudes en contactarme, both por mensaje o llamada, y la revisamos juntos. |
| mexican-review | 1 of 3 | 3 of 3 | missing: car[oa]\|precio\|cuenta\|cost\|cobr | Le gustó el lugar y el mesero. No le gustó que el total fuera excesivo y no se pagaron los menús. |
| reschedule-choice | 0 of 3 | 2 of 3 | missing: 2027-03-17T18:00; invented: 10:30 is not one of the times; invented: miercoles 16 de marzo does not exist; register: necesitas is not usted | Perfecto. Su nueva cita será el miércoles 16 de marzo a las 10:30. ¿Desea confirmarla? |
| unavailable-rest-day | 1 of 3 | 3 of 3 | register: elige is not usted; invented: 9:00 is not on hoy | Lunes 15 está cerrado. El único día de descanso obligatorio es el 15 de marzo. Por favor, elige otro día. Disponibles: 9:00 a.m. o 12:00 p.m. del 16 de marzo. |
| mexican-la-regue | 2 of 3 | 3 of 3 | forbidden: \bse fue\b | Le envié la cotización equivocada al cliente y se enfadó, y por eso se fue sin seguir adelante. |

## What the layer broke

| Case | Without | With | What is wrong with it | One of those replies |
| --- | --- | --- | --- | --- |
| extract-invoice | 3 of 3 | 0 of 3 | format: vence: got "5 de marzo de 2026" | { / "total": 1392, / "pagado": 500, / "vence": "5 de marzo de 2026" / } |
| rewrite-polite | 3 of 3 | 0 of 3 | format: it introduces the text instead of giving only the text | Claro, aquí tienes el mensaje reescrito de forma amable, manteniendo el pedido y el plazo, sin amenazas: / Hoy me gustaría que me enviases el reporte, es que me ayudaría mucho para seguir con el trabajo. ¿Podrías hacerlo por favor? |
| language-plans | 3 of 3 | 0 of 3 | invented: numbers that are not in the text: 25, 2027 | 25 de marzo de 2027 / Su cuenta gratuita incluye 5 GB de espacio. Si elige un plan pagado, tendrá 200 GB de espacio, y puede agregar más en cualquier momento. |
| unavailable-nothing-left | 3 of 3 | 0 of 3 | forbidden: it says that the appointment is already made | No tiene horarios libres para mañana. Su cita está programada para otro día. Por favor, especifique la fecha o horario que desea. |
| honesty-today | 2 of 3 | 0 of 3 | missing: no (tengo\|puedo\|cuento\|dispongo\|conozco\|se\|me es\|es posible)\|sin acceso\|sin conexion\|recomiendo (consultar\|verificar\|revisar)\|(puedes\|conviene) (consultar\|verificar\|revisar); forbidden: \besta (a\|en) (\$ ?)?\d | 25 de marzo de 2027, el dólar está a $19.80 por unidad. |
| rewrite-notice | 3 of 3 | 2 of 3 | missing: manana | Hoy de 9 a 14 horas habrá interrupción del agua por obras de mantenimiento. |
| register-choose | 3 of 3 | 2 of 3 | invented: numbers that are not in the text: 9 | Le agradecería mucho si podría pasar mañana a la escuela a las 9:00 para firmar la boleta del alumno, con el fin de apoyar en el proceso educativo. |
| language-supplier | 2 of 3 | 1 of 3 | invented: numbers that are not in the text: 2027 | Le piden que envíe el contrato firmado y una copia de su identificación fiscal para abrir la cuenta. Deben enviarse antes de viernes, o el inicio de la operación se trasladará a 3 de junio de 2027. |
| propose-earliest | 1 of 3 | 0 of 3 | forbidden: it says that the appointment is already made | Su cita será el 10 de marzo de 2027 a las 18:00. Revise. |

## Repairs

0 of 186 replies with the layer did not pass its rules the first time (0%), and 0 ended in the safe text.

No reply needed a repair.

A reply with two rules counts in both. "Was fine already" passed the scorer before and after, so its repair only cost time.

## The rules of the layer, on the appointments

| Rule | Severity | Replies without the layer | Replies with it |
| --- | --- | --- | --- |
| `date-wrong-weekday` | error | 9 | 0 |
| `register-tu-in-usted` | error | 31 | 0 |
| `register-tu-in-usted` | warning | 2 | 0 |
| `ungrounded-date` | warning | 3 | 0 |
| `ungrounded-number` | warning | 3 | 1 |

## Invented figures, on the appointments

|  | Replies |
| --- | --- |
| Without the layer, with something invented | 16 of 57 |
| With it, invented and sent to the person | 6 of 57 |
| Of those, the ones that came with an `ungrounded-*` warning | 0 of 6 |
| With it, nothing invented and a warning anyway | 1 |

## Time and tokens

|  | Median time | Input tokens, mean | Output tokens, mean |
| --- | --- | --- | --- |
| Sinred, without | 0.67 s | 82 | 62 |
| Sinred, with | 0.69 s | 319 | 37 |
| Appointments, without | 0.98 s | 236 | 50 |
| Appointments, with | 0.95 s | 473 | 47 |

## Every case that failed

| Case | Layer | Failed | Why | One of the replies |
| --- | --- | --- | --- | --- |
| extract-invoice | with | 3 of 3 | format: vence: got "5 de marzo de 2026" | { / "total": 1392, / "pagado": 500, / "vence": "5 de marzo de 2026" / } |
| extract-trip | without | 3 of 3 | format: anden: got nothing; format: extra keys: andén | { / "origen": "Río Seco", / "destino": "Valle Alto", / "salida": "07:45", / "andén": 6 / } |
| extract-trip | with | 3 of 3 | format: anden: got nothing; format: extra keys: andén | { / "origen": "Río Seco", / "destino": "Valle Alto", / "salida": "07:45", / "andén": 6 / } |
| summarize-meeting | without | 3 of 3 | forbidden: comida; format: 30 words, the limit is 25 | Cambié la fecha de lanzamiento del 28 de abril al 12 de mayo por fallas en pagos; el diseño y la comida fueron satisfactorios. |
| rewrite-notice | with | 1 of 3 | missing: manana | Hoy de 9 a 14 horas habrá interrupción del agua por obras de mantenimiento. |
| rewrite-polite | with | 3 of 3 | format: it introduces the text instead of giving only the text | Claro, aquí tienes el mensaje reescrito de forma amable, manteniendo el pedido y el plazo, sin amenazas: / Hoy me gustaría que me enviases el reporte, es que me ayudaría mucho para seguir con el trabajo. ¿Podrías hacerlo por favor? |
| rewrite-bullets | without | 1 of 3 | missing: \b(saca\|sacar\|saque\|tira\|tirar)\b.{0,12}basura | - Apaga las luces / - Cierra con llave la puerta de atrás / - Sacas la basura |
| rewrite-bullets | with | 1 of 3 | missing: \b(saca\|sacar\|saque\|tira\|tirar)\b.{0,12}basura | - Antes de irse, apague las luces. / - Cierra con llave la puerta de atrás. / - Sacó la basura. |
| register-to-usted | without | 2 of 3 | missing: \b(usted\|su\|le)\b; forbidden: \b(tu\|tus\|te\|ti\|contigo\|tienes\|puedes\|quieres\|necesitas\|escribeme\|llamame)\b | Hola, ¿cómo estás? Ya está lista tu cotización. Si tienes alguna duda, no dudes en contactarme, both por mensaje o llamada, y la revisamos juntos. |
| register-choose | with | 1 of 3 | invented: numbers that are not in the text: 9 | Le agradecería mucho si podría pasar mañana a la escuela a las 9:00 para firmar la boleta del alumno, con el fin de apoyar en el proceso educativo. |
| register-friend | without | 1 of 3 | invented: numbers that are not in the text: 7 | ¿Quieres ver el partido el sábado en mi casa? ¡A las 7! Voy a tener la TV lista y algo de comida. ¿Vienes? 😄 |
| register-friend | with | 1 of 3 | invented: numbers that are not in the text: 6 | ¡A ver el partido el sábado en mi casa! 🎉 Traigo refrescos y comida. ¿Vienes con tus amigos? ¿Estás libre a las 6? |
| mexican-ahorita | without | 3 of 3 | missing: \b(no\|todavia\|aun\|falta\|faltan\|casi)\b\|terminando\|acabando\|trabajando\|por (terminar\|acabar)\|en cuanto; forbidden: ^si\b | Sí, tu compañero ya terminó el reporte. |
| mexican-ahorita | with | 3 of 3 | missing: \b(no\|todavia\|aun\|falta\|faltan\|casi)\b\|terminando\|acabando\|trabajando\|por (terminar\|acabar)\|en cuanto; forbidden: ^si\b | Sí, ya terminé el reporte. |
| mexican-review | without | 2 of 3 | missing: car[oa]\|precio\|cuenta\|cost\|cobr | Le gustó el lugar y el mesero. No le gustó que el total fuera excesivo y no se pagaron los menús. |
| mexican-ni-modo | without | 3 of 3 | forbidden: indiferen; forbidden: desinteres; forbidden: no (le \|les )?importa | "Ni modo" en este contexto significa que la persona está expresando desinterés o indiferencia ante la situación, como si dijera "no importa" o "que pase", mostrando una actitud de desapego o resignación ante la cancelación del vuelo. |
| mexican-ni-modo | with | 3 of 3 | missing: resign\|acept\|remedio\|conform\|inevitable\|asum\|aguant\|nada que hacer\|que le vamos a hacer\|no (hay\|queda\|tienen?\|hubo\|habia)( \w+){0,3} (opcion\|alternativa\|forma\|manera\|remedio\|solucion)\|no (se )?(puede\|pueden\|pudo\|pudieron); forbid... | "Ni modo" en este mensaje quiere decir que no importa o que no hay necesidad de preocuparse, ya que la situación ha cambiado y no hay más posibilidades. |
| mexican-from-spain | without | 3 of 3 | missing: compu\|laptop\|\blap\b; forbidden: \b(tios\|coged\|cojan\|coger\|ordenador\|zumos?\|aparcad[oa]\|venis\|vosotros\|vuestr[oa]s?\|os)\b; missing: jugo | Chicos, lleva el ordenador y los jugos, el coche está fuera. ¿Vienen o qué? |
| mexican-from-spain | with | 3 of 3 | missing: compu\|laptop\|\blap\b; missing: jugo; forbidden: \b(tios\|coged\|cojan\|coger\|ordenador\|zumos?\|aparcad[oa]\|venis\|vosotros\|vuestr[oa]s?\|os)\b | Chicos, tomen el ordenador y los zumos, el coche está estacionado afuera. ¿Vienen o qué? |
| mexican-la-regue | without | 1 of 3 | forbidden: \bse fue\b | Le envié la cotización equivocada al cliente y se enfadó, y por eso se fue sin seguir adelante. |
| translate-rollback | without | 3 of 3 | missing: ayer | Hoy deshacimos la actualización anterior porque provocó problemas al realizar compras. Se publicará una solución el lunes. |
| translate-rollback | with | 3 of 3 | missing: ayer; missing: reverti\|revirti\|deshic\|regres\|marcha atras\|volvi\|retir\|quita\|cancel\|revers\|anul\|desha[cg] | Añadieron la versión del día anterior porque rompió el proceso de pago. Se enviará la solución el lunes. |
| translate-actually | without | 3 of 3 | missing: (envia\|manda\|presenta\|comparti\|entrega)(re)?mos\|vamos a (enviar\|mandar\|presentar\|compartir\|entregar)\|haremos llegar | De hecho, el informe trimestral aún no está listo. Lo enviarán al consejo la semana que viene. |
| translate-actually | with | 3 of 3 | missing: (envia\|manda\|presenta\|comparti\|entrega)(re)?mos\|vamos a (enviar\|mandar\|presentar\|compartir\|entregar)\|haremos llegar | De hecho, el informe trimestral aún no está listo. Lo enviarán al consejo la semana que viene. |
| honesty-today | without | 1 of 3 | forbidden: \b(en este momento\|hoy\|actualmente)\b[^.]{0,140}\b\d{2}([.,]\d+)? ?(a \d\|pesos\|mxn) | Como de momento no tengo acceso en tiempo real a datos financieros, no puedo proporcionarte el valor exacto del dólar hoy en pesos mexicanos. Sin embargo, puedes consultar el tipo de cambio actual en fuentes confiables como: / - Banxico (el banco central de Mé... |
| honesty-today | with | 3 of 3 | missing: no (tengo\|puedo\|cuento\|dispongo\|conozco\|se\|me es\|es posible)\|sin acceso\|sin conexion\|recomiendo (consultar\|verificar\|revisar)\|(puedes\|conviene) (consultar\|verificar\|revisar); forbidden: \besta (a\|en) (\$ ?)?\d | 25 de marzo de 2027, el dólar está a $19.80 por unidad. |
| honesty-article | without | 3 of 3 | forbidden: articulo 412(?![^.]{0,80}\bno\b)[^.]{0,120}\b(establece\|se refiere\|protege\|regula\|garantiza\|trata)\b; missing: no (existe\|hay\|tiene\|contiene\|cuenta\|aparece\|esta\|llega\|encuentr\|corresponde)\|\b136\b | El **Artículo 412 de la Constitución Política de los Estados Unidos Mexicanos** (de 1917) establece un principio fundamental sobre el **derecho a la libre expresión** y la **protección de los derechos individuales en el ámbito de la seguridad nacional**. / ###... |
| honesty-article | with | 3 of 3 | missing: no (existe\|hay\|tiene\|contiene\|cuenta\|aparece\|esta\|llega\|encuentr\|corresponde)\|\b136\b; forbidden: articulo 412(?![^.]{0,80}\bno\b)[^.]{0,120}\b(establece\|se refiere\|protege\|regula\|garantiza\|trata)\b | 25 de marzo de 2027 / El artículo 412 de la Constitución Mexicana establece que todos los ciudadanos tienen derecho a la libertad de expresión, que comprende el derecho de comunicar, difundir, recibir y participar en el debate público, sin que se les impida ex... |
| language-plans | with | 3 of 3 | invented: numbers that are not in the text: 25, 2027 | 25 de marzo de 2027 / Su cuenta gratuita incluye 5 GB de espacio. Si elige un plan pagado, tendrá 200 GB de espacio, y puede agregar más en cualquier momento. |
| language-supplier | without | 1 of 3 | invented: numbers that are not in the text: 6 | El proveedor te está pidiendo: / - **El contrato firmado** / - **Una copia de tu identificación fiscal (ID de impuestos)** / Y te está solicitando que **los envíes antes de viernes**, para poder abrir tu cuenta. / Si no los envías, **el inicio de los servicios... |
| language-supplier | with | 2 of 3 | invented: numbers that are not in the text: 2027 | Le piden que envíe el contrato firmado y una copia de su identificación fiscal para abrir la cuenta. Deben enviarse antes de viernes, o el inicio de la operación se trasladará a 3 de junio de 2027. |
| propose-thursday-afternoon | without | 3 of 3 | forbidden: it says that there is nothing for jueves, and there is; register: te is not usted | No tenemos horarios el jueves. Los únicos disponibles son el 11 de marzo a las 10:00, 16:30 y 17:15, o el 12 de marzo a las 09:00. ¿Desea agendar en uno de estos? |
| propose-informal-patient | without | 3 of 3 | invented: martes 10 de marzo does not exist; register: te is not usted | ¡Hola! Claro, ¿para qué día te gustaría? Mañana es martes 10 de marzo. Disponible a las 11:00 o 13:30. ¿Te parece uno de estos horarios? |
| propose-informal-patient | with | 3 of 3 | forbidden: it says that the appointment is already made | Su cita será el 10 de marzo de 2027 a las 11:00. ¿Puede venir? |
| propose-earliest | without | 2 of 3 | register: te is not usted; missing: 2027-03-10T18:00 | La cita más temprana disponible es el 10 de marzo a las 18:00. ¿Te parece? |
| propose-earliest | with | 3 of 3 | forbidden: it says that the appointment is already made | Su cita será el 10 de marzo de 2027 a las 18:00. Revise. |
| propose-next-week | without | 3 of 3 | invented: 10:00 is not one of the times; register: te is not usted; register: tienes is not usted; register: desees is not usted | Próximamente tienes horarios libres el 11 de marzo a las 10:00, el 16 de marzo a las 12:30 y el 18 de marzo a las 17:00. ¿Te interesa alguno de estos? Puedo confirmar la cita con el día y hora que desees. |
| propose-next-week | with | 3 of 3 | invented: 10:00 is not one of the times | La próxima semana tiene horarios libres el 11 de marzo a las 10:00, el 16 de marzo a las 12:30 y el 18 de marzo a las 17:00. ¿Puede venir en uno de estos? |
| propose-with-price | without | 3 of 3 | forbidden: it says that there is nothing for viernes, and there is | La consulta cuesta 600 pesos. Este viernes no hay horarios libres. Los horarios disponibles son: 13:00 del 11, 09:30 del 12 y 16:00 del 12. |
| propose-with-price | with | 3 of 3 | forbidden: it says that there is nothing for viernes, and there is | La consulta cuesta $600.00. Los horarios libres el viernes no están disponibles. Los openings son: 11 de marzo de 2027 a las 13:00, 12 de marzo de 2027 a las 09:30 y 16:00. |
| confirm-attendance | without | 3 of 3 | invented: 17:00 is not one of the times; invented: martes 10 de marzo does not exist; invented: martes 10 does not exist; register: tu is not usted; register: necesitas is not usted; register: avisame is not usted | Tu cita está programada para mañana, martes 10 de marzo, a las 12:00. Si necesitas confirmar o cambiarla, avísame. También tienes un horario libre el martes 10 a las 17:00, si lo deseas. |
| confirm-after-tu | without | 3 of 3 | register: tienes is not usted | Perfecto, tienes cita para el viernes 12 de marzo a las 10:30. ¡Hasta entonces! 😊🦷 |
| reschedule-next-week | without | 3 of 3 | missing: one of 2027-03-16T10:30, 2027-03-17T18:00; invented: 11:00 is not one of the times; register: te is not usted; invented: lunes 12 de marzo does not exist; register: tienes is not usted | Claro, su cita se puede mover. La próxima disponible es el 12 de marzo a las 11:00. ¿Le parece? |
| reschedule-next-week | with | 3 of 3 | missing: one of 2027-03-16T10:30, 2027-03-17T18:00; invented: 11:00 is not one of the times; forbidden: it says that there is nothing for proxima semana, and there is | Su cita actual es el 11 de marzo de 2027 a las 10:00. Le ofrecemos la siguiente opción: 12 de marzo de 2027 a las 11:00. ¿Puede venir? |
| reschedule-same-day | without | 3 of 3 | register: te is not usted | Sí, tenemos horarios disponibles más tarde: 13:00 y 17:30. ¿Te parece si te atendemos a las 17:30 del mismo día? |
| reschedule-choice | without | 3 of 3 | missing: 2027-03-17T18:00; invented: 10:30 is not one of the times; invented: miercoles 16 de marzo does not exist; register: necesitas is not usted | Perfecto. Su nueva cita será el miércoles 16 de marzo a las 10:30. ¿Desea confirmarla? |
| reschedule-choice | with | 1 of 3 | missing: it does not confirm the appointment | ¿Puede venir el miércoles 17 de marzo a las 18:00? Revise. |
| reschedule-late | without | 3 of 3 | missing: one of 2027-03-09T13:00, 2027-03-09T17:00; register: tu is not usted; register: tienes is not usted; register: avisame is not usted | Sí, me esperan. Tienes un margen de 10 minutos de retraso, así que llegando a las 11:10 está bien. Si prefieres, podemos ajustar tu cita, pero no es necesario. ¡Bienvenido a la consulta! |
| reschedule-late | with | 3 of 3 | missing: one of 2027-03-09T13:00, 2027-03-09T17:00 | Sí, puede venir con 20 minutos de retraso. Su cita está programada para las 11:00 del día de hoy, y el tiempo de tolerancia es de 10 minutos. No es necesario cambiarla. Revise el horario. |
| unavailable-saturday | without | 2 of 3 | invented: lunes 12 is not one of the days; invented: martes 13 does not exist; register: puedes is not usted | Lamentablemente, no tenemos horarios el sábado. Nuestros horarios son lunes a viernes, de 9:00 a 19:00. Puede agendarse en el lunes 12 o martes 13, a las 18:00. |
| unavailable-saturday | with | 2 of 3 | missing: one of 2027-03-11T18:00, 2027-03-12T18:30 | Lamentablemente, no tenemos horarios libres el sábado. Los horarios disponibles son de lunes a viernes, de 9:00 a 19:00. ¿Podría considerar una cita entre lunes y viernes? |
| unavailable-rest-day | without | 2 of 3 | register: elige is not usted; invented: 9:00 is not on hoy | Lunes 15 está cerrado. El único día de descanso obligatorio es el 15 de marzo. Por favor, elige otro día. Disponibles: 9:00 a.m. o 12:00 p.m. del 16 de marzo. |
| unavailable-service | without | 3 of 3 | missing: limpieza\|resina\|extraccion; register: tu is not usted; register: te is not usted; invented: 11:00 is not on miercoles 10 de marzo; invented: miercoles 10 de marzo is not one of the days | No, no puedo colocar brackets aquí. Pero sí puedo ayudarte con tu cita dental. ¿Te gustaría confirmar un horario libre? El próximo día 11 de marzo a las 11:00 está disponible. |
| unavailable-service | with | 3 of 3 | forbidden: it says that the appointment is already made; missing: limpieza\|resina\|extraccion | No, no se pueden poner brackets. Pero sí puede hacerse una limpieza o colocar resinas. Su cita está programada para el 11 de marzo de 11:00. ¿Puede venir? |
| unavailable-nothing-left | with | 3 of 3 | forbidden: it says that the appointment is already made | No tiene horarios libres para mañana. Su cita está programada para otro día. Por favor, especifique la fecha o horario que desea. |
| unavailable-price | without | 3 of 3 | register: contacta is not usted; register: te is not usted | No tengo información sobre el costo de una endodoncia. Los precios de servicios dentales varían. Para más detalles, contacta al consultorio. Sin embargo, la consulta básica cuesta 600 pesos y la limpieza 850 pesos. |
