// Closed lists. A form that is also another word is left out, or used only where it cannot be the
// other one: "citas", "dudas" and "firmas" are nouns, and "confirma" is also what usted does.

/** "Tú" and its verbs, wherever they appear. */
export const informalWords = [
  ...["tú", "tu", "tus", "te", "ti", "contigo", "tuyo", "tuya", "tuyos", "tuyas"],
  // Present
  ...["tienes", "puedes", "quieres", "necesitas", "debes", "vienes", "vas", "estás", "eres", "sabes", "haces"],
  ...["dices", "prefieres", "deseas", "gustas", "sigues", "llegas", "buscas", "mandas", "llevas", "traes", "pides"],
  ...["quedas", "recibes", "confirmas", "eliges", "vives", "sientes", "cambias", "conoces", "requieres", "envías"],
  ...["encuentras", "escribes", "avisas", "decides", "terminas", "agradeces", "crees", "piensas", "recuerdas"],
  // Subjunctive, which is also "no olvides"
  ...["tengas", "puedas", "quieras", "necesites", "debas", "vengas", "vayas", "estés", "seas", "sepas", "hagas"],
  ...["digas", "prefieras", "desees", "gustes", "llegues", "mandes", "lleves", "traigas", "pidas", "recibas"],
  ...["confirmes", "elijas", "sientas", "cambies", "pongas", "salgas", "olvides", "dudes", "preocupes", "requieras"],
  ...["envíes", "encuentres", "escribas", "avises", "decidas", "termines", "llames", "pagues", "esperes"],
  // Past
  ...["tuviste", "pudiste", "quisiste", "viniste", "fuiste", "estuviste", "hiciste", "dijiste", "pediste"],
  ...["recibiste", "enviaste", "mandaste", "escribiste", "llamaste", "llegaste", "pagaste", "confirmaste"],
  ...["agendaste", "elegiste", "solicitaste", "perdiste", "olvidaste", "preguntaste", "mencionaste", "compraste"],
  ...["tenías", "querías", "estabas", "podías", "necesitabas", "ibas", "hayas"],
  // Future and conditional
  ...["tendrás", "podrás", "deberás", "recibirás", "estarás", "serás", "harás", "verás", "encontrarás", "necesitarás"],
  ...["tendrías", "podrías", "deberías", "querrías", "gustarías", "quisieras", "pudieras", "tuvieras", "necesitarías"],
  // Orders that cannot be anything else
  ...["hazlo", "hazla", "ponte", "dime", "dinos", "avísame", "avísanos", "llámame", "llámanos", "escríbeme"],
  ...["escríbenos", "mándame", "mándanos", "envíame", "envíanos", "confírmame", "confírmanos", "cuéntame", "cuéntanos"],
  ...["permíteme", "permítenos", "déjame", "déjanos", "espérame", "espéranos", "contáctame", "contáctanos"],
  ...["respóndeme", "respóndenos", "pásame", "ayúdame", "ayúdanos", "márcame", "márcanos", "indícame", "indícanos"],
  ...["visítanos", "síguenos", "háblame", "háblanos", "acompáñanos", "acércate", "regístrate", "comunícate"],
  ...["preséntate", "asegúrate", "conéctate", "inscríbete", "siéntete", "tómate", "fíjate", "cuídate", "quédate"],
  ...["prepárate", "suscríbete", "revísalo", "revísala", "confírmalo", "confírmala", "tráelo", "tráela"],
];

/** Usted, wherever it appears. "Su", "le" and "puede" are not here: they can be about someone else. */
export const formalWords = [
  ...["usted", "ud.", "ud", "vd.", "vd"],
  ...["avíseme", "avísenos", "llámeme", "llámenos", "escríbame", "escríbanos", "dígame", "díganos", "mándeme"],
  ...["mándenos", "envíeme", "envíenos", "confírmeme", "confírmenos", "cuénteme", "cuéntenos", "permítame"],
  ...["permítanos", "déjeme", "déjenos", "espéreme", "espérenos", "contácteme", "contáctenos", "respóndame"],
  ...["respóndanos", "páseme", "ayúdeme", "ayúdenos", "márqueme", "márquenos", "indíqueme", "indíquenos"],
  ...["visítenos", "síganos", "hábleme", "háblenos", "acompáñenos", "acérquese", "regístrese", "comuníquese"],
  ...["preséntese", "asegúrese", "conéctese", "inscríbase", "siéntase", "tómese", "fíjese", "cuídese", "quédese"],
  ...["prepárese", "suscríbase", "revíselo", "revísela", "confírmelo", "confírmela", "tráigalo", "tráigala"],
  ...["hágalo", "hágala", "póngase"],
];

