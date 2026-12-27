// How people in Mexico talk about time. Without accents and in lower case, because the text is
// compared that way. docs/understand.md explains each reading.

/** After "el jueves": the next one. */
export const nextAfter = ["que viene", "que entra", "proximo", "proxima", "siguiente"];
/** Before "jueves": the next one. */
export const nextBefore = ["proximo", "proxima", "siguiente"];

export const ahorita = ["ahorita mismo", "ahoritita", "ahorita", "horita", "orita", "ahora mismo"];
export const laterToday = ["mas al rato", "al ratito", "al rato", "mas tardecito", "mas tarde", "al raton"];
export const early = ["tempranito", "temprano", "a primera hora"];

/** Days from today. */
export const nearDays: Readonly<Record<string, number>> = {
  ...{ "pasado manana": 2, hoy: 0, ayer: -1, "antes de ayer": -2, antier: -2, anteayer: -2 },
};

export type PartName = "madrugada" | "manana" | "temprano" | "mediodia" | "tarde" | "noche";

export const parts: Readonly<Record<string, PartName>> = {
  ...{ madrugada: "madrugada", manana: "manana", mananita: "manana" },
  ...{ tarde: "tarde", tardecita: "tarde", noche: "noche", nochecita: "noche" },
};

/** The hours of each part of the day, from the first one to the one that is not included. */
export const partHours: Readonly<Record<PartName, readonly [from: number, to: number]>> = {
  madrugada: [0, 6],
  manana: [6, 12],
  temprano: [7, 10],
  mediodia: [12, 14],
  tarde: [12, 19],
  noche: [19, 24],
};

/** How many of the last days of the month each one covers. */
export const monthEnds: Readonly<Record<string, number>> = { fin: 3, fines: 7, finales: 7 };

/** Numbers up to 31 in words, for "en quince días". */
export const smallNumbers: Readonly<Record<string, number>> = {
  ...{ un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10 },
  ...{ once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, veinte: 20, treinta: 30 },
};

/** Before a weekday they make it one of many: "cada jueves", "el primer lunes de marzo". */
export const notOneDay = [
  ...["los", "cada", "un", "algun", "ningun", "cualquier", "primer", "segundo", "tercer", "cuarto", "ultimo"],
];

/** After a weekday they make it a religious day, which is not the next one. */
export const holyDays = ["santo", "de ramos", "de gloria", "de pascua", "de resurreccion", "de ceniza"];

/** Before a date they make it the name of a place: "calle 5 de mayo". */
export const beforePlace = [
  ...["calle", "avenida", "av", "av.", "colonia", "col", "col.", "calzada", "esquina con", "metro", "plaza"],
  ...["escuela", "hospital", "mercado", "parque", "barrio", "fraccionamiento", "privada"],
];

/** Before "el puente" they make it the one that people cross. */
export const beforeBridge = [
  ...["cruzando", "cruza", "cruzar", "cruce", "pasando", "pasar", "bajo", "debajo de", "abajo de", "sobre"],
  ...[
    "arriba de",
    "junto a",
    "cerca de",
    "frente a",
    "debajo del",
    "abajo del",
    "arriba del",
    "junto al",
    "cerca del",
    "frente al",
    "subir",
    "subiendo",
  ],
];
export const afterBridge = ["peatonal", "vehicular", "internacional", "colgante", "elevado", "de metal", "de piedra"];

/** After a number they say that it counts something, and is not an hour or a day. */
export const countedThings = [
  ...["anos", "ano", "dias", "dia", "semanas", "meses", "minutos", "min", "personas", "gentes", "pacientes"],
  ...["citas", "opciones", "ninos", "ninas", "hijos", "veces", "mil", "pesos", "varos", "por ciento", "kilos", "kg"],
  ...["km", "kilometros", "metros", "mg", "ml", "cm", "pastillas", "tabletas", "piezas", "cuadras", "k", "de cada"],
  ...["estudios", "consultas", "adultos", "familiares", "capsulas", "gotas", "dosis", "grados"],
];

/** Before an hour they say that it is not exact: "a eso de las 5", "tipo 5". The hour is read the same. */
export const roughly = [
  ...["como", "tipo", "a eso de", "eso de", "por ahi de", "por ahi", "alrededor de", "cerca de"],
  ...["mas o menos", "aproximadamente"],
];

/** Between a day and its hour, or before it: "el jueves puedo tipo 5", "llego tipo 5 el jueves". */
export const beforeHour = [
  ...["puedo", "podria", "llego", "llegaria", "paso", "pasaria", "voy", "seria", "nos vemos", "mejor", "pero", "mismo"],
];

/**
 * Between a day and its hour they do not say another thing: "el jueves tengo cita a las 5". Each one is a
 * single word, and any of them can follow another.
 */
export const betweenDayAndHour = [
  ...["puedo", "podria", "podemos", "podriamos", "puede", "pueden", "ir", "llegar", "pasar", "venir", "asistir"],
  ...["acudir", "ser", "estar", "llego", "llegaria", "llegamos", "paso", "pasaria", "pasamos", "voy", "vamos"],
  ...["iria", "seria", "es", "sea", "estoy", "estaria", "tengo", "tiene", "tienen", "tendra", "tendran", "hay"],
  ...["habra", "cita", "consulta", "lugar", "espacio", "algo", "disponible", "libre", "queda", "acomoda"],
  ...["conviene", "gustaria", "quiero", "quisiera", "prefiero", "vemos", "quedamos", "mejor", "bien", "si", "solo"],
  ...["nada", "mas", "ya", "yo", "me", "nos", "que", "la", "mi", "una"],
];

/** After "14 hrs" they say that it is how long, and not when: "14 hrs de ayuno". */
export const afterDuration = ["sin", "con", "antes", "despues", "seguidas", "diarias", "al dia", "por dia", "del dia"];
