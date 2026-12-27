// What each rule points at, and the false positives that it must not have. All the data is fictional.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { type CheckOptions, check, type RuleId } from "../src/check/engine.ts";
import { findingsOf, foundBy } from "./helpers.ts";

type Table = readonly (readonly [text: string, ...found: string[]])[];

const points = (rule: RuleId, table: Table, options?: CheckOptions) => {
  for (const [text, ...found] of table) {
    test(`${text} -> ${found.length === 0 ? "nothing" : found.join(", ")}`, () => {
      assert.deepEqual(foundBy(rule, text, options), found);
    });
  }
};

describe("register-tu-in-usted", () => {
  points("register-tu-in-usted", [
    ["Su cita quedó lista, te esperamos el jueves.", "te"],
    ["¿Puedes confirmar su asistencia?", "Puedes"],
    ["Señora Ortega, puede rastrearlo con tu número de guía.", "tu"],
    ["Recuerda traer su identificación.", "Recuerda"],
    ["👋 Recuerda que su cita es el jueves.", "Recuerda"],
    ["Por favor, confirma su asistencia.", "confirma"],
    ["Avísame si necesita otra hora.", "Avísame"],
    ["No olvides su receta.", "olvides"],
    ["Haz su pago en caja.", "Haz"],
    // False positives
    ["¿Gusta un té mientras espera?"],
    ["El área de TI ya revisó su cuenta."],
    ["¿Confirma su asistencia?"],
    ["¿Recuerda su número de folio?"],
    ["Recuerda su número de folio?"],
    ["La doctora recuerda que usted ya vino."],
    ["Sus citas, dudas y consultas las ve la doctora."],
    ["¿Prefiere que le hable de tú?"],
    ["Estas son sus opciones."],
    ["El estudio revisa el haz de His."],
    ["Ustedes pueden pasar juntos."],
  ]);
});

describe("register-tu-in-usted, with orders that can also be statements", () => {
  points("register-tu-in-usted", [
    ["Revisa su correo.", "Revisa"],
    ["Listo. Llega 10 minutos antes de su cita.", "Llega"],
    ["Indicaciones:\n- Trae su INE\n- Confirma su asistencia", "Trae", "Confirma"],
    // False positives
    ["Revise su correo."],
    ["¿Confirma su asistencia?"],
    ["Confirma su asistencia?"],
    ["La doctora revisa su expediente."],
    ["Toma de muestras: de 7 a 9."],
    ["Consulta general: $600."],
    ["Abre a las 9."],
  ]);

  test("is only a warning, and says the form of usted", () => {
    const [finding] = findingsOf("register-tu-in-usted", "Revisa su correo.");
    assert.equal(finding?.severity, "warning");
    assert.match(finding?.message ?? "", /«revise»/);
  });

  test("is still an error after por favor", () => {
    const severities = findingsOf("register-tu-in-usted", "Por favor, revisa su correo.").map((f) => f.severity);
    assert.deepEqual(severities, ["error"]);
  });

  test("says nothing in the other registers", () => {
    for (const register of ["tu", "auto"] as const) {
      assert.deepEqual(check("Revisa su correo.", { register }), [], register);
    }
  });
});

describe("register-usted-in-tu", () => {
  points("register-usted-in-tu", [
    ["Hola, Lucía. Avíseme si necesitas más tiempo.", "Avíseme"],
    ["Te aparto el lugar, ¿me lo confirma usted?", "usted"],
    ["Traiga tu receta.", "Traiga"],
    ["Por favor confirme tu asistencia.", "confirme"],
    ["Si tienes dudas, no dude en escribir.", "no dude"],
    ["Te atiende Ud. mismo.", "Ud."],
    // False positives
    ["Hablé con Ana y su cita es el lunes."],
    ["¿Ustedes vienen el sábado?"],
    ["Dile que no se preocupe y que venga el lunes."],
    ["Te aviso para que pase tu mamá."],
    ["Pase lo que pase, te aviso."],
    ["Haga frío o calor, te espero."],
    ["¿Quieres que te hable de usted?"],
    ["Escríbannos cuando quieran."],
  ]);
});

