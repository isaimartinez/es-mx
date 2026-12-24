// How each expression of time is read. All the messages are made up.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { NOW, read, timesOf } from "./understand-helpers.ts";

type Table = readonly (readonly [text: string, ...times: string[]])[];

const reads = (table: Table, now = NOW) => {
  for (const [text, ...times] of table) {
    test(`${text} -> ${times.length === 0 ? "nothing" : times.join(" | ")}`, () => {
      assert.deepEqual(timesOf(text, now), times);
    });
  }
};

describe("now and today", () => {
  reads([
    ["¿Tiene algo ahorita?", "ahorita: 2027-03-09 10:00 to 24:00, low"],
    ["Ahorita mismo voy", "Ahorita mismo: 2027-03-09 10:00 to 24:00, low"],
    ["ahorita en la tarde", "ahorita en la tarde: 2027-03-09 12:00 to 19:00, high"],
    ["Al rato paso", "Al rato: 2027-03-09 10:00 to 24:00, medium"],
    ["al rato a las 5", "al rato a las 5: 2027-03-09 17:00, high"],
    ["hoy mismo", "hoy mismo: 2027-03-09, high"],
    ["hoy en la noche", "hoy en la noche: 2027-03-09 19:00 to 24:00, high"],
    ["ayer", "ayer: 2027-03-08, high"],
    ["antier", "antier: 2027-03-07, high"],
    ["antes de ayer", "antes de ayer: 2027-03-07, high"],
    // Nothing
    ["Ahorita no, gracias"],
    ["Hoy en día todo es caro"],
    ["Ahora bien, ¿cuánto cuesta?"],
    ["pasó un buen rato"],
  ]);
});

describe("tomorrow and parts of the day", () => {
  reads([
    ["mañana", "mañana: 2027-03-10, high"],
    ["manana temprano", "manana temprano: 2027-03-10 07:00 to 10:00, high"],
    ["mañana en la mañana", "mañana en la mañana: 2027-03-10 06:00 to 12:00, high"],
    ["mañana temprano en la mañana", "mañana temprano en la mañana: 2027-03-10 07:00 to 10:00, high"],
    ["pasado mañana en la tarde", "pasado mañana en la tarde: 2027-03-11 12:00 to 19:00, high"],
    ["mañana a mediodía", "mañana a mediodía: 2027-03-10 12:00 to 14:00, high"],
    ["mañana en la madrugada", "mañana en la madrugada: 2027-03-10 00:00 to 06:00, high"],
    ["¿Tiene algo en la tarde?", "en la tarde: 2027-03-09 12:00 to 19:00, medium"],
    ["en la noche", "en la noche: 2027-03-09 19:00 to 24:00, medium"],
    ["esta tarde", "esta tarde: 2027-03-09 12:00 to 19:00, high"],
    ["en la tarde del jueves", "en la tarde del jueves: 2027-03-11 12:00 to 19:00, high"],
    // Nothing
    ["Buenas tardes"],
    ["Buenos días"],
    ["Llegué temprano"],
    ["Ya está tarde"],
    ["Ya esta tarde"],
    ["Está tarde para llamar"],
    ["Me tomó toda una mañana"],
    ["la tarde estuvo bonita"],
  ]);
  reads([["en la tarde", "en la tarde: 2027-03-10 12:00 to 19:00, medium"]], "2027-03-09T20:00-06:00");
});

