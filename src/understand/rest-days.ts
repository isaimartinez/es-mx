import { type Day, dayOf, oneDay, partsOf, type Stretch, weekdayOf } from "./calendar.ts";

export type RestDay = {
  /** "2027-02-01" */
  date: string;
  /** The part of article 74 of the Ley Federal del Trabajo, such as "II". */
  part: string;
  /** The month and day it is for, when the law moves the rest to a Monday: "02-05". */
  commemorates?: string;
};

export type RestDays = {
  days: RestDay[];
  /** Part IX: the election laws set that day, so it cannot be calculated from the year. */
  electionDays: "unknown";
};

type Known = { day: Day; part: string; commemorates?: { month: number; day: number } };

const MONDAY = 1;
const FRIDAY = 5;

const nthMonday = (year: number, month: number, nth: number): Day => {
  const first = dayOf({ year, month, day: 1 });
  return first + ((MONDAY - weekdayOf(first) + 7) % 7) + (nth - 1) * 7;
};

/** The first October 1 with a change of the federal executive. See docs/sources.md. */
const FIRST_CHANGE = 2024;

function daysOf(year: number): Known[] {
  const on = (month: number, day: number) => dayOf({ year, month, day });
  const changes = year >= FIRST_CHANGE && (year - FIRST_CHANGE) % 6 === 0;
  return [
    { day: on(1, 1), part: "I" },
    { day: nthMonday(year, 2, 1), part: "II", commemorates: { month: 2, day: 5 } },
    { day: nthMonday(year, 3, 3), part: "III", commemorates: { month: 3, day: 21 } },
    { day: on(5, 1), part: "IV" },
    { day: on(9, 16), part: "V" },
    ...(changes ? [{ day: on(10, 1), part: "VII" }] : []),
    { day: nthMonday(year, 11, 3), part: "VI", commemorates: { month: 11, day: 20 } },
    { day: on(12, 25), part: "VIII" },
  ];
}

const two = (number: number) => String(number).padStart(2, "0");

/**
 * The mandatory rest days of a year, in order, with the text of the law read on 2026-12-23. That
 * text is from 2024-09-30, so this is not a record of the years before.
 */
export function restDays(year: number): RestDays {
  if (!Number.isInteger(year) || year < 1970 || year > 9999) throw new RangeError("year must be a year, such as 2027");
  const days = daysOf(year).map(({ day, part, commemorates }) => {
    const { month, day: dayOfMonth } = partsOf(day);
    const rest: RestDay = { date: `${year}-${two(month)}-${two(dayOfMonth)}`, part };
    if (commemorates) rest.commemorates = `${two(commemorates.month)}-${two(commemorates.day)}`;
    return rest;
  });
  return { days, electionDays: "unknown" };
}

/** Saturday to Monday, or Friday to Sunday. In the middle of the week nobody can say from the law alone. */
function longWeekend({ day }: Known): Stretch | undefined {
  if (weekdayOf(day) === MONDAY) return { from: day - 2, to: day + 1 };
  if (weekdayOf(day) === FRIDAY) return { from: day, to: day + 3 };
  return undefined;
}

/**
 * The next "puente". With a month, or a month and a day, only the one of that date, and nothing if
 * the rest day does not touch a weekend.
 */
export function nextLongWeekend(today: Day, about: { month?: number; day?: number } = {}): Stretch | undefined {
  const { year } = partsOf(today);
  const next = [...daysOf(year), ...daysOf(year + 1)].filter((rest) => {
    if ((longWeekend(rest) ?? oneDay(rest.day)).to <= today) return false;
    if (about.month === undefined) return true;
    const real = partsOf(rest.day);
    return [real, rest.commemorates].some(
      (date) => date?.month === about.month && (about.day === undefined || date?.day === about.day),
    );
  });
  if (about.month === undefined) return next.map(longWeekend).find((stretch) => stretch !== undefined);
  return next[0] && longWeekend(next[0]);
}