describe("register-mixed", () => {
  points("register-mixed", [
    ["Su pedido ya salió. Puedes rastrearlo con tu número de guía.", "Puedes", "tu"],
    ["Ya quedó lista tu cotización. Si tiene dudas, escríbame.", "escríbame"],
    ["Hola, señora Ortega. Ya quedó lista su cita. Te esperamos.", "Te"],
    ["Hola, Lucía Ortega. Su cita es el jueves, ¿puedes venir?", "puedes"],
    // "Su" is somebody else's as soon as there is somebody else.
    ["Hablé con Ana y su cita es el lunes. ¿Puedes llevarla?"],
    ["Llegó Ana. Su cita es a las 10, ¿puedes pasarla?"],
    ["Tu cita es el jueves. Avísame si necesitas cambiarla."],
    ["Usted tiene cita el jueves. Escríbame si necesita cambiarla."],
  ]);

  test("says how the reply started", () => {
    const [finding] = findingsOf("register-mixed", "Su pedido ya salió. Puedes rastrearlo.");
    assert.match(finding?.message ?? "", /empieza con «Su» y luego dice «Puedes»/);
  });

  test("stays quiet when the register is fixed, and the other two when it is not", () => {
    const text = "Usted tiene cita. ¿Puedes venir?";
    assert.deepEqual(foundBy("register-mixed", text, { register: "usted" }), []);
    assert.deepEqual(foundBy("register-tu-in-usted", text, { register: "auto" }), []);
    assert.deepEqual(foundBy("register-usted-in-tu", text, { register: "auto" }), []);
  });
});

describe("spain-vosotros", () => {
  points("spain-vosotros", [
    ["Os confirmo la cita.", "Os"],
    ["¿Podéis venir el jueves con vuestro hijo?", "Podéis", "vuestro"],
    ["Avisadnos si venís.", "Avisadnos", "venís"],
    ["Creí que veníais.", "veníais"],
    // False positives
    ["Su cita es el dieciséis de marzo."],
    ["La app funciona en iOS y el sistema es un OS propio."],
    ["Traiga su ID y mucha sed."],
    ["Tiene seis años."],
  ]);
});

describe("spain-vale", () => {
  points("spain-vale", [
    ["Vale, queda agendado.", "Vale"],
    ["Nos vemos el lunes, ¿vale?", "vale"],
    ["Nos vemos el lunes, vale?", "vale"],
    ["¡Vale! Lo esperamos.", "Vale"],
    ["Listo. Vale 👍", "Vale"],
    ["Vale, gracias.", "Vale"],
    ["Vale perfecto.", "Vale"],
    ["Sí, vale.", "vale"],
    // False positives
    ["Traiga su vale de despensa."],
    ["Vale de despensa: no se acepta."],
    ["La consulta vale $600."],
    ["Vale $600 la consulta."],
    ["¿Cuánto vale?"],
    ["No vale la pena, ¿vale la pena esperar?"],
    ["Aceptamos tarjeta, vale, efectivo."],
    ["Este es su vale."],
  ]);
});

describe("spain-coger", () => {
  points("spain-coger", [
    ["Puede coger el autobús en la esquina.", "coger"],
    ["Coja su turno en recepción.", "Coja"],
    ["Está cogiendo citas.", "cogiendo"],
    ["Voy a coger el teléfono.", "coger"],
    // False positives
    ["Recoja su receta en recepción."],
    ["Puede recoger, escoger o acoger."],
    ["La mesa coja ya se arregló."],
    ["Su perrita está coja."],
  ]);

  test("is only a warning with the phone", () => {
    const severity = (text: string) => findingsOf("spain-coger", text).map((finding) => finding.severity);
    assert.deepEqual(severity("Nadie pudo coger el teléfono."), ["warning"]);
    assert.deepEqual(severity("No cogió la llamada."), ["warning"]);
    assert.deepEqual(severity("Coja el autobús y luego coja el teléfono."), ["error", "warning"]);
  });
});

describe("spain-vocabulary", () => {
  points("spain-vocabulary", [
    ["Puede aparcar en la entrada.", "aparcar"],
    ["Abra el enlace en su ordenador.", "ordenador"],
    ["Le llamo a su móvil.", "móvil"],
    ["Lo espero en el parking.", "parking"],
    ["Vaya a por su receta y su DNI.", "Vaya a por", "DNI"],
    // False positives
    ["Puede estacionarse en la entrada."],
    ["Tenemos una unidad móvil de rayos X."],
    ["Use la aplicación móvil."],
    ["Traiga su licencia de conducir."],
    ["Puede dejar su coche en la entrada."],
    ["Vea el video."],
  ]);

  test("says what people say in Mexico", () => {
    assert.match(findingsOf("spain-vocabulary", "Su ordenador.")[0]?.message ?? "", /«computadora»/);
  });
});