describe("weekdays", () => {
  reads([
    ["¿tiene algo pa'l jueves en la tarde?", "jueves en la tarde: 2027-03-11 12:00 to 19:00, high"],
    ["¿tiene algo pa’l jueves?", "jueves: 2027-03-11, high"],
    ["EL MIERCOLES", "EL MIERCOLES: 2027-03-10, high"],
    ["este jueves", "este jueves: 2027-03-11, high"],
    ["el lunes que viene", "el lunes que viene: 2027-03-15, high"],
    ["el lunes que entra", "el lunes que entra: 2027-03-15, high"],
    ["el próximo jueves", "el próximo jueves: 2027-03-11, medium"],
    ["el jueves que viene", "el jueves que viene: 2027-03-11, medium"],
    ["el próximo martes", "el próximo martes: 2027-03-16, high"],
    ["el otro jueves", "el otro jueves: 2027-03-18, low"],
    ["el jueves pasado", "el jueves pasado: 2027-03-04, high"],
    ["el martes pasado", "el martes pasado: 2027-03-02, high"],
    // It is Tuesday
    ["el martes", "el martes: 2027-03-16, medium"],
    ["este martes", "este martes: 2027-03-09, medium"],
    ["el jueves en ocho", "el jueves en ocho: 2027-03-18, medium"],
    ["el jueves de la próxima semana", "el jueves de la próxima semana: 2027-03-18, high"],
    ["el jueves de esta semana", "el jueves de esta semana: 2027-03-11, high"],
    ["el jueves de la otra semana", "el jueves de la otra semana: 2027-03-18, medium"],
    ["mañana miércoles", "mañana miércoles: 2027-03-10, high"],
    ["mañana jueves", "mañana jueves: 2027-03-10, low"],
    ["el jueves, el viernes", "el jueves: 2027-03-11, high", "el viernes: 2027-03-12, high"],
    ["el jueves o el viernes", "el jueves: 2027-03-11, high", "el viernes: 2027-03-12, high"],
    [
      "jueves o viernes de la próxima semana",
      "jueves: 2027-03-18, high",
      "viernes de la próxima semana: 2027-03-19, high",
    ],
    ["del lunes al miércoles", "del lunes al miércoles: 2027-03-15 to 2027-03-17, high"],
    // Nothing
    ["Atienden de lunes a viernes"],
    ["los jueves"],
    ["cada lunes"],
    ["el primer lunes de marzo"],
    ["el Viernes Santo"],
    ["el jueves antepasado"],
  ]);
});

describe("weeks and counted days", () => {
  reads([
    ["la semana que viene", "la semana que viene: 2027-03-15 to 2027-03-21, high"],
    ["la próxima semana en la tarde", "la próxima semana en la tarde: 2027-03-15 to 2027-03-21, medium"],
    ["la otra semana", "la otra semana: 2027-03-15 to 2027-03-21, medium"],
    ["esta semana", "esta semana: 2027-03-09 to 2027-03-14, high"],
    ["el fin de semana", "el fin de semana: 2027-03-13 to 2027-03-14, high"],
    ["el próximo fin de semana", "el próximo fin de semana: 2027-03-13 to 2027-03-14, medium"],
    ["el fin de semana pasado", "el fin de semana pasado: 2027-03-06 to 2027-03-07, high"],
    ["en quince días", "en quince días: 2027-03-23, medium"],
    ["en 15 dias", "en 15 dias: 2027-03-23, medium"],
    ["en ocho días", "en ocho días: 2027-03-16, medium"],
    ["de hoy en ocho", "de hoy en ocho: 2027-03-16, high"],
    ["mañana en quince", "mañana en quince: 2027-03-24, high"],
    ["en 3 días", "en 3 días: 2027-03-12, high"],
    ["dentro de dos semanas", "dentro de dos semanas: 2027-03-23, high"],
    // Nothing
    ["la semana estuvo pesada"],
    ["cada quince días"],
    ["hace quince días"],
    ["en 10 minutos"],
  ]);
  reads(
    [
      ["el fin de semana", "el fin de semana: 2027-03-13 to 2027-03-14, medium"],
      ["el próximo fin de semana", "el próximo fin de semana: 2027-03-20 to 2027-03-21, high"],
    ],
    "2027-03-13T10:00-06:00",
  );
});

describe("the parts of the month", () => {
  reads([
    ["la quincena", "la quincena: 2027-03-15, medium"],
    ["la próxima quincena", "la próxima quincena: 2027-03-15, medium"],
    ["esta quincena", "esta quincena: 2027-03-09 to 2027-03-15, medium"],
    ["la quincena de abril", "la quincena de abril: 2027-04-15, medium"],
    ["la primera quincena de abril", "la primera quincena de abril: 2027-04-01 to 2027-04-15, high"],
    ["la segunda quincena de marzo", "la segunda quincena de marzo: 2027-03-16 to 2027-03-31, high"],
    ["a fin de mes", "a fin de mes: 2027-03-29 to 2027-03-31, medium"],
    ["a finales de abril", "a finales de abril: 2027-04-24 to 2027-04-30, medium"],
    ["a fin del próximo mes", "a fin del próximo mes: 2027-04-28 to 2027-04-30, medium"],
    // Nothing
    ["cada quincena"],
    ["la quincena pasada"],
    ["al fin me contestó"],
  ]);
  reads([["la quincena", "la quincena: 2027-03-31, medium"]], "2027-03-16T10:00-06:00");
  reads(
    [
      ["la quincena", "la quincena: 2027-03-15, medium"],
      ["la próxima quincena", "la próxima quincena: 2027-03-31, medium"],
    ],
    "2027-03-15T10:00-06:00",
  );
});

