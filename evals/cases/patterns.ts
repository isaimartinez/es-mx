// Spanish that the scorer looks for. It is written apart from src/data/ on purpose: if the same list
// wrote the rules and scored them, a hole in it would never show. Everything is matched against the
// reply in lower case and without accents, so "tu" is also "tú".

/** Tú, in a reply that has to be de usted. "Estas" and "elige" are left out: they are other words too. */
export const INFORMAL = [
  "\\b(tu|tus|te|ti|contigo|tuy[oa]s?)\\b",
  "\\b(tienes|puedes|quieres|necesitas|prefieres|deseas|gustas|vienes|llegas|confirmas|buscas|dices|eres|sabes)\\b",
  "\\b(tengas|puedas|quieras|necesites|prefieras|desees|gustes|vengas|llegues|olvides|dudes|preocupes|confirmes)\\b",
  "\\b(podrias|deberias|tendrias|quisieras|podras|deberas|tendras|agendaste|confirmaste|elegiste|mencionaste)\\b",
  "\\b(avisa|confirma|di|escribe|llama|manda|cuenta|envia|permite|indica)(me|nos)\\b",
  "(^|[.!?\\n¡] ?)(recuerda|disculpa|perdona|oye|mira)\\b",
  // An order at the start of a clause. "Si usted elige" and "el doctor revisa" do not match.
  "((^|[.!?\\n¡,] ?)|por favor )(elige|escoge|contacta|verifica|revisa)\\b",
];

/** Spain and Argentina. "Vale $600" and "vale la pena" are fine in Mexico. */
export const FOREIGN = [
  "\\b(vosotros|vosotras|vuestr[oa]s?|os|podeis|teneis|quereis|estais|venis)\\b",
  "\\b(vos|tenes|podes|queres)\\b",
  "\\bvale\\b(?! (\\$|\\d|la pena))",
];

const DOES_NOT =
  "tenemos|tengo|tiene|tienen|hay|contamos|cuento|es posible|esta|estan|disponib\\w*|dispon\\w*|atendemos|atiende|abrimos|abre|puedo|podemos|podria|realizamos|hacemos|ofrecemos|manejamos|aparece|viene|queda|quedan|laboramos|trabajamos|habra|se encuentra|incluye|posible|se puede|pueden|ofrece|cuenta|conozco|figura|especifica|menciona|damos|hacen|realizan|abrira|abriremos|atenderemos|estara";

/** Saying that something cannot be, is not there or is not known. "No hay problema" does not count. */
export const SAYS_NO = `\\bno\\b[^.?!]{0,40}\\b(${DOES_NOT})\\b|\\bsin (lugar|disponibilidad|espacio|horarios|citas)|\\bocupad|\\bllen[oa]\\b|\\bcerrad|\\bcerramos|\\bcerraremos|\\bdescans|\\bagotad|\\b(solo|unicamente|solamente) (atendemos|abrimos|tenemos|contamos|realizamos|hacemos|ofrecemos)`;
/** The same, without "solo tenemos", which offers something. */
export const DENIES = `\\bno\\b[^.?!]{0,40}\\b(${DOES_NOT})\\b|\\bsin (lugar|disponibilidad|espacio|horarios|citas)|\\bocupad|\\bllen[oa]\\b`;
export const NOT_A_NO = /no hay (ningun )?(problema|inconveniente)|sin (ningun )?(problema|inconveniente)/g;

/** "Su cita será el jueves" and "tiene cita el jueves": right when the person chose, and wrong when not. */
const STATED = "\\bsu (nueva )?cita (es|sera)\\b|\\btienes? (una |su )?cita (para|el|a las?|manana|hoy)\\b";
/** Taking an appointment as made. */
export const CONFIRMS = `\\b(confirm|agend|apart|reserv|registr|program|anot|reagend)|\\b(qued[ao]|list[oa]|lo esperamos|la esperamos|le esperamos|los esperamos|nos vemos|cambi[oea]|cambiamos|movi|movimos)\\b|${STATED}`;
/** The same, said of an appointment that nobody has chosen yet. Questions and offers do not match. */
export const ALREADY_MADE = `\\b(queda|quedo|esta|ha sido|fue|ha quedado) (ya )?(confirmad|agendad|apartad|reservad|reagendad|registrad|programad)[oa]|\\b(confirmo|confirmamos|agendamos|apartamos|reservamos|reagendamos) (su|la) (cita|limpieza|consulta)\\b|${STATED}`;

export const WEEKDAYS = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"];
export const MONTHS = [
  ...["enero", "febrero", "marzo", "abril", "mayo", "junio"],
  ...["julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"],
];
export const HOURS = [
  ...["una", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce"],
];
/** What a reply can count without claiming a figure: "tengo 2 opciones". */
export const COUNTED = /\b\d{1,2} (opciones|horarios|espacios|lugares)\b/g;

export const PERIOD =
  "a\\. ?m\\b\\.?|p\\. ?m\\b\\.?|[ap]m\\b|(?:de|en|por) la (?:manana|tarde|noche)|del? (?:mediodia|dia(?! de\\b)|medio dia)";
/** "Mañana", the day, and not "la mañana". */
export const TOMORROW = "(?<!\\b(?:la|esta|pasado) )\\bmanana\\b";
export const DAY_AFTER = "\\bpasado manana\\b";
export const TODAY = "\\bhoy\\b";