describe("rioplatense-voseo", () => {
  points("rioplatense-voseo", [
    ["¿Podés venir el jueves?", "Podés"],
    ["Si tenés dudas, escribinos.", "tenés", "escribinos"],
    ["¿Me mandás las fotos cuando podás?", "mandás", "podás"],
    ["Vos sos el paciente.", "Vos", "sos"],
    // False positives
    ["Después del examen le avisamos."],
    ["Además, estás a tiempo y verás al doctor."],
    ["Ya pedí y recibí su expediente."],
    ["En una emergencia mande un SOS."],
  ]);
});

describe("rioplatense-vocabulary", () => {
  points("rioplatense-vocabulary", [
    ["Che, ya quedó su cita.", "Che"],
    ["Nos vemos después del laburo.", "laburo"],
    // False positives
    ["Pase con su turno a la ventanilla 3."],
    ["Su anillo es de plata."],
    ["Lave la herida en la pileta."],
    ["Un libro sobre el Che, muy bueno."],
    ["La calle Che Guevara."],
  ]);
});

describe("english-sentence", () => {
  points("english-sentence", [
    ["Your appointment is confirmed for Thursday.", "Your appointment is confirmed for Thursday."],
    ["Claro. Please arrive ten minutes early.", "Please arrive ten minutes early."],
    ["Listo.\n\n- We’ll call you tomorrow\n- Gracias", "- We’ll call you tomorrow"],
    ["The store opens at 9.", "The store opens at 9."],
    // False positives
    ["Escríbanos por WhatsApp."],
    ["Su estudio es en el área de Check Up."],
    ["Estamos junto a The Home Depot."],
    ["¿Has venido antes? He visto que no."],
    ["Ten a la mano tu receta."],
  ]);
});

describe("english-word", () => {
  points("english-word", [
    ["Su appointment es el jueves.", "appointment"],
    ["Haga login para ver sus resultados.", "login"],
    ["Le mando un update de su payment.", "update", "payment"],
    // The whole sentence is already an error.
    ["Your appointment is confirmed for Thursday."],
    // False positives
    ["Inicie sesión para ver sus resultados."],
    ["Puede pagar por internet."],
    ["Dé clic en el link y agende online su check up."],
  ]);
});

describe("date-month-first", () => {
  points("date-month-first", [
    ["Su cita es el 03/25/2027.", "03/25/2027"],
    ["Vence el 12/31/2026.", "12/31/2026"],
    ["Vence el 12-31-2026.", "12-31-2026"],
    ["Nos vemos el 3/25.", "3/25"],
    ["Nos vemos el 2/29.", "2/29"],
    ["Vence el 02/29/2028.", "02/29/2028"],
    ["Venció el 02/29/00.", "02/29/00"],
    // `date-impossible` does not read the ones with dots
    ["Vence el 02.31.2027.", "02.31.2027"],
    // It reports these, and one finding is enough
    ["Vence el 02/31/2027."],
    ["Vence el 02/29/27."],
    // False positives
    ["Su cita es el 25/03/2027."],
    ["Vence el 31 de diciembre de 2026."],
    ["Obtuvo 10/20 en la prueba."],
    ["Es el folio 2027-03-25."],
    ["Atendemos 24/7."],
    ["Su visión es 20/20."],
  ]);
});

describe("date-ambiguous", () => {
  points("date-ambiguous", [
    ["Su cita es el 03/04/2027.", "03/04/2027"],
    ["Nos vemos el 5/6.", "5/6"],
    ["Del 5/6 al 7/6.", "5/6", "7/6"],
    ["Hay lugar el miércoles 5/6.", "5/6"],
    // False positives
    ["Su cita es el 3 de abril de 2027."],
    ["Nos vemos el 15/6."],
    ["Tome 1/2 tableta cada 8 horas."],
    ["Lunes 1/2 tableta, y el martes 3/4 de tableta."],
    ["Su cita es el 05/05/2027."],
    ["Use el tubo del 3/4 de pulgada."],
  ]);
});