describe("el puente", () => {
  reads([
    ["¿Abren el puente?", "el puente: 2027-03-13 to 2027-03-15, medium"],
    ["después del puente", "después del puente: from 2027-03-16, medium"],
    ["el puente de noviembre", "el puente de noviembre: 2027-11-13 to 2027-11-15, medium"],
    ["el puente del 20 de noviembre", "el puente del 20 de noviembre: 2027-11-13 to 2027-11-15, medium"],
    // May 1 is a Saturday, and September 16 is a Thursday.
    ["el puente de mayo", "el puente de mayo: no date, low"],
    ["el puente del 16 de septiembre", "el puente del 16 de septiembre: no date, low"],
    ["el día de las elecciones", "el día de las elecciones: no date, low"],
    // Nothing
    ["Estoy cruzando el puente"],
    ["Queda cerca del puente"],
    ["el puente de Insurgentes"],
    ["el puente peatonal"],
  ]);
  // In the middle of one, and with one that starts on a Friday.
  reads([["el puente", "el puente: 2027-03-13 to 2027-03-15, medium"]], "2027-03-15T10:00-06:00");
  reads([["el puente", "el puente: 2026-12-25 to 2026-12-27, medium"]], "2026-12-23T10:00-06:00");
});

describe("explicit dates", () => {
  reads([
    ["11/03/2027", "11/03/2027: 2027-03-11, high"],
    ["5/4/27", "5/4/27: 2027-04-05, high"],
    ["5-4-2027", "5-4-2027: 2027-04-05, high"],
    ["el 5/4", "el 5/4: 2027-04-05, high"],
    ["lunes 5/4", "lunes 5/4: 2027-04-05, high"],
    ["2027-03-11", "2027-03-11: 2027-03-11, high"],
    ["11 de marzo", "11 de marzo: 2027-03-11, high"],
    ["el 1° de mayo", "el 1° de mayo: 2027-05-01, high"],
    ["el primero de mayo", "el primero de mayo: 2027-05-01, high"],
    ["jueves 11 de marzo de 2027", "jueves 11 de marzo de 2027: 2027-03-11, high"],
    ["el 5 de mayo de 2020", "el 5 de mayo de 2020: 2020-05-05, high"],
    ["mañana 10 de marzo", "mañana 10 de marzo: 2027-03-10, high"],
    ["mañana 15 de marzo", "mañana 15 de marzo: 2027-03-10, low"],
    ["del 15 al 20 de marzo", "del 15 al 20 de marzo: 2027-03-15 to 2027-03-20, high"],
    ["del 30 de marzo al 2 de abril", "del 30 de marzo al 2 de abril: 2027-03-30 to 2027-04-02, high"],
    // Without a year: the next one, and a question if it just passed.
    ["el 5 de enero", "el 5 de enero: 2028-01-05, medium"],
    ["el 5 de marzo", "el 5 de marzo: 2028-03-05, medium"],
    ["el viernes 5 de marzo", "el viernes 5 de marzo: 2027-03-05, high"],
    // The weekday does not match.
    ["viernes 11 de marzo", "viernes 11 de marzo: 2027-03-11, low"],
    ["jueves 11", "jueves 11: 2027-03-11, high"],
    ["jueves 12", "jueves 12: 2027-03-12, low"],
    // A day alone
    ["pa'l 15", "pa'l 15: 2027-03-15, high"],
    ["el día 5", "el día 5: 2027-04-05, high"],
    ["el 15", "el 15: 2027-03-15, low"],
    ["el 15 a las 5 pm", "el 15 a las 5 pm: 2027-03-15 17:00, high"],
    ["el 5 del próximo mes", "el 5 del próximo mes: 2027-04-05, high"],
    // Nothing
    ["Vivo en la calle 5 de mayo"],
    ["Av. 20 de Noviembre 123"],
    ["Tomo 1/2 tableta"],
    ["el 1/2 tableta"],
    ["el 15 de cada mes"],
    ["el 15%"],
    ["el 50"],
    ["Somos 3 personas"],
    ["Tengo 30 años"],
  ]);
});