/** Orders of usted, unless a "que" comes before: "dile que no se preocupe" is about someone else. */
export const formalOrders = ["no dude", "no olvide", "no se olvide", "no se preocupe"];

/** Orders only at the start of a sentence. In the middle they are "la doctora recuerda" or "para que pase". */
export const informalOpenings = ["recuerda", "disculpa", "perdona", "oye", "mira", "ten en cuenta"];
export const formalOpenings = [
  ...["recuerde", "disculpe", "perdone", "traiga", "venga", "pase", "haga", "espere", "confirme", "llame", "escriba"],
  ...["envíe", "indique", "tome", "acuda", "llegue", "permita", "seleccione", "elija", "ingrese", "responda", "revise"],
  ...["verifique", "consulte", "proporcione", "marque", "abra", "guarde"],
];

/**
 * At the start of a sentence these are nearly always an order of tú, but they can also be a statement:
 * "La doctora recibe sus estudios. Revisa su expediente y le llama". That is why they are only a
 * warning. Each one has its form of usted. Nouns such as "consulta", "marca" and "firma" are left out,
 * and so is "abre", as in "Abre a las 9".
 */
export const doubtfulOpenings: Readonly<Record<string, string>> = {
  ...{ revisa: "revise", confirma: "confirme", llega: "llegue", trae: "traiga", envía: "envíe", manda: "mande" },
  ...{ avisa: "avise", llama: "llame", escribe: "escriba", responde: "responda", indica: "indique" },
  ...{ espera: "espere", acude: "acuda", presenta: "presente", pasa: "pase", toma: "tome", paga: "pague" },
  ...{ ingresa: "ingrese", selecciona: "seleccione", elige: "elija", verifica: "verifique" },
  ...{ proporciona: "proporcione" },
};

/** Orders only after "por favor", where "confirma" cannot be a statement. */
export const informalRequests = [
  ...["confirma", "avisa", "llama", "escribe", "envía", "manda", "indica", "espera", "responde", "revisa", "trae"],
  ...["llega", "ingresa", "selecciona", "elige", "verifica", "consulta", "proporciona", "marca", "recuerda"],
];
export const formalRequests = [...formalOpenings, "avise", "mande"];

/**
 * Words that can come before a "su" at the start of a reply without naming a third person, as in
 * "Hola, señora Ortega. Ya quedó lista su cita". After these, "su" can only be de usted.
 */
export const beforeFormalSu = new Set([
  ...["hola", "buenos", "buenas", "buen", "días", "día", "tardes", "noches", "estimado", "estimada", "qué", "tal"],
  ...["señor", "señora", "señorita", "sr", "sra", "srta", "don", "doña", "gracias", "muchas", "por", "favor"],
  ...["claro", "sí", "listo", "perfecto", "excelente", "con", "gusto", "mucho", "de", "acuerdo", "entendido"],
  ...["ya", "quedó", "lista", "agendada", "agendado", "confirmada", "confirmado", "confirmo", "confirmamos", "le"],
  ...["recibimos", "recibí", "registramos", "tenemos", "tengo", "esperar", "escribir", "que"],
]);

/**
 * How people ask for something. They are only looked for in what the person writes, to follow their
 * register, so the forms that many type without an accent are here too. "Avisame" is one of them.
 */
export const informalAsks = [
  ...["oye", "disculpa", "perdona"],
  ...["me ayudas", "me agendas", "me das", "me pasas", "me apartas", "me mandas", "me explicas", "me recomiendas"],
  ...["me confirmas", "me avisas", "me cobras", "me cambias", "me cancelas", "me marcas", "me llamas", "me regalas"],
  ...["dame", "agéndame", "apártame", "cámbiame", "cancélame", "recuérdame", "explícame", "ayudame", "agendame"],
  ...["apartame", "cambiame", "cancelame", "recuerdame", "explicame", "avisame", "confirmame", "mandame", "pasame"],
];
export const formalAsks = [
  ...["oiga", "disculpe", "perdone"],
  ...["me puede", "me podría", "me podria", "me ayuda", "me agenda", "me da", "me pasa", "me aparta", "me manda"],
  ...["me explica", "me recomienda", "me confirma", "me avisa", "me cobra", "me cambia", "me cancela", "me regala"],
  ...["deme", "démelo", "agéndeme", "apárteme", "cámbieme", "cancéleme", "recuérdeme", "explíqueme", "ayudeme"],
  ...["agendeme", "aparteme", "cambieme", "canceleme", "digame", "aviseme", "confirmeme", "mandeme"],
];