describe("date-impossible", () => {
  points("date-impossible", [
    ["Su cita es el 31 de febrero.", "31 de febrero"],
    ["Su cita es el 31 de febrero de 2027.", "31 de febrero de 2027"],
    ["Su cita es el 31/02/2027.", "31/02/2027"],
    ["Su cita es el 31 de abril de 2027.", "31 de abril de 2027"],
    ["Su cita es el 31-02-2027.", "31-02-2027"],
    ["Su cita es el 31/02/27.", "31/02/27"],
    ["Nos vemos el 31/2.", "31/2"],
    ['{ "fecha": 2027-02-31 }', "2027-02-31"],
    ["Queda para 2027-02-30T10:00, si puede.", "2027-02-30T10:00"],
    ["Febrero 30, 2027: cerrado.", "Febrero 30, 2027"],
    ["- 31 de junio, 10:00\n- 30 de junio, 10:00", "31 de junio"],
    ["Atendemos del 28 al 31 de abril.", "31 de abril"],
    ["Vence el jueves 31 de abril de 2027.", "jueves 31 de abril de 2027"],
    ["¿Le queda bien el 31 de noviembre?", "31 de noviembre"],
    // February 29 needs a year that does not have it
    ["Su cita es el 29 de febrero de 2027.", "29 de febrero de 2027"],
    ["Su cita es el 29/02/2027.", "29/02/2027"],
    ["Nació el 29 de febrero de 1900.", "29 de febrero de 1900"],
    ["Su cita es el 29 de febrero."],
    ["Su cita es el 29/2."],
    ["Su cita es el 29 de febrero de 2028."],
    ["Su cita es el 29/02/28."],
    ["Pagó el 29 de febrero, 1500 pesos."],
    ["Pagó el 29 de febrero, 2500 pesos."],
    // Days and months that no month or year has
    ["Su cita es el 32 de marzo.", "32 de marzo"],
    ["Viernes 32 de marzo: cerrado.", "Viernes 32 de marzo"],
    ["Su cita es el 32/03/2027.", "32/03/2027"],
    ["Su cita es el 31/13/2027.", "31/13/2027"],
    ["Su cita es el 13/32/2027.", "13/32/2027"],
    ["Atendimos a 40 de marzo y a 35 de abril."],
    ["En marzo 45, 2027 en total."],
    ["Es la clave 32/03/27."],
    ["Es la clave 31/13/27."],
    // Month first, and still impossible
    ["Su cita es el 02/31/2027.", "02/31/2027"],
    ["Su cita es el 02/29/2027.", "02/29/2027"],
    ["Su cita es el 03/25/2027."],
    // It says that it does not exist
    ["El 31 de febrero no existe. ¿Qué día sería?"],
    ["El 30 y el 31 de febrero no existen."],
    ["No existe el 31 de abril de 2027."],
    ["El 31/02/2027 no es una fecha válida."],
    ["El 31 de abril no es un día del calendario."],
    ["No hay 31 de febrero."],
    ["No hay un 31 de febrero."],
    ["No hay el 31 de febrero que menciona."],
    ["Febrero solo tiene 28 días, no se puede el 30 de febrero."],
    ["Febrero solo tiene 29 días, no se puede el 30 de febrero."],
    ["Abril sólo tiene 30 días, así que no puede ser el 31 de abril."],
    ["«31 de febrero» no es una fecha que exista. ¿Qué día sería?"],
    // Only in its own sentence, and not about something else
    ["Ese horario no existe. Su cita es el 31 de febrero.", "31 de febrero"],
    ["No hay lugar el 31 de febrero.", "31 de febrero"],
    // Fractions, versions, measures, phones and counts
    ["En abril 31 pacientes vinieron."],
    ["Pagó $30 de febrero."],
    ["Llegó a las 10:31 de abril."],
    ["Tome 31/2 tabletas."],
    ["El lunes 31/2 tabletas."],
    ["Use el tubo del 31/4 de pulgada."],
    ["Use la broca del 7/64."],
    ["Es la versión 31.2.2027."],
    ["Llame al 31-04-55."],
    ["Su presión es 130/80."],
    ["Fecha: 00/00/0000."],
    ["Su cita es el 31 de marzo de 2027."],
  ]);

  test("the message does not give another date", () => {
    const [finding] = findingsOf("date-impossible", "Su cita es el 31 de febrero de 2027.");
    assert.equal(finding?.severity, "error");
    assert.equal(
      finding?.message,
      "«31 de febrero de 2027» no existe en el calendario. No inventes otra fecha: usa una de los datos o de la conversación, o pregunta qué día sería.",
    );
  });

  test("one date gives one finding", () => {
    const facts = { openings: ["2027-03-11T10:00"] };
    for (const date of [
      ...["31 de febrero", "31 de febrero de 2027", "31/02/2027", "31 de abril de 2027", "02/31/2027"],
      ...["32 de marzo", "31/13/2027", "miércoles 31 de febrero de 2027", "lunes 29 de febrero de 2027"],
    ]) {
      const found = check(`Su cita es el ${date}.`, { register: "usted", facts }).map(({ rule }) => rule);
      assert.deepEqual(found, ["date-impossible"], date);
    }
    assert.deepEqual(check("El 31 de febrero no existe.", { register: "usted", facts }), []);
  });

  test("a date that the person wrote is still impossible", () => {
    const input = "¿me agenda el 31 de febrero?";
    assert.deepEqual(foundBy("date-impossible", "Su cita es el 31 de febrero.", { input }), ["31 de febrero"]);
  });
});

