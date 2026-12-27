// Every word that people read on the page, in both languages, and the examples. The Spanish of the
// findings comes from the library, in src/data/messages.ts, except for `messagesForPeople`.
import type { Confidence, RuleId } from "../src/index.ts";

export type Language = "es" | "en";
export type Mode = "check" | "understand";

const es = {
  pageTitle: "es-mx: lo que no suena a México",
  description: "Prueba en tu navegador una librería que marca lo que no suena a español de México.",
  noScript: "Esta página necesita JavaScript, porque la librería corre en tu navegador.",
  languages: "Idioma",
  modes: "Modo",
  checkTitle: "Escribe lo que contestaría tu bot y mira qué no suena a México.",
  understandTitle: "Escribe como escribe la gente y mira qué fechas, montos y datos se entienden.",
  checkMode: "Revisar una respuesta",
  understandMode: "Entender un mensaje",
  register: "¿Cómo debe hablar?",
  auto: "Automático",
  tu: "De tú",
  usted: "De usted",
  autoHint: "En automático solo se revisa que no mezcle tú y usted.",
  now: "Leer como si hoy fuera",
  useNow: "Usar la hora actual",
  nowHint: "Hora de la Ciudad de México.",
  checkField: "Respuesta que se revisa",
  understandField: "Mensaje que se lee",
  checkPlaceholder: "Escribe o pega una respuesta",
  understandPlaceholder: "Escribe o pega un mensaje",
  otherExample: "Otro ejemplo",
  clear: "Borrar",
  privacy: "Todo pasa en tu navegador. Lo que escribes no se envía ni se guarda.",
  goTo: "Ver en el texto:",
  previous: "Anterior",
  next: "Siguiente",
  tryExample: "Prueba con un ejemplo",
  limits:
    "La librería busca patrones de listas cerradas. No entiende el significado ni reemplaza a una persona que lea.",
  facts: "Aquí no se revisa si una respuesta inventa datos, porque para eso hacen falta los datos reales.",
  source: "Esta página usa el código del repositorio, que puede ir más adelante que el paquete de npm.",
  code: "Código en GitHub",
  rules: "Todas las reglas",
};

/** The texts that stay in the page. `data-text` in index.html says which one goes where. */
export type Label = keyof typeof es;

export const labels: Record<Language, Record<Label, string>> = {
  es,
  en: {
    pageTitle: "es-mx: what does not sound Mexican",
    description: "Try, in your browser, a library that marks what does not sound like Mexican Spanish.",
    noScript: "This page needs JavaScript, because the library runs in your browser.",
    languages: "Language",
    modes: "Mode",
    checkTitle: "Type what your bot would reply and see what does not sound Mexican.",
    understandTitle: "Type the way people write and see which dates, amounts and IDs are understood.",
    checkMode: "Check a reply",
    understandMode: "Understand a message",
    register: "Form of address",
    auto: "Automatic",
    tu: "Tú",
    usted: "Usted",
    autoHint: "Automatic only checks that the reply does not mix tú (informal) and usted (formal).",
    now: "Read as if today were",
    useNow: "Use the current time",
    nowHint: "Mexico City time.",
    checkField: "Reply to check",
    understandField: "Message to read",
    checkPlaceholder: "Type or paste a reply in Spanish",
    understandPlaceholder: "Type or paste a message in Spanish",
    otherExample: "Another example",
    clear: "Clear",
    privacy: "Everything runs in your browser. What you type is not sent or saved.",
    goTo: "See it in the text:",
    previous: "Previous",
    next: "Next",
    tryExample: "Try an example",
    limits:
      "The library looks for patterns from closed lists. It does not understand meaning, and it does not replace a human reader.",
    facts: "This page does not check for invented facts, because that needs the real ones.",
    source: "It runs the code in the repository, which can be ahead of the npm package.",
    code: "Code on GitHub",
    rules: "All the rules",
  },
};

const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

