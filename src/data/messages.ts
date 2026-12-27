// What people read, one message per rule. `found` is the text that the rule points at, and `fix` is
// what to write in its place, when there is no doubt.

type Message = (found: string, hint?: string, fix?: string) => string;

const instead = (hint?: string) => (hint === undefined ? "" : ` En México se dice «${hint}».`);

export const messages = {
  "register-tu-in-usted": (found, hint) =>
    hint === undefined
      ? `«${found}» es de tú, y la respuesta debe hablar de usted.`
      : `«${found}» parece una orden de tú. De usted se dice «${hint}».`,
  "register-usted-in-tu": (found) => `«${found}» es de usted, y la respuesta debe hablar de tú.`,
  "register-mixed": (found, hint) => `La respuesta mezcla tú y usted: empieza con «${hint}» y luego dice «${found}».`,
  "spain-vosotros": (found) => `«${found}» es de vosotros. En México se habla de ustedes.`,
  "spain-vale": () => "«Vale» para decir que sí es de España. En México se dice «de acuerdo», «claro» o «está bien».",
  "spain-coger": (found) => `«${found}» es vulgar en México. Usa «tomar», «agarrar» o «contestar», según el caso.`,
  "spain-vocabulary": (found, hint) => `«${found}» se usa en España.${instead(hint)}`,
  "rioplatense-voseo": (found) => `«${found}» es voseo. En México se habla de tú o de usted.`,
  "rioplatense-vocabulary": (found, hint) => `«${found}» se usa en Argentina y Uruguay.${instead(hint)}`,
  "english-sentence": () => "Esta oración está en inglés.",
  "english-word": (found, hint) => `«${found}» está en inglés.${instead(hint)}`,
  "date-month-first": (found) => `«${found}» tiene el mes primero. En México va primero el día.`,
  "date-ambiguous": (found) => `«${found}» se puede leer de dos maneras. Escribe el mes con letra.`,
  // It does not say how many days the month has, or a model could take the last one as the date.
  "date-impossible": (found) =>
    `«${found}» no existe en el calendario. No inventes otra fecha: usa una de los datos o de la conversación, o pregunta qué día sería.`,
  // It asks for a copy because, told only what to write, Qwen3 4B sometimes sent back just the date.
  "date-wrong-weekday": (found, hint, fix) =>
    `«${found}» no existe: ${hint}. ${
      fix === undefined
        ? "Revisa cuál de los dos está mal, el día de la semana o la fecha."
        : `Copia tu mensaje completo, desde la primera oración, y cambia solo «${found}» por «${fix}».`
    }`,
  "money-usd": (found) => `«${found}» está en dólares, y nadie habló de dólares.`,
  "number-format": (found, hint) => `«${found}» usa el formato de otros países. En México se escribe «${hint}».`,
  "ungrounded-number": (found) => `«${found}» no aparece en los datos ni en la conversación.`,
  "ungrounded-date": (found) => `«${found}» no aparece en los datos ni en la conversación.`,
  "ungrounded-name": (found) => `«${found}» no aparece en los datos ni en la conversación.`,
} satisfies Record<string, Message>;
