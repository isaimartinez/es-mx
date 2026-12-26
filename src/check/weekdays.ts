import { afterDayNumber, weekdays } from "../data/dates.ts";
import { sayWeekday, withWeekday } from "../data/questions.ts";
import { type Day, dayOf, exists, monthAfter, partsOf, weekdayOf } from "../understand/calendar.ts";
import type { Match, Rule } from "./engine.ts";
import { type DateMention, type Known, read } from "./grounding.ts";
import { anyOf, fold } from "./text.ts";

// How far from a known date the reply can be talking about, in days. People talk more about what comes than
// about what was, so with the month it is half a year back and eleven months ahead. Without the month it is
// one to each side: "el viernes 9" can be the one of the next month.
const REACH = { withMonth: { back: 183, ahead: 334 }, withoutMonth: { back: 31, ahead: 31 } };
/** Enough months to go past the reach. The days decide. */
const MONTHS = Array.from({ length: 21 }, (_, i) => i - 7);

/** Only for a full date that exists. */
const fullDay = ({ day, month, year }: DateMention): Day | undefined =>
  day && month && year && exists({ day, month, year }) ? dayOf({ day, month, year }) : undefined;

/** The full dates of the facts and the conversation. In `reply`, today is one of them. */
const knownDays = (known: Known | undefined): Day[] => [
  ...new Set((known?.dates ?? []).map(fullDay).filter((day) => day !== undefined)),
];

/** Every day that the mention can be, the closest to a known date first. */
function candidates({ day, month, year }: DateMention, anchors: readonly Day[]): Day[] {
  if (!day) return [];
  if (month && year) return exists({ day, month, year }) ? [dayOf({ day, month, year })] : [];
  const { back, ahead } = month ? REACH.withMonth : REACH.withoutMonth;
  return anchors
    .flatMap((anchor) => {
      const from = partsOf(anchor);
      return MONTHS.map((offset) => ({ ...monthAfter(from.year, from.month, offset), day }))
        .filter((date) => (month === undefined || date.month === month) && exists(date))
        .map((date) => ({ found: dayOf(date), after: dayOf(date) - anchor }));
    })
    .filter(({ after }) => after >= -back && after <= ahead)
    .toSorted((a, b) => Math.abs(a.after) - Math.abs(b.after))
    .map(({ found }) => found);
}

// "Jueves 2 horarios" and "lunes 9 a 14" have a number that is not the day. Without the month, it is one
// only at the end of a phrase, before one of a few words, or before another day of the week.
const DAY = `(?:el\\s+)?${anyOf(weekdays)}`;
const AFTER_DAY_NUMBER = new RegExp(
  `^(?:\\s*(?:$|\\n|[.!?…;,)](?!\\s*\\d))|\\s+(?:${anyOf(afterDayNumber)}|(?:y|o|al)\\s+${DAY})(?!\\p{L}))`,
  "u",
);

/** "El jueves, 5 de Mayo 120" is a day and a street. The months of the dates have no capital. */
const isStreet = (found: string) => /,.*\p{Lu}/su.test(found);

const isDate = ({ month, start, end }: DateMention, text: string) =>
  month === undefined ? AFTER_DAY_NUMBER.test(fold(text.slice(end))) : !isStreet(text.slice(start, end));

type Mentions = ReturnType<typeof read>;

/** The hours said after a date and before the next one: "el jueves 17 a las 9:00 o a las 18:00". */
function hoursAfter({ end }: DateMention, { dates, times }: Mentions) {
  const next = Math.min(...dates.map(({ start }) => start).filter((start) => start >= end));
  return times.filter(({ start }) => start >= end && start < next);
}

/**
 * The date that is right, when only the weekday can be wrong. It has to be a known one. And if another known
 * date has that weekday, the wrong part can be the number, so every hour has to be one of the known date.
 */
function rightDay(mention: DateMention, days: readonly Day[], known: Known | undefined, mentions: Mentions) {
  const anchors = knownDays(known);
  const [day, ...others] = new Set(days.filter((candidate) => anchors.includes(candidate)));
  if (day === undefined || others.length > 0) return undefined;
  if (!anchors.some((anchor) => weekdayOf(anchor) === mention.weekday)) return day;
  const free = (known?.moments ?? []).filter(({ date }) => fullDay(date) === day).flatMap(({ minutes }) => minutes);
  const hours = hoursAfter(mention, mentions);
  return hours.length > 0 && hours.every(({ minutes }) => minutes.some((minute) => free.includes(minute)))
    ? day
    : undefined;
}

export const weekdayRules: readonly Rule[] = [
  {
    id: "date-wrong-weekday",
    severity: "error",
    find: ({ text, known }) => {
      const anchors = knownDays(known);
      const mentions = read(text);
      return mentions.dates.flatMap((mention): Match[] => {
        if (mention.weekday === undefined || !isDate(mention, text)) return [];
        const days = candidates(mention, anchors);
        const [closest] = days;
        if (closest === undefined || days.some((day) => weekdayOf(day) === mention.weekday)) return [];
        const hint = sayWeekday({ weekday: weekdayOf(closest), ...partsOf(closest) });
        const match = { start: mention.start, end: mention.end, hint };
        const right = rightDay(mention, days, known, mentions);
        if (right === undefined) return [match];
        return [{ ...match, fix: withWeekday(text.slice(mention.start, mention.end), weekdayOf(right)) }];
      });
    },
  },
];