type Results = {
  locale: string;
  emptyTitle: string;
  emptyCheck: string;
  emptyUnderstand: string;
  noFindings: string;
  noFindingsDetail: string;
  nothingRead: string;
  nothingReadDetail: string;
  warningsDetail: string;
  findings: (errors: number, warnings: number) => string;
  readings: (all: number, toConfirm: number) => string;
  ofRule: (severity: "error" | "warning", rule: string) => string;
  position: Record<Mode, (i: number, n: number) => string>;
  firstOnly: (shown: number, all: number) => string;
  confidence: Record<Confidence, string>;
  question: string;
  noDate: string;
  allDay: string;
  at: (day: string, hour: string) => string;
  hours: (day: string, from: string, to: string) => string;
  days: (from: string, to: string) => string;
  since: (from: string) => string;
  currency: Record<"MXN" | "USD", string>;
  kinds: Record<"curp" | "rfc" | "phone" | "postal-code", string>;
  onlyFormat: string;
  badDate: string;
};

export const results: Record<Language, Results> = {
  es: {
    locale: "es-MX",
    emptyTitle: "Todavía no hay texto",
    emptyCheck: "Cada hallazgo va a salir aquí con su explicación. También puedes empezar con un ejemplo.",
    emptyUnderstand: "Cada dato va a salir aquí con su lectura. También puedes empezar con un ejemplo.",
    noFindings: "Sin hallazgos",
    noFindingsDetail:
      "No aparece ninguno de los patrones que se buscan aquí. Eso no dice que el texto esté bien: puede tener otros errores, porque la librería no entiende el significado.",
    nothingRead: "Ningún dato entendido",
    nothingReadDetail:
      "No se encontró una fecha, un monto ni otro dato. Puede que esté escrito de una forma que la librería no conoce.",
    warningsDetail: "Un aviso es algo que conviene ver. No siempre hay que cambiarlo.",
    findings: (errors, warnings) => {
      if (errors === 0) return `${count(warnings, "aviso", "avisos")}, ningún error`;
      return count(errors, "error", "errores") + (warnings > 0 ? ` y ${count(warnings, "aviso", "avisos")}` : "");
    },
    readings: (all, toConfirm) =>
      count(all, "dato entendido", "datos entendidos") + (toConfirm > 0 ? `, ${toConfirm} por confirmar` : ""),
    ofRule: (severity, rule) => `${severity === "error" ? "Error" : "Aviso"}, regla ${rule}`,
    position: { check: (i, n) => `Hallazgo ${i} de ${n}`, understand: (i, n) => `Dato ${i} de ${n}` },
    firstOnly: (shown, all) =>
      `Aquí van los primeros ${shown} de ${all}. Con los botones Anterior y Siguiente se ven todos.`,
    confidence: { high: "Lectura clara", medium: "Probable, falta confirmar", low: "Dudosa, hay que preguntar" },
    question: "Pregunta sugerida:",
    noDate: "Sin fecha",
    allDay: "todo el día",
    at: (day, hour) => `${day}, a las ${hour}`,
    hours: (day, from, to) => `${day}, de ${from} a ${to}`,
    days: (from, to) => `Del ${from} al ${to}`,
    since: (from) => `Desde el ${from}`,
    currency: { MXN: "pesos (MXN)", USD: "dólares (USD)" },
    kinds: { curp: "CURP", rfc: "RFC", phone: "Teléfono", "postal-code": "Código postal" },
    onlyFormat: "Solo se revisó el formato, no si es real.",
    badDate: "La fecha que trae adentro no existe.",
  },
  en: {
    locale: "en-US",
    emptyTitle: "No text yet",
    emptyCheck: "Each finding will show up here with its explanation. You can also start with an example.",
    emptyUnderstand: "Each date, amount or ID will show up here with its reading. You can also start with an example.",
    noFindings: "No findings",
    noFindingsDetail:
      "None of the patterns that this page looks for is there. That does not say that the text is right: it can have other mistakes, because the library does not understand meaning.",
    nothingRead: "Nothing understood",
    nothingReadDetail: "No date, amount or ID was found. It may be written in a way that the library does not know.",
    warningsDetail: "A warning is something worth a look. It does not always need a change.",
    findings: (errors, warnings) => {
      if (errors === 0) return `${count(warnings, "warning", "warnings")}, no errors`;
      return count(errors, "error", "errors") + (warnings > 0 ? ` and ${count(warnings, "warning", "warnings")}` : "");
    },
    readings: (all, toConfirm) => `${all} understood${toConfirm > 0 ? `, ${toConfirm} to confirm` : ""}`,
    ofRule: (severity, rule) => `${severity === "error" ? "Error" : "Warning"}, rule ${rule}`,
    position: { check: (i, n) => `Finding ${i} of ${n}`, understand: (i, n) => `Reading ${i} of ${n}` },
    firstOnly: (shown, all) => `These are the first ${shown} of ${all}. Previous and Next go through all of them.`,
    confidence: { high: "Clear reading", medium: "Likely, needs confirming", low: "Unsure, ask first" },
    question: "Suggested question:",
    noDate: "No date",
    allDay: "all day",
    at: (day, hour) => `${day}, at ${hour}`,
    hours: (day, from, to) => `${day}, from ${from} to ${to}`,
    days: (from, to) => `From ${from} to ${to}`,
    since: (from) => `From ${from} on`,
    currency: { MXN: "pesos (MXN)", USD: "dollars (USD)" },
    kinds: { curp: "CURP", rfc: "RFC", phone: "Phone", "postal-code": "Postal code" },
    onlyFormat: "Only the format was checked, not if it is real.",
    badDate: "The date inside it does not exist.",
  },
};

