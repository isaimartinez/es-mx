// The questions of `clarify`. They never say tú or usted, so they fit in any register.

const weekdays = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const months = [
  ...["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre"],
  ...["noviembre", "diciembre"],
];

export type SpokenDate = { weekday: number; day: number; month: number; year?: number };

const dayAndMonth = ({ day, month, year }: SpokenDate) =>
  `${day} de ${months[month - 1]}${year === undefined ? "" : ` de ${year}`}`;

/** "jueves 11 de marzo" */
export const sayDate = (date: SpokenDate) => `${weekdays[date.weekday]} ${dayAndMonth(date)}`;

/** Any date with another weekday: "Jueves, 17 de marzo" is "Miércoles, 17 de marzo". The rest stays the same. */
export const withWeekday = (found: string, weekday: number) =>
  found.replace(/^\p{L}+/u, (said) => {
    const name = weekdays[weekday] ?? said;
    return /^\p{Lu}/u.test(said) ? `${name[0]?.toUpperCase()}${name.slice(1)}` : name;
  });

/** "el 17 de marzo de 2027 es miércoles" */
export const sayWeekday = (date: SpokenDate) => `el ${dayAndMonth(date)} es ${weekdays[date.weekday]}`;

/** "las 5:30 de la tarde". `minute` counts from midnight, and 24:00 is the end of the day. */
export function sayTime(minute: number): string {
  const hour = Math.floor(minute / 60) % 24;
  const past = minute % 60;
  const shown = hour % 12 === 0 ? 12 : hour % 12;
  const time = `${shown === 1 ? "la" : "las"} ${shown}${past === 0 ? "" : `:${String(past).padStart(2, "0")}`}`;
  if (hour === 0) return `${time} de la noche`;
  if (hour === 12 && past === 0) return `${time} del día`;
  if (hour < 6) return `${time} de la madrugada`;
  if (hour < 12) return `${time} de la mañana`;
  return `${time} de la ${hour < 19 ? "tarde" : "noche"}`;
}

export const say = {
  today: "hoy",
  tomorrow: "mañana",
  date: (date: SpokenDate) => `el ${sayDate(date)}`,
  stretch: (first: SpokenDate, last: SpokenDate) => `del ${sayDate(first)} al ${sayDate(last)}`,
  part: {
    madrugada: "en la madrugada",
    manana: "en la mañana",
    temprano: "temprano",
    mediodia: "al mediodía",
    tarde: "en la tarde",
    noche: "en la noche",
  },
  at: (minute: number) => `a ${sayTime(minute)}`,
  between: (from: number, to: number) => `de ${sayTime(from)} a ${sayTime(to)}`,
  before: (minute: number) => `antes de ${sayTime(minute)}`,
  after: (minute: number) => `a partir de ${sayTime(minute)}`,
};

export const questions = {
  /** "¿Sería el jueves 11 de marzo o el jueves 18 de marzo, a las 5 de la tarde?" */
  wouldItBe: (days: string[], details: string[]) => `¿Sería ${[days.join(" o "), ...details].join(", ")}?`,
  /** Each day with its own hours: "¿Sería mañana a las 7 de la mañana o hoy a las 7 de la noche?" */
  whichHour: (choices: readonly { day: string; hours: readonly string[] }[]) => {
    const [first] = choices;
    if (choices.every(({ hours }) => hours.join() === first?.hours.join())) {
      return questions.wouldItBe(
        choices.map(({ day }) => day),
        [first?.hours.join(" o ") ?? ""],
      );
    }
    const separator = choices.some(({ hours }) => hours.length > 1) ? ", o " : " o ";
    return `¿Sería ${choices.map(({ day, hours }) => `${day} ${hours.join(" o ")}`).join(separator)}?`;
  },
  hourPassed: "Esa hora de hoy ya pasó. ¿Qué día sería?",
  /** For "el jueves no puedo". */
  ruledOut: (days: readonly string[], details: readonly string[]) =>
    days.length > 1
      ? `¿Qué día es el que no se puede: ${[days.join(" o "), ...details].join(", ")}?`
      : `¿Entonces ${[...days, ...details].join(", ")}${days.length > 0 && details.length > 0 ? "," : ""} no se puede?`,
  quoted: (found: string) => `«${found}»`,
  ahorita: "¿Sería en este momento o más tarde?",
  whatTime: "¿Como a qué hora sería?",
  whatDay: "¿Qué día sería?",
  until: (day: string) => `¿Sería antes de que acabe ${day}, o a partir de ese día?`,
  midnight: (before: SpokenDate, after: SpokenDate) => `¿Sería la noche del ${sayDate(before)} al ${sayDate(after)}?`,
  noSuchDate: (found: string) => `«${found}» no es una fecha que exista. ¿Qué día sería?`,
  noSuchDay: (day: number, month: number) => {
    const name = months[month - 1] ?? "";
    return `${name[0]?.toUpperCase()}${name.slice(1)} no tiene día ${day}. ¿Qué día sería?`;
  },
  /** "Desde el lunes" can be the one that passed, and most of the time it is. */
  since: (last: string, next: string) =>
    `¿Sería desde ${last} que ya pasó, o a partir de${next.replace(/^ ?el /, "l ")}?`,
  otherWeekday: (date: SpokenDate) => `El ${dayAndMonth(date)} cae en ${weekdays[date.weekday]}. ¿Qué día sería?`,
  election: "¿Qué día son las elecciones?",
  longWeekend: "¿Qué días sería el puente?",
  pesos: (amount: string) => `¿Serían $${amount} pesos?`,
  dollars: (amount: string) => `¿Serían ${amount} dólares?`,
  curpDate: "La fecha de nacimiento que trae la CURP no existe. ¿Está bien escrita?",
  rfcDate: "La fecha que trae el RFC no existe. ¿Está bien escrito?",
  postalCode: (code: string) => `¿${code} es el código postal?`,
};