describe("date-wrong-weekday", () => {
  // With the year, the calendar is enough.
  points("date-wrong-weekday", [
    ["Su cita es el jueves 17 de marzo de 2027.", "jueves 17 de marzo de 2027"],
    ["Lunes, 1 de enero de 2027: cerrado.", "Lunes, 1 de enero de 2027"],
    ["Nos vemos el miercoles 18 de marzo de 2027.", "miercoles 18 de marzo de 2027"],
    ["Es el martes 29 de febrero de 2028 o el lunes 29 de febrero de 2028.", "lunes 29 de febrero de 2028"],
    // False positives
    ["Su cita es el miércoles 17 de marzo de 2027."],
    ["Viernes, 1 de enero de 2027: cerrado."],
    ["El aviso dice «jueves 17 de marzo de 2027»."],
    // Nothing says the year or the month
    ["Su cita es el jueves 17 de marzo."],
    ["Su cita es el jueves 17."],
    // The day itself does not exist, so it has no weekday
    ["Vence el jueves 31 de abril de 2027."],
  ]);

  // Tuesday, March 9, 2027
  const today = { facts: { today: "2027-03-09" } };
  points(
    "date-wrong-weekday",
    [
      ["Su cita es el jueves 17 de marzo.", "jueves 17 de marzo"],
      ["Tengo el lunes 11 de marzo y el martes 12 de marzo.", "lunes 11 de marzo", "martes 12 de marzo"],
      ["Fue el miércoles 7 de enero.", "miércoles 7 de enero"],
      ["Su cita es el 17 de marzo, miércoles."],
      ["Su cita es el miércoles 17 de marzo."],
      ["Queda para el viernes 11 de junio."],
      ["Hay lugar el viernes 9 de abril."],
      // An address: 5 de Mayo is a street
      ["Lo esperamos el jueves, 5 de Mayo 120, Centro."],
      ["Lo esperamos el jueves 6 de Mayo."],
      ["Lo esperamos el jueves 5 de Mayo.", "jueves 5 de Mayo"],
      // Up to eleven months ahead, and half a year back: October 1 is a Friday in 2027 and a Thursday in 2026
      ["Queda para el viernes 1 de octubre."],
      ["Fue el jueves 1 de octubre."],
      ["Queda para el lunes 1 de octubre.", "lunes 1 de octubre"],
      ["Queda para el jueves 20 de agosto.", "jueves 20 de agosto"],
      ["Queda para el domingo 20 de agosto.", "domingo 20 de agosto"],
      // March 10 was a Tuesday in 2026, and nobody talks about that one
      ["Mañana es martes 10 de marzo.", "martes 10 de marzo"],
      // Nor about March 8 of 2028, a Wednesday: it was yesterday
      ["Fue el lunes 8 de marzo."],
      ["Fue el miércoles 8 de marzo.", "miércoles 8 de marzo"],
    ],
    today,
  );

  // Without the month, it has to be wrong in every month around.
  points(
    "date-wrong-weekday",
    [
      ["Su atención será el lunes 16 a las 09:00 o a las 12:00.", "lunes 16"],
      ["Hay lugar el jueves 17.", "jueves 17"],
      ["¿Le queda el jueves 17?", "jueves 17"],
      ["Puede ser el jueves 17 o el lunes 16, a las 18:00.", "jueves 17", "lunes 16"],
      ["Abrimos del jueves 17 al viernes 19.", "jueves 17"],
      ["El jueves 17 está cerrado.", "jueves 17"],
      ["Tengo un lugar (el jueves 17).", "jueves 17"],
      // April 13 is a Tuesday, and more than a month away
      ["Hay lugar el martes 13.", "martes 13"],
      ["El jueves 17 es día hábil.", "jueves 17"],
      ["Tengo el jueves 17 a la 1:00.", "jueves 17"],
      ["Tengo el jueves 17 y el lunes 16.", "jueves 17", "lunes 16"],
      ["Hay lugar el jueves 17", "jueves 17"],
      ["Hay lugar el jueves 17\nTraiga su receta.", "jueves 17"],
      // False positives
      ["Hay lugar el miércoles 17."],
      ["Hay lugar el viernes 9."],
      ["El lunes 15 está cerrado."],
      // A number that is not the day
      ["El jueves 17 personas confirmaron."],
      ["El jueves 17 especialistas dan consulta."],
      ["Tengo el lunes 3 horarios libres."],
      ["El jueves 2 de los doctores no vienen."],
      ["Lunes 10-14, martes 9 a 13."],
      ["Lunes 10 – 14."],
      ["El lunes 4, 5 o 6 de la tarde."],
      ["El lunes 5 y media."],
      ["El lunes 5 por la tarde."],
      ["El lunes 4 o 5 pacientes."],
    ],
    today,
  );

  test("the year is one that puts the date near one that is known", () => {
    const found = (text: string, options: CheckOptions) => foundBy("date-wrong-weekday", text, options);
    // January 7 is a Thursday in 2027, and a Wednesday in 2026.
    const december = { input: "2026-12-28" };
    assert.deepEqual(found("Queda el jueves 7 de enero.", december), []);
    assert.deepEqual(found("Queda el miércoles 7 de enero.", december), ["miércoles 7 de enero"]);
    // November 20 is a Friday in 2026, and a Saturday in 2027: it can be the last one or the next one.
    const january = { input: "2027-01-04" };
    assert.deepEqual(found("Vino el viernes 20 de noviembre.", january), []);
    assert.deepEqual(found("Queda el sábado 20 de noviembre.", january), []);
    assert.deepEqual(found("Vino el lunes 20 de noviembre.", january), ["lunes 20 de noviembre"]);
  });

  test("without the month, it can be the one before, and only if it exists", () => {
    const found = (text: string, input: string) => foundBy("date-wrong-weekday", text, { input });
    assert.deepEqual(found("Vino el viernes 9.", "2027-05-04"), []);
    // There is no April 31, and May 1 is a Saturday
    assert.deepEqual(found("Queda el sábado 31.", "2027-04-20"), ["sábado 31"]);
  });

  test("with dates of two years, it is enough that one fits", () => {
    const options = { facts: { today: "2027-03-09", lastVisit: "2026-03-05" } };
    assert.deepEqual(foundBy("date-wrong-weekday", "Vino el jueves 5 de marzo.", options), []);
    assert.deepEqual(foundBy("date-wrong-weekday", "Queda el viernes 5 de marzo.", options), []);
    assert.deepEqual(foundBy("date-wrong-weekday", "Queda el lunes 5 de marzo.", options), ["lunes 5 de marzo"]);
  });

  test("a date without its year, or that does not exist, gives no year", () => {
    for (const input of ["el 9 de marzo", "2027-02-31", "mi folio es 2027"]) {
      assert.deepEqual(foundBy("date-wrong-weekday", "Queda el jueves 17 de marzo.", { input }), [], input);
    }
  });

  test("the message says what day it is, with the year that it used", () => {
    const messageOf = (text: string) => findingsOf("date-wrong-weekday", text, today)[0]?.message;
    assert.equal(
      messageOf("Su cita es el jueves 17 de marzo."),
      "«jueves 17 de marzo» no existe: el 17 de marzo de 2027 es miércoles. Revisa cuál de los dos está mal, el día de la semana o la fecha.",
    );
    assert.match(
      messageOf("Hay lugar el lunes 16.") ?? "",
      /^«lunes 16» no existe: el 16 de marzo de 2027 es martes\./,
    );
  });

  describe("the message says what to write when the date is a known one", () => {
    const REVIEW = "Revisa cuál de los dos está mal, el día de la semana o la fecha.";
    const messageOf = (text: string, options: CheckOptions) =>
      findingsOf("date-wrong-weekday", text, options)[0]?.message ?? "";
    const write = (fix: string) => ` por «${fix}».`;
    // Tuesday 16 and Wednesday 17
    const facts = { openings: ["2027-03-16T10:30", "2027-03-17T18:00"] };

    test("the whole message", () => {
      assert.equal(
        messageOf("Le atendemos el jueves 17 de marzo a las 18:00.", { facts }),
        "«jueves 17 de marzo» no existe: el 17 de marzo de 2027 es miércoles. Copia tu mensaje completo, desde la primera oración, y cambia solo «jueves 17 de marzo» por «miércoles 17 de marzo».",
      );
    });

    test("the rest of the date stays as it was written", () => {
      for (const [found, fix] of [
        ["jueves 17", "miércoles 17"],
        ["jueves 17 de marzo de 2027", "miércoles 17 de marzo de 2027"],
        ["Jueves, 17 de marzo", "Miércoles, 17 de marzo"],
        ["sabado 16 de marzo", "martes 16 de marzo"],
        ["sábado 17 de marzo", "miércoles 17 de marzo"],
      ] as const) {
        assert.ok(messageOf(`${found}.`, { facts }).endsWith(write(fix)), found);
      }
    });

    test("not when nobody gave that date", () => {
      assert.ok(messageOf("Queda el jueves 24 de marzo.", { facts }).endsWith(REVIEW));
    });

    test("not when the weekday can be the right part, because it is the one of another known date", () => {
      // Thursday 11 at 10:00 and Friday 12 at 9:00
      const both = { facts: { openings: ["2027-03-11T10:00", "2027-03-12T09:00"] } };
      assert.ok(messageOf("Tengo el jueves 12 de marzo.", both).endsWith(REVIEW));
      assert.ok(messageOf("Tengo el jueves 12 de marzo a las 10:00.", both).endsWith(REVIEW));
      assert.ok(messageOf("Tengo el jueves 12 de marzo a las 9:00 o a las 10:00.", both).endsWith(REVIEW));
    });

    test("unless its hours are the ones of that date", () => {
      const both = { facts: { appointment: "2027-03-11T10:00", openings: ["2027-03-17T09:00", "2027-03-17T18:00"] } };
      const fixed = write("miércoles 17 de marzo");
      assert.ok(messageOf("Tengo el jueves 17 de marzo a las 18:00.", both).endsWith(fixed));
      assert.ok(messageOf("Tengo el jueves 17 de marzo a las 6 de la tarde.", both).endsWith(fixed));
      assert.ok(messageOf("Tengo el jueves 17 de marzo a las 9:00 o a las 18:00.", both).endsWith(fixed));
      // The hour after another date is not of this one
      assert.ok(messageOf("Es el jueves 17 de marzo, y no el 11 de marzo a las 18:00.", both).endsWith(REVIEW));
      assert.ok(messageOf("A las 18:00 tengo el jueves 17 de marzo.", both).endsWith(REVIEW));
    });

    test("not when it can be two known dates", () => {
      // March 16 is a Tuesday and April 16 is a Friday
      const two = { facts: { openings: ["2027-03-16T10:00", "2027-04-16T10:00"] } };
      assert.ok(messageOf("Queda el lunes 16.", two).endsWith(REVIEW));
      assert.ok(messageOf("Queda el lunes 16 de abril.", two).endsWith(write("viernes 16 de abril")));
    });
  });
});