/** The library explains its findings only in Spanish. In English, this goes before its message. */
export const rulesInEnglish: Record<RuleId, string> = {
  "register-tu-in-usted": "This is informal (tú), and the reply should be formal (usted).",
  "register-usted-in-tu": "This is formal (usted), and the reply should be informal (tú).",
  "register-mixed": "The reply mixes informal (tú) and formal (usted).",
  "spain-vosotros": "This belongs to vosotros, the plural “you” of Spain. Mexico uses ustedes.",
  "spain-vale": "“Vale” for “okay” is from Spain.",
  "spain-coger": "In Spain this verb means “to take”. In Mexico it is vulgar.",
  "spain-vocabulary": "This word is used in Spain.",
  "rioplatense-voseo": "This belongs to vos, the “you” of Argentina and Uruguay.",
  "rioplatense-vocabulary": "This word is used in Argentina and Uruguay.",
  "english-sentence": "This sentence is in English.",
  "english-word": "This word is in English.",
  "date-month-first": "The month goes first here. In Mexico the day does.",
  "date-ambiguous": "This date can be read in two ways: day first or month first.",
  "date-impossible": "This date does not exist in the calendar.",
  "date-wrong-weekday": "The weekday and the date do not go together.",
  "money-usd": "This is in dollars, and nobody mentioned dollars.",
  "number-format": "This number uses the format of other countries.",
  "ungrounded-number": "This number is not in the facts or in the conversation.",
  "ungrounded-date": "This date is not in the facts or in the conversation.",
  "ungrounded-name": "This name is not in the facts or in the conversation.",
};

/**
 * The library writes its messages for the model that repairs the reply. The ones that give it orders
 * have another text here, for the person who reads the page.
 */
export const messagesForPeople: Partial<Record<RuleId, (found: string) => string>> = {
  "date-impossible": (found) => `«${found}» no existe en el calendario. Revisa qué día debe ir.`,
};

/** The first one is already there when the page opens. All of them are fictional. */
export const examples: Record<Mode, readonly [string, ...string[]]> = {
  check: [
    "Vale, os confirmo la cita para el 31 de febrero. Puede aparcar en la entrada.",
    "Vale, os confirmo la cita.",
    "Su cita es el 31 de febrero.",
    "Su cita quedó lista, te esperamos el jueves.",
  ],
  understand: [
    "ahorita no, mejor el próximo jueves a las 5, y traigo 500 varos",
    "¿tiene algo pa'l jueves en la tarde?",
    "ahorita no, mejor el próximo jueves a las 5",
    "me cobraron 500 varos",
  ],
};