describe("dates that do not exist are not turned into another one", () => {
  reads([
    ["31 de febrero", "31 de febrero: no date, low"],
    ["30/02/2027", "30/02/2027: no date, low"],
    ["29/02/2027", "29/02/2027: no date, low"],
    ["31 de abril", "31 de abril: no date, low"],
    ["2027-02-30", "2027-02-30: no date, low"],
    // Month first is not read as March 25.
    ["03/25/2027", "03/25/2027: no date, low"],
    ["el 31 de febrero a las 5", "el 31 de febrero a las 5: no date, low"],
    ["del 20 al 15 de marzo", "del 20 al 15 de marzo: no date, low"],
  ]);
  reads([["el 31", "el 31: no date, low"]], "2027-02-10T10:00-06:00");

  test("the question says what was written, and nothing guesses a day", () => {
    assert.equal(
      read("¿Puede el 31 de Febrero?").times[0]?.clarify,
      "«el 31 de Febrero» no es una fecha que exista. ¿Qué día sería?",
    );
    assert.equal(read("el 31", "2027-02-10T10:00-06:00").times[0]?.clarify, "Febrero no tiene día 31. ¿Qué día sería?");
  });
});

describe("hours", () => {
  reads([
    ["el jueves a las 5", "el jueves a las 5: 2027-03-11 17:00, medium"],
    ["el jueves a las 9", "el jueves a las 9: 2027-03-11 09:00, medium"],
    ["el jueves a las 5 de la tarde", "el jueves a las 5 de la tarde: 2027-03-11 17:00, high"],
    ["jueves 5pm", "jueves 5pm: 2027-03-11 17:00, high"],
    ["jueves 11 a.m.", "jueves 11 a.m.: 2027-03-11 11:00, high"],
    ["el jueves a las 17:30 hrs", "el jueves a las 17:30 hrs: 2027-03-11 17:30, high"],
    ["mañana a la una y media de la tarde", "mañana a la una y media de la tarde: 2027-03-10 13:30, high"],
    ["mañana cuarto para las 5 de la tarde", "mañana cuarto para las 5 de la tarde: 2027-03-10 16:45, high"],
    ["mañana a las 12", "mañana a las 12: 2027-03-10 12:00, high"],
    ["mañana a las 8 de la noche", "mañana a las 8 de la noche: 2027-03-10 20:00, high"],
    ["mañana a las 3 de la madrugada", "mañana a las 3 de la madrugada: 2027-03-10 03:00, high"],
    ["el jueves a las 12 de la noche", "el jueves a las 12 de la noche: 2027-03-12 00:00, medium"],
    // At 10:00, "hoy a las 8" can only be at night.
    ["hoy a las 8", "hoy a las 8: 2027-03-09 20:00, high"],
    ["a las 5", "a las 5: 2027-03-09 17:00, medium"],
    ["a las 9", "a las 9: 2027-03-10 09:00, medium"],
    ["mañana de 4 a 6", "mañana de 4 a 6: 2027-03-10 16:00 to 18:00, medium"],
    ["mañana de 10 a 2 de la tarde", "mañana de 10 a 2 de la tarde: 2027-03-10 10:00 to 14:00, high"],
    ["mañana 9-11 am", "mañana 9-11 am: 2027-03-10 09:00 to 11:00, high"],
    ["hoy de 8 a 10", "hoy de 8 a 10: 2027-03-09 20:00 to 22:00, high"],
    ["mañana después de las 5 pm", "mañana después de las 5 pm: 2027-03-10 17:00 to 24:00, high"],
    ["mañana antes de las 10 am", "mañana antes de las 10 am: 2027-03-10 00:00 to 10:00, high"],
    ["el 11 a las 11 am", "el 11 a las 11 am: 2027-03-11 11:00, high"],
    // Nothing
    ["Niños de 4 a 6"],
    ["Le di a las 3 personas"],
    ["Me gustaron las 5 opciones"],
    ["a las 25"],
    ["Vuelta a la 3"],
    ["Quedaron 3 a 1"],
  ]);
});