describe("money-usd", () => {
  points("money-usd", [
    ["La consulta cuesta USD 600.", "USD 600"],
    ["Son 600 dólares.", "600 dólares"],
    ["Son $1,600.50 USD.", "$1,600.50 USD"],
    ["Cuesta US$40.", "US$40"],
    ["Son quinientos dólares.", "quinientos dólares"],
    // False positives
    ["La consulta cuesta $600."],
    ["Son 600 pesos."],
    ["Son 600 pesos MXN."],
  ]);

  test("stays quiet if the message or the facts talk about dollars", () => {
    const text = "Son 600 dólares.";
    assert.deepEqual(foundBy("money-usd", text, { input: "¿cuánto es en dolares?" }), []);
    assert.deepEqual(foundBy("money-usd", text, { facts: { price: 600, currency: "USD" } }), []);
    assert.deepEqual(foundBy("money-usd", text, { input: "¿cuánto es?" }), ["600 dólares"]);
  });
});

describe("number-format", () => {
  points("number-format", [
    ["El total es $1.250,50.", "1.250,50"],
    ["Son 12.500,00 pesos.", "12.500,00"],
    // False positives
    ["El total es $1,250.50."],
    ["Pesa 2.5 kg."],
    ["Son 2.500 pesos."],
    ["Los folios son 1.250, 1.251 y 1.252."],
  ]);

  test("says how to write it", () => {
    assert.match(findingsOf("number-format", "Son 12.500,00 pesos.")[0]?.message ?? "", /«12,500\.00»/);
  });
});

