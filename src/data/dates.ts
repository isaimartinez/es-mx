// Without accents, because they are compared with what people type: "miercoles" is "miércoles".

/** In the order of Date.getUTCDay(). */
export const weekdays = ["domingo", "lunes", "martes", "miercoles", "jueves", "viernes", "sabado"];

/** Before "5/6" they make it a date. With accents, because the rules about formats keep them. */
export const beforeShortDate = [
  ...["el", "del", "al", "día", "fecha", "fecha:", "hoy"],
  ...["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"],
];

/** After "1/2" they make it a fraction: "lunes 1/2 tableta". */
export const afterFraction = [
  ...["tableta", "tabletas", "pastilla", "pastillas", "cápsula", "comprimido", "ámpula", "dosis", "sobre"],
  ...["taza", "tazas", "cucharada", "cucharadita", "vaso", "litro", "kilo", "hora", "horas"],
  ...["pulgada", "pulgadas"],
];

/** After "jueves 17" they say that 17 is the day, and not how many: "jueves 17 personas". */
export const afterDayNumber = ["a la", "a las", "es", "esta"];

/** In the same sentence as a date, they say that it does not exist: "El 31 de febrero no existe". */
export const deniesDate = [
  ...["no existe", "no existen", "no es una fecha", "no es un dia"],
  ...["solo tiene 28 dias", "solo tiene 29 dias", "solo tiene 30 dias"],
];

/** Right before a date, they say the same: "no hay 31 de febrero". */
export const noSuch = ["no hay", "no hay el", "no hay un"];

/** Each month with its short forms. */
export const months: readonly (readonly string[])[] = [
  ["enero", "ene"],
  ["febrero", "feb"],
  ["marzo", "mar"],
  ["abril", "abr"],
  ["mayo", "may"],
  ["junio", "jun"],
  ["julio", "jul"],
  ["agosto", "ago"],
  ["septiembre", "setiembre", "sept", "sep"],
  ["octubre", "oct"],
  ["noviembre", "nov"],
  ["diciembre", "dic"],
];

/** The hours that people write in words. The position is the hour. */
export const hourWords = [
  "",
  ...["una", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce"],
];

/** Numbers of one word, which can be in the message as words and in the reply as digits. */
export const numberWords: Readonly<Record<string, number>> = {
  ...{ uno: 1, un: 1, una: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10 },
  ...{ once: 11, doce: 12, trece: 13, catorce: 14, quince: 15, dieciseis: 16, diecisiete: 17, dieciocho: 18 },
  ...{ diecinueve: 19, veinte: 20, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, cien: 100 },
  ...{ doscientos: 200, trescientos: 300, cuatrocientos: 400, quinientos: 500, seiscientos: 600, mil: 1000 },
};
