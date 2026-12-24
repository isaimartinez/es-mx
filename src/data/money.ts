export const dollarWords = ["dólares", "dólar", "dlls", "dls"];

/** Amounts in words that can come before "dólares". */
export const amountWords = [
  ...["un", "dos", "tres", "cuatro", "cinco", "diez", "quince", "veinte", "treinta", "cuarenta", "cincuenta"],
  ...["sesenta", "setenta", "ochenta", "noventa", "cien", "ciento", "doscientos", "trescientos", "cuatrocientos"],
  ...["quinientos", "seiscientos", "setecientos", "ochocientos", "novecientos", "mil", "millones de"],
];

// From here on, for `understand`: without accents, because the text is compared that way.

/** Numbers up to 999, one word each. "Mil" and "millón" multiply, so they are apart. */
export const amountNumbers: Readonly<Record<string, number>> = {
  ...{ un: 1, uno: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9 },
  ...{ diez: 10, once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17 },
  ...{ dieciocho: 18, diecinueve: 19, veinte: 20, veintiun: 21, veintiuno: 21, veintidos: 22, veintitres: 23 },
  ...{ veinticuatro: 24, veinticinco: 25, veintiseis: 26, veintisiete: 27, veintiocho: 28, veintinueve: 29 },
  ...{ treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90 },
  ...{ cien: 100, ciento: 100, doscientos: 200, trescientos: 300, cuatrocientos: 400, quinientos: 500 },
  ...{ seiscientos: 600, setecientos: 700, ochocientos: 800, novecientos: 900 },
};

export const multipliers: Readonly<Record<string, number>> = { k: 1000, mil: 1000, millon: 1e6, millones: 1e6 };

/** After an amount, they say that it is in pesos. */
export const pesoWords = ["pesos", "peso", "pesitos", "varos", "varo", "mxn", "m.n.", "mn"];
export const usdWords = ["dolares", "dolar", "dolarucos", "dlls", "dls", "usd"];
/** Money that is not from Mexico or the United States, so it is not read at all. */
export const otherCurrencies = [
  ...["euros", "euro", "eur", "libras", "quetzales", "soles", "yenes", "bitcoin", "bitcoins"],
  ...["pesos argentinos", "pesos colombianos", "pesos chilenos", "pesos uruguayos", "pesos dominicanos"],
];

/** After "2 mil" they say that it is not money. */
export const notMoneyAfter = [
  ...["personas", "gentes", "pacientes", "alumnos", "empleados", "habitantes", "seguidores", "likes", "vistas"],
  ...["anos", "dias", "horas", "minutos", "segundos", "veces", "pasos", "calorias", "kcal", "palabras", "piezas"],
  ...["km", "kilometros", "metros", "m2", "kg", "kilos", "gramos", "mg", "ml", "litros", "ui", "unidades"],
  ...["puntos", "cajas", "hojas", "copias", "gracias", "disculpas", "perdones", "plaquetas", "leucocitos"],
];

/** Before "4k" or "10k" they say that it is a screen or a race. */
export const notMoneyBefore = [
  ...["pantalla", "tele", "television", "tv", "video", "monitor", "carrera de", "carrera", "corri", "corro"],
  ...["correr", "corriendo", "maraton", "caminata de"],
];