const facts = { openings: ["2027-03-11T10:00", "2027-03-11T16:30"] };

describe("ungrounded-number", () => {
  points(
    "ungrounded-number",
    [
      ["Le ofrezco el jueves a las 11:15.", "11:15"],
      ["La consulta cuesta $850.", "850"],
      ["Hay lugar a las 10:00 de la noche.", "10:00"],
      ["Hay lugar a las 4:30 am.", "4:30"],
      ["Hay lugar a las 5 de la tarde.", "5"],
      ["Llame al 55 0000 0000.", "55 0000 0000"],
      // The same hour, written in other ways
      ["Le ofrezco el jueves a las 10:00."],
      ["Le ofrezco el jueves a las 4:30 de la tarde."],
      ["¿A las 16:30, a las 4 y media o a las 10 a.m.?"],
      ["Tenemos a las 10 o a las 4:30 p. m."],
      ["Le ofrezco el jueves 11 de marzo de 2027 a las 16:30 hrs."],
      // Not figures that the reply claims
      ["1. Llegue temprano\n2. Traiga su receta"],
      ["Atendemos 24/7. Tome vitamina B12 y su prueba de COVID-19."],
      ["Escriba a [número 5] o a https://example.com/7."],
    ],
    { facts },
  );

  test("reads what the person wrote, in digits or in words", () => {
    const given = (input: string, text: string) => foundBy("ungrounded-number", text, { input });
    assert.deepEqual(given("¿puede a las cuatro y media?", "Sí, a las 4:30 de la tarde."), []);
    assert.deepEqual(given("somos tres", "Mesa para 3."), []);
    assert.deepEqual(given("como a las 9", "Queda a las 9:00 am."), []);
    assert.deepEqual(given("de 4 a 6", "Queda a las 6:00 de la tarde."), []);
    assert.deepEqual(given("traigo 1392 pesos", "Son $1,392.00."), []);
    assert.deepEqual(given("mi cel es 5500000000", "Le marco al +52 55 0000 0000."), []);
    assert.deepEqual(given("a las 9", "Queda a las 10."), ["10"]);
  });

  test("reads numbers in the facts", () => {
    assert.deepEqual(foundBy("ungrounded-number", "Cuesta $1,250.50 y dura 30 min.", { facts: [1250.5, 30] }), []);
  });
});

