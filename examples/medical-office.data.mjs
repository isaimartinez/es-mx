// The Spanish of the example. All of it is made up: the office, its openings, its price and the person.
// The replies of the model are written by hand too, with mistakes on purpose. No model wrote them.

/** Tuesday, March 9, 2027, at 10:00 in Mexico City. Fixed, so that the example always says the same. */
export const now = new Date("2027-03-09T10:00:00-06:00");

/** What the app knows. The times are local, without a zone, like the ones that `understand` returns. */
export const office = {
  openings: ["2027-03-11T10:00", "2027-03-11T16:30", "2027-03-12T09:00"],
  price: 600,
};

export const system =
  "Contestas los mensajes del Consultorio Las Palmas, que es ficticio. «openings» son los horarios libres y «price» es el precio de la consulta en pesos. Responde en una o dos oraciones.";

/** What the person writes, and what the scripted model answers to each message, one text for each call. */
export const turns = [
  {
    says: "Buenos días, ¿tiene algo pa'l jueves en la tarde?",
    scripted: [
      "Vale, os ofrezco el jueves a las 4:30 de la tarde.",
      "Buenos días. Le ofrezco el jueves 11 de marzo a las 4:30 de la tarde. ¿Le queda bien?",
    ],
  },
  { says: "¿Y el próximo jueves?", scripted: [] },
  {
    says: "El jueves 11 a las 4:30 de la tarde. ¿Cuánto cuesta la consulta?",
    scripted: ["Con gusto. La consulta cuesta $850."],
  },
  {
    says: "Mejor quiero hablar con alguien del consultorio.",
    scripted: ["¿Podés llamar más tarde?", "Vale, os llamamos."],
  },
];

const day = new Intl.DateTimeFormat("es-MX", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });

/**
 * What the app says with its own data, without a model.
 * @param {{ openings: string[], price: number }} facts
 */
export function fromTheApp({ openings, price }) {
  const free = openings.map((opening) => `${day.format(new Date(`${opening}Z`))} a las ${opening.slice(11)}`);
  const times = free.length > 0 ? `Los horarios libres son: ${free.join("; ")}.` : "No hay horarios libres.";
  return `${times} La consulta cuesta $${price}.`;
}