describe("before, after, since and until", () => {
  reads([
    ["antes del jueves", "antes del jueves: 2027-03-09 10:00 to 2027-03-10 24:00, high"],
    ["después del jueves", "después del jueves: from 2027-03-12, high"],
    ["a partir del jueves", "a partir del jueves: from 2027-03-11, high"],
    ["a más tardar el jueves", "a más tardar el jueves: 2027-03-09 10:00 to 2027-03-11 24:00, high"],
    ["hasta el jueves", "hasta el jueves: 2027-03-09 10:00 to 2027-03-11 24:00, medium"],
    ["Me duele desde el lunes", "desde el lunes: from 2027-03-08, low"],
    ["desde el próximo lunes", "desde el próximo lunes: from 2027-03-15, high"],
    ["desde el 5 de marzo", "desde el 5 de marzo: from 2027-03-05, low"],
    ["desde ayer", "desde ayer: from 2027-03-08, high"],
  ]);
});

describe("the end of a month, of a year, and leap days", () => {
  reads(
    [
      ["mañana", "mañana: 2027-01-01, high"],
      ["a fin de mes", "a fin de mes: 2026-12-31, medium"],
      ["la quincena", "la quincena: 2026-12-31, medium"],
      ["la próxima quincena", "la próxima quincena: 2027-01-15, medium"],
      ["en quince días", "en quince días: 2027-01-14, medium"],
      ["el 5 de enero", "el 5 de enero: 2027-01-05, high"],
      ["el día 5", "el día 5: 2027-01-05, high"],
      ["el puente", "el puente: 2027-01-01 to 2027-01-03, medium"],
      ["el lunes que viene", "el lunes que viene: 2027-01-04, high"],
      ["del 28 de diciembre al 2 de enero", "del 28 de diciembre al 2 de enero: 2026-12-28 to 2027-01-02, high"],
    ],
    "2026-12-31T10:00-06:00",
  );
  reads(
    [
      ["mañana", "mañana: 2028-02-29, high"],
      ["pasado mañana", "pasado mañana: 2028-03-01, high"],
      ["el 29 de febrero", "el 29 de febrero: 2028-02-29, high"],
      ["a fin de mes", "a fin de mes: 2028-02-28 to 2028-02-29, medium"],
    ],
    "2028-02-28T10:00-06:00",
  );
  reads([["mañana", "mañana: 2027-03-01, high"]], "2027-02-28T10:00-06:00");
  // The next one is in 2028, but at the start of 2027 the next February has no day 29.
  reads([["29 de febrero", "29 de febrero: 2028-02-29, high"]]);
  reads([["29 de febrero", "29 de febrero: no date, low"]], "2027-01-10T10:00-06:00");
});

describe("near midnight, when it is already another day in UTC", () => {
  // March 9 at 23:30 in Mexico City is March 10 at 05:30 in UTC.
  const night = "2027-03-10T05:30:00Z";
  reads(
    [
      ["hoy", "hoy: 2027-03-09, high"],
      ["mañana", "mañana: 2027-03-10, high"],
      ["el miércoles", "el miércoles: 2027-03-10, high"],
      ["al rato", "al rato: 2027-03-09 23:30 to 24:00, medium"],
    ],
    night,
  );

  test("the day depends on the time zone of the layer", () => {
    assert.deepEqual(timesOf("hoy", "2027-03-10T06:30:00Z"), ["hoy: 2027-03-10, high"]);
    assert.deepEqual(timesOf("hoy", "2027-03-10T06:30:00Z", "America/Tijuana"), ["hoy: 2027-03-09, high"]);
    assert.deepEqual(timesOf("al rato", "2027-07-10T06:30:00Z", "America/Tijuana"), [
      "al rato: 2027-07-09 23:30 to 24:00, medium",
    ]);
  });
});