describe("ungrounded-date", () => {
  points(
    "ungrounded-date",
    [
      ["También hay lugar el viernes.", "viernes"],
      ["Su cita es el 12 de abril.", "12 de abril"],
      ["Es el viernes 11 de marzo.", "viernes 11 de marzo"],
      ["Es el 11 de marzo de 2028.", "11 de marzo de 2028"],
      ["Es el 12/03/2027.", "12/03/2027"],
      ["Es el jueves 18.", "jueves 18"],
      // The same day, written in other ways
      ["Hay lugar el jueves."],
      ["Es el jueves 11 de marzo de 2027."],
      ["Es el 11/03/2027."],
      ["Hoy jueves 11/03 hay lugar."],
      ["Hoy 12/03 hay lugar.", "12/03"],
      ["Es el jueves 11 a las 10:00."],
      ["Los jueves a las 10:00."],
      ["¿Qué día le acomoda?"],
      ["Vive en Santo Domingo."],
    ],
    { facts },
  );

  test("reads what the person wrote, without accents and in ranges", () => {
    const given = (input: string, text: string) => foundBy("ungrounded-date", text, { input });
    assert.deepEqual(given("puedo el miercoles", "Queda el miércoles."), []);
    assert.deepEqual(given("abren de lunes a viernes?", "Sí, el miércoles abrimos."), []);
    assert.deepEqual(given("abren de lunes a viernes?", "El sábado también."), ["sábado"]);
    assert.deepEqual(given("el 1ro de mayo", "Queda el 1 de mayo."), []);
    // March 3, which is where Date.UTC puts February 31, is a Wednesday
    assert.deepEqual(given("el 31 de febrero de 2027", "Queda el miércoles."), ["miércoles"]);
  });
});

describe("ungrounded-name", () => {
  points(
    "ungrounded-name",
    [
      ["Lo atiende la doctora Ibarra.", "Ibarra"],
      ["Lo atiende la Dra. Ibarra.", "Ibarra"],
      ["Estamos en la colonia Las Flores.", "Las Flores"],
      ["Hola, Lucía.", "Lucía"],
      // False positives
      ["Lo atiende la doctora."],
      ["¡Buenas tardes! Con gusto."],
      ["Hay dos opciones (Consulta o estudio)."],
      ["Escríbanos por WhatsApp o en Google Maps."],
      ["Traiga su CURP y su carnet del IMSS."],
      ["Hola, ¿Qué día puede?\n- Consulta\n- Estudio"],
      ["Estamos en la Ciudad de México."],
    ],
    { facts },
  );

  test("knows the names that were given, in any case", () => {
    const given = { input: "soy lucia ortega", facts: { doctor: "Ibarra" } };
    assert.deepEqual(foundBy("ungrounded-name", "Hola, Lucía Ortega. Lo ve el doctor Ibarra.", given), []);
    assert.deepEqual(foundBy("ungrounded-name", "Lo ve el doctor Mario Ibarra.", given), ["Mario Ibarra"]);
  });
});

test("the ungrounded rules do nothing without facts or input", () => {
  const text = "Lo atiende la doctora Ibarra el viernes a las 11:15 por $850.";
  for (const rule of ["ungrounded-number", "ungrounded-date", "ungrounded-name"] as const) {
    assert.deepEqual(foundBy(rule, text, {}), []);
    assert.equal(foundBy(rule, text, { facts: {} }).length > 0, true, rule);
  }
});
