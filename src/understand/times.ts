// Finds pieces of time ("el jueves", "en la tarde", "a las 5"), joins the ones that go together, and
// reads each group from `now`. docs/understand.md explains every reading, for a person to judge.

import { anyOf, fold, wholeWords } from "../check/text.ts";
import { hourWords, months, weekdays } from "../data/dates.ts";
import { questions, type SpokenDate, say } from "../data/questions.ts";
import {
  afterBridge,
  afterDuration,
  ahorita,
  beforeBridge,
  beforeHour,
  beforePlace,
  betweenDayAndHour,
  countedThings,
  early,
  holyDays,
  laterToday,
  monthEnds,
  nearDays,
  nextAfter,
  nextBefore,
  notOneDay,
  type PartName,
  partHours,
  parts,
  roughly,
  smallNumbers,
} from "../data/times.ts";
import {
  type Day,
  dayOf,
  endOfMonth,
  exists,
  type LocalNow,
  localTime,
  mondayOf,
  monthAfter,
  oneDay,
  partsOf,
  type Stretch,
  weekdayOf,
} from "./calendar.ts";
import { findDenied } from "./negation.ts";
import { nextLongWeekend } from "./rest-days.ts";

export type Confidence = "high" | "medium" | "low";

type Span = { start: number; end: number };

export type TimeReading = Span & {
  from: string | null;
  to: string | null;
  confidence: Confidence;
  clarify?: string;
};

type DayPiece = Span & {
  kind: "day";
  /** A weekday can go with another day that says the same, as in "mañana jueves". */
  role: "weekday" | "week" | "near" | "date" | "stretch";
  /** Nothing when the date does not exist, or when nobody can know it. */
  days?: Stretch;
  /** All the days it can be, when it can be more than one. */
  options?: Stretch[];
  confidence: Confidence;
  question?: string;
  weekday?: number;
  /** Not the whole day, but what is left of it: "al rato". */
  fromNow?: boolean;
  /** It can only be a day that has not come, as in "el próximo jueves". */
  ahead?: boolean;
  /** It is written next to another day, so its place in the text says nothing about this one. */
  borrowed?: boolean;
  /** "El 15", which can be other things until something else says that it is a day. */
  bare?: boolean;
};
type PartPiece = Span & { kind: "part"; part: PartName /** Can go without a day. */; alone: boolean; today: boolean };
type Clock = { hour: number; minute: number; half?: "am" | "pm" };
type HourPiece = Span & {
  kind: "hour";
  at: Clock;
  until?: Clock;
  bound?: "before" | "after";
  /** "De 4 a 6" can be anything until something else says that it is a time. */
  weak: boolean;
};
type Piece = DayPiece | PartPiece | HourPiece;
type Groups = Record<string, string | undefined>;

const WEEKDAY = anyOf(weekdays);
const MONTH = anyOf(months.flat());
const NEXT_AFTER = anyOf(nextAfter);
const NEXT_BEFORE = anyOf(nextBefore);
const NUMBER = `\\d{1,3}|${anyOf(Object.keys(smallNumbers))}`;
/** "marzo", "marzo de 2027", "mes", "este mes", "mes que viene" */
const monthOf = (n: string) =>
  `(?:(?<month${n}>${MONTH})(?:,?\\s+del?\\s+(?<year${n}>\\d{4}))?|(?:el\\s+)?(?<nextMonth${n}>${NEXT_BEFORE}\\s+mes|mes\\s+${NEXT_AFTER})|(?<thisMonth${n}>(?:este\\s+)?mes))`;
const PLACE = `(?<!(?<!\\p{L})${anyOf(beforePlace)}\\s+(?:el\\s+)?)`;
const NOT_HOUR = `(?!\\d|[.,:/-]\\d|\\s*%|\\s+${anyOf(countedThings)}(?!\\p{L}))`;

const HOUR = `\\d{1,2}|${anyOf(hourWords.slice(1))}`;
const clock = (n: string) =>
  `(?<hour${n}>${HOUR})(?::(?<minute${n}>[0-5]\\d)|\\s+y\\s+(?<past${n}>media|cuarto|diez|veinte))?(?:\\s+en\\s+punto)?(?:\\s*(?:(?<am${n}>a\\.?\\s?m(?!\\p{L})\\.?)|(?<pm${n}>p\\.?\\s?m(?!\\p{L})\\.?|del\\s+(?:medio)?dia)|(?<hrs${n}>hrs?(?!\\p{L})\\.?|horas(?!\\p{L})|h(?!\\p{L}))))?`;
const ROUGHLY = `(?:${anyOf(roughly)}\\s+)`;
const PART_OF_DAY = "de\\s+la\\s+(?:manana|tarde|noche|madrugada)";
const BOUND =
  "(?:(?<before>antes\\s+de|hasta)|(?<after>despues\\s+de|a\\s+partir\\s+de|desde|pasando\\s+de|pasadas\\s+de))\\s+";

const isYear = (year: string | undefined) =>
  year === undefined ? undefined : Number(year.length === 2 ? `20${year}` : year);

/** What looks like a time and is not one day. It is hidden before looking for anything else. */
const HIDDEN = [
  wholeWords(`(?:de\\s+)?${WEEKDAY}\\s+a\\s+${WEEKDAY}`),
  wholeWords(`${anyOf(notOneDay)}\\s+${WEEKDAY}(?:\\s+de\\s+(?:${MONTH}|cada\\s+mes))?`),
  wholeWords(`${WEEKDAY}\\s+(?:${anyOf(holyDays)}|antepasado)`),
  wholeWords("hoy\\s+(?:en\\s+dia|por\\s+hoy)"),
  wholeWords("(?:por\\s+)?ahorita\\s+no"),
  wholeWords("ya\\s+esta?\\s+(?:tarde|noche)"),
  wholeWords("(?:cada|toda|por|una|otra)\\s+quincena|quincena\\s+(?:pasada|anterior)"),
];

const sameWeek = (a: Day, b: Day) => mondayOf(a) === mondayOf(b);
/** The next one after today, never today. */
const nearest = (weekday: number, today: Day): Day => today + ((weekday - weekdayOf(today) + 6) % 7) + 1;

const CONFIDENCE: readonly Confidence[] = ["low", "medium", "high"];
const lowest = (...all: Confidence[]): Confidence => CONFIDENCE.find((level) => all.includes(level)) ?? "high";

type DayFacts = Omit<DayPiece, "start" | "end" | "kind">;
const sure = (role: DayPiece["role"], days: Stretch): DayFacts => ({ role, days, confidence: "high" });
const likely = (role: DayPiece["role"], options: Stretch[], days = options[0]): DayFacts => ({
  role,
  ...(days && { days }),
  options,
  confidence: "medium",
});
const unknown = (question: string): DayFacts => ({ role: "date", confidence: "low", question });

function spoken(day: Day, today: Day): SpokenDate {
  const { year, month, day: dayOfMonth } = partsOf(day);
  const date: SpokenDate = { weekday: weekdayOf(day), day: dayOfMonth, month };
  // "El 5 de marzo" is not clear when it is almost a year away.
  if (Math.abs(day - today) > 180) date.year = year;
  return date;
}

function sayDays({ from, to }: Stretch, today: Day): string {
  if (to - from > 1) return say.stretch(spoken(from, today), spoken(to - 1, today));
  if (from === today) return say.today;
  if (from === today + 1) return say.tomorrow;
  return say.date(spoken(from, today));
}

/** The month that the text names, or the next one with that name that is not over. */
function namedMonth(groups: Groups, today: Day, n = ""): { year: number; month: number } {
  const now = partsOf(today);
  if (groups[`nextMonth${n}`]) return monthAfter(now.year, now.month, 1);
  const name = groups[`month${n}`];
  if (name === undefined) return { year: now.year, month: now.month };
  const month = months.findIndex((names) => names.includes(name)) + 1;
  return { year: isYear(groups[`year${n}`]) ?? (month < now.month ? now.year + 1 : now.year), month };
}

/** A date with a month. Without a year, it is the next one, unless the weekday says that it was the last one. */
function dated(found: string, today: Day, day: number, month: number, year?: number, weekday?: number): DayFacts {
  const now = partsOf(today);
  const valid = month >= 1 && month <= 12 && day >= 1 && day <= 31;
  if (!valid) return unknown(questions.noSuchDate(found));
  const over = month < now.month || (month === now.month && day < now.day);
  const falls = (y: number) => exists({ year: y, month, day }) && weekdayOf(dayOf({ year: y, month, day })) === weekday;
  const wasThisYear = over && weekday !== undefined && falls(now.year) && !falls(now.year + 1);
  const date = { year: year ?? (over && !wasThisYear ? now.year + 1 : now.year), month, day };
  if (!exists(date)) return unknown(questions.noSuchDate(found));
  const days = oneDay(dayOf(date));
  if (weekday !== undefined && weekdayOf(days.from) !== weekday) {
    const question = questions.otherWeekday(spoken(days.from, today));
    return { role: "date", days, confidence: "low", question };
  }
  // On March 10, "el 5 de marzo" is probably the one that just passed.
  const lastOne = { ...date, year: now.year };
  const justPassed = year === undefined && over && !wasThisYear && exists(lastOne) && today - dayOf(lastOne) < 180;
  return justPassed ? likely("date", [days]) : sure("date", days);
}

function weekdayFacts(weekday: number, today: Day, groups: Groups): DayFacts {
  const next = nearest(weekday, today);
  const isToday = weekdayOf(today) === weekday;
  const { last, other, following, plus } = groups;
  const facts = ((): DayFacts => {
    if (last !== undefined) return sure("weekday", oneDay(isToday ? today - 7 : next - 7));
    if (plus !== undefined) return likely("weekday", [oneDay(next + (plus === "ocho" || plus === "8" ? 7 : 14))]);
    if (other !== undefined)
      return { ...likely("weekday", [oneDay(next), oneDay(next + 7)], oneDay(next + 7)), confidence: "low" };
    if (following !== undefined) {
      return sameWeek(next, today) && !isToday
        ? likely("weekday", [oneDay(next), oneDay(next + 7)])
        : sure("weekday", oneDay(next));
    }
    if (!isToday) return sure("weekday", oneDay(next));
    return likely("weekday", [oneDay(today), oneDay(next)], oneDay(groups.near === undefined ? next : today));
  })();
  const ahead = following !== undefined || plus !== undefined || other !== undefined;
  return { ...facts, weekday, ahead };
}

type DayPattern = readonly [pattern: RegExp, read: (groups: Groups, today: Day, found: string) => DayFacts | null];

const weekdayIn = ({ weekday }: Groups) => (weekday === undefined ? undefined : weekdays.indexOf(weekday));

const DAYS: readonly DayPattern[] = [
  // Before the dates, because "el puente del 16 de septiembre" is not only that day.
  [
    wholeWords(
      `(?<!(?<!\\p{L})${anyOf(beforeBridge)}\\s+)(?:(?:el|este)\\s+|(?<=(?<!\\p{L})(?:del|al)\\s+))(?:${NEXT_BEFORE}\\s+)?puente(?:\\s+${NEXT_AFTER})?(?:\\s+del?\\s+(?:(?<day>\\d{1,2})\\s+de\\s+)?(?<month>${MONTH}))?(?!\\s+(?:${anyOf(afterBridge)}|del?)(?!\\p{L}))`,
    ),
    ({ day, month }, today) => {
      const about: { month?: number; day?: number } = {};
      if (month !== undefined) about.month = months.findIndex((names) => names.includes(month)) + 1;
      if (day !== undefined) about.day = Number(day);
      const days = nextLongWeekend(today, about);
      return days ? likely("stretch", [days]) : unknown(questions.longWeekend);
    },
  ],
  [
    /(?<![\d/.-])(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})(?![\d/-]|t\d)/g,
    ({ year, month, day }, today, found) => dated(found, today, Number(day), Number(month), Number(year)),
  ],
  [
    wholeWords(
      `(?:(?:el\\s+)?(?<weekday>${WEEKDAY}),?\\s+)?(?<![\\d/.-])(?<day>\\d{1,2})(?<mark>[/.-])(?<month>\\d{1,2})\\k<mark>(?<year>\\d{4}|\\d{2})(?![/-]?\\d)`,
    ),
    (groups, today, found) =>
      dated(found, today, Number(groups.day), Number(groups.month), isYear(groups.year), weekdayIn(groups)),
  ],
  [
    // Without a year, "5/6" can be a fraction, so it needs a word before.
    wholeWords(
      `(?:(?<weekday>${WEEKDAY}),?\\s+|(?:el|del|al|dia|fecha|hoy|para|l)\\s+)(?<day>\\d{1,2})/(?<month>\\d{1,2})(?![\\d/-]|\\s+(?:de\\s+)?(?:tableta|pastilla|taza|litro|kilo|hora|dosis))`,
    ),
    (groups, today, found) =>
      dated(found, today, Number(groups.day), Number(groups.month), undefined, weekdayIn(groups)),
  ],
  [
    wholeWords(
      `del?\\s+(?:dia\\s+)?(?<first>\\d{1,2})(?:\\s+de\\s+(?<month1>${MONTH}))?\\s+al?\\s+(?:dia\\s+)?(?<last>\\d{1,2})\\s+del?\\s+${monthOf("")}`,
    ),
    (groups, today, found) => {
      const end = namedMonth(groups, today);
      const last = { ...end, day: Number(groups.last) };
      const month = groups.month1 ? months.findIndex((names) => names.includes(groups.month1 ?? "")) + 1 : end.month;
      const first = { year: month > end.month ? end.year - 1 : end.year, month, day: Number(groups.first) };
      if (!exists(first) || !exists(last) || dayOf(first) >= dayOf(last)) return unknown(questions.noSuchDate(found));
      return sure("stretch", { from: dayOf(first), to: dayOf(last) + 1 });
    },
  ],
  [
    wholeWords(
      `${PLACE}(?:(?:el\\s+)?(?<weekday>${WEEKDAY}),?\\s+(?:el\\s+)?|el\\s+(?:dia\\s+)?)?(?<day>\\d{1,2}|primero)(?:o|ro|er|[°º])?\\.?\\s+(?:de\\s+)?(?<month>${MONTH})(?:,?\\s+(?:del?\\s+)?(?<year>\\d{4}))?`,
    ),
    (groups, today, found) => {
      const month = months.findIndex((names) => names.includes(groups.month ?? "")) + 1;
      const day = groups.day === "primero" ? 1 : Number(groups.day);
      return dated(found, today, day, month, isYear(groups.year), weekdayIn(groups));
    },
  ],
  [
    wholeWords("(?:el\\s+dia\\s+de\\s+)?las\\s+elecciones|el\\s+dia\\s+de\\s+la\\s+eleccion"),
    () => unknown(questions.election),
  ],
  [
    wholeWords(`(?:la\\s+)?(?<half>primera|1ra|1a|segunda|2da|2a)\\s+quincena\\s+del?\\s+${monthOf("")}`),
    (groups, today) => {
      const { year, month } = namedMonth(groups, today);
      const middle = dayOf({ year, month, day: 16 });
      const isFirst = /^(?:primera|1)/.test(groups.half ?? "");
      return sure(
        "stretch",
        isFirst ? { from: dayOf({ year, month, day: 1 }), to: middle } : { from: middle, to: endOfMonth(year, month) },
      );
    },
  ],
  [
    wholeWords(
      `(?:la|(?<current>esta))\\s+(?:(?<next>${NEXT_BEFORE}|otra)\\s+)?quincena(?:\\s+(?<after>${NEXT_AFTER})|\\s+del?\\s+${monthOf("")})?`,
    ),
    (groups, today) => {
      const { current, next, after } = groups;
      const { year, month } = partsOf(today);
      if (groups.month !== undefined || groups.nextMonth !== undefined) {
        const named = namedMonth(groups, today);
        return likely("date", [oneDay(dayOf({ ...named, day: 15 })), oneDay(endOfMonth(named.year, named.month) - 1)]);
      }
      const later = monthAfter(year, month, 1);
      const paydays = [
        dayOf({ year, month, day: 15 }),
        endOfMonth(year, month) - 1,
        dayOf({ ...later, day: 15 }),
        endOfMonth(later.year, later.month) - 1,
      ].filter((day) => day >= today);
      if (current !== undefined) return likely("stretch", [{ from: today, to: (paydays[0] ?? today) + 1 }]);
      if (next === undefined && after === undefined) return likely("date", paydays.slice(0, 1).map(oneDay));
      return likely(
        "date",
        paydays
          .filter((day) => day > today)
          .slice(0, 2)
          .map(oneDay),
      );
    },
  ],
  [
    wholeWords(`(?:el\\s+|al?\\s+)?(?<which>${anyOf(Object.keys(monthEnds))})\\s+del?\\s+${monthOf("")}`),
    (groups, today) => {
      const { year, month } = namedMonth(groups, today);
      const to = endOfMonth(year, month);
      const from = to - (monthEnds[groups.which ?? ""] ?? 1);
      return likely("stretch", [{ from: from < today && today < to ? today : from, to }]);
    },
  ],
  [
    wholeWords(`(?:de\\s+)?(?<from>hoy|manana)\\s+en\\s+(?<plus>ocho|8|quince|15)(?:\\s+dias)?`),
    ({ from, plus }, today) =>
      sure("near", oneDay(today + (from === "hoy" ? 0 : 1) + (plus === "ocho" || plus === "8" ? 7 : 14))),
  ],
  [
    wholeWords(`(?:en|dentro\\s+de)\\s+(?<count>${NUMBER})\\s+(?<unit>dias?|semanas?)`),
    ({ count = "", unit }, today) => {
      const number = smallNumbers[count] ?? Number(count);
      if (unit?.startsWith("semana")) return sure("near", oneDay(today + number * 7));
      // "Ocho días" is a week, and "quince días" is two.
      if (number === 8 || number === 15) return likely("near", [oneDay(today + number - 1), oneDay(today + number)]);
      return sure("near", oneDay(today + number));
    },
  ],
  [
    wholeWords(
      `(?:(?:el|(?<current>este))\\s+)?(?:(?<next>${NEXT_BEFORE})\\s+)?(?:fin(?:es)?\\s+de\\s+semana|finde)(?:\\s+(?:(?<after>${NEXT_AFTER})|(?<last>pasado)))?`,
    ),
    ({ next, after, last }, today) => {
      const saturday = mondayOf(today) + 5;
      const weekend = (from: Day): Stretch => ({ from, to: mondayOf(from) + 7 });
      if (last !== undefined) return sure("stretch", weekend(saturday - 7));
      if (next !== undefined || after !== undefined) {
        return today >= saturday
          ? sure("stretch", weekend(saturday + 7))
          : likely("stretch", [weekend(saturday), weekend(saturday + 7)]);
      }
      return today > saturday - 1
        ? likely("stretch", [weekend(today), weekend(saturday + 7)])
        : sure("stretch", weekend(saturday));
    },
  ],
  [
    wholeWords(
      `(?:la|(?<current>esta))\\s+(?:(?<next>${NEXT_BEFORE})\\s+|(?<other>otra)\\s+)?semana(?:\\s+(?<after>${NEXT_AFTER}))?`,
    ),
    ({ current, next, other, after }, today) => {
      const monday = mondayOf(today);
      const following = { from: monday + 7, to: monday + 14 };
      if (current !== undefined) return sure("week", { from: today, to: monday + 7 });
      if (other !== undefined) return likely("week", [following]);
      return next === undefined && after === undefined ? null : sure("week", following);
    },
  ],
  [
    wholeWords(`del\\s+(?<weekday>${WEEKDAY})\\s+al\\s+(?<to>${WEEKDAY})`),
    ({ weekday = "", to = "" }, today) => {
      const from = nearest(weekdays.indexOf(weekday), today);
      return sure("stretch", { from, to: nearest(weekdays.indexOf(to), from) + 1 });
    },
  ],
  [
    // "Jueves 11", but not "jueves 11:00", "jueves 11 am", "jueves 11 y media" or "jueves 5 de la tarde"
    wholeWords(
      `(?:el\\s+)?(?<weekday>${WEEKDAY})\\s+(?<day>\\d{1,2})(?!\\s*(?:[ap]\\.?\\s?m(?!\\p{L})|(?:h|hrs?|horas)(?!\\p{L}))|\\s+(?:${PART_OF_DAY}|del\\s+(?:medio)?dia|a\\s+\\d|y\\s+(?:media|cuarto)(?!\\p{L})))${NOT_HOUR}`,
    ),
    (groups, today, found) => dayAlone(found, today, Number(groups.day), 0, weekdayIn(groups)),
  ],
  [
    wholeWords(
      `(?:(?:el|(?<near>este)|(?<last>pasado|el\\s+pasado)|el\\s+(?<other>otro))\\s+)?(?:(?:el\\s+)?(?<before>${NEXT_BEFORE})\\s+)?(?<weekday>${WEEKDAY})(?:\\s+(?:(?<after>${NEXT_AFTER})|(?<gone>pasado)(?!\\s+manana)|en\\s+(?<plus>ocho|8|quince|15)(?:\\s+dias)?(?!\\s+\\p{L}*\\s*minutos)))?`,
    ),
    (groups, today) =>
      weekdayFacts(weekdayIn(groups) ?? 0, today, {
        ...groups,
        last: groups.last ?? groups.gone,
        following: groups.before ?? groups.after,
      }),
  ],
  [wholeWords(anyOf(ahorita)), (_, today) => nowUntilNight(today, "low", questions.ahorita)],
  [wholeWords(anyOf(laterToday)), (_, today) => nowUntilNight(today, "medium", questions.whatTime)],
  [
    wholeWords(`${anyOf(Object.keys(nearDays))}(?:\\s+mismo)?`),
    (_, today, found) =>
      sure("near", oneDay(today + (nearDays[found.replace(/\s+/g, " ").replace(/ mismo$/, "")] ?? 0))),
  ],
];

const nowUntilNight = (today: Day, confidence: Confidence, question: string): DayFacts => ({
  role: "near",
  days: oneDay(today),
  confidence,
  question,
  fromNow: true,
});

/** "El 15": this month if it is not over, and if not the next one. */
function dayAlone(found: string, today: Day, day: number, offset: number, weekday?: number): DayFacts {
  const now = partsOf(today);
  const { year, month } = monthAfter(now.year, now.month, offset > 0 || day < now.day ? 1 : 0);
  if (day >= 1 && day <= 31 && !exists({ year, month, day })) return unknown(questions.noSuchDay(day, month));
  return dated(found, today, day, month, year, weekday);
}

// "Mañana" is a part of the day in "en la mañana", so the parts go first.
const PART = wholeWords(
  `(?:(?<cue>en|por|a|para)\\s+|de\\s+)?(?:toda\\s+)?(?<which>la|esta)\\s+(?<part>${anyOf(Object.keys(parts))})`,
);
const NOON = wholeWords("(?:al?|en\\s+el|para\\s+el|de|del)\\s+medio\\s?dia");
const EARLY = wholeWords(anyOf(early));
const TOMORROW = wholeWords("(?<!(?<!\\p{L})(?:la|una|esta|cada|otra)\\s+)manana(?:\\s+mismo)?");
const LONE_DAY = wholeWords(
  `(?:(?<sure>(?:el\\s+)?dia|para\\s+el|pa['’]?\\s?l|pa\\s+el)|el)\\s+(?<day>\\d{1,2})(?:\\s+del?\\s+(?:(?<next>${NEXT_BEFORE}\\s+mes|mes\\s+${NEXT_AFTER})|(?<current>(?:este\\s+)?mes)))?(?!\\s+(?:del?|por\\s+ciento)(?!\\p{L}))${NOT_HOUR}`,
);

const TO_HOUR = wholeWords(
  `${ROUGHLY}{0,2}(?:(?:al?|un|faltando)\\s+)?(?<less>cuarto|cinco|diez|veinte|5|10|15|20|25)\\s+para\\s+las?\\s+${clock("")}${NOT_HOUR}`,
);
const HOUR_RANGE = wholeWords(
  // Not "el 11 a las 11", where the first number is a day.
  `(?<!(?<!\\p{L})(?:el|dia)\\s+|[/-])(?<rough>${ROUGHLY}{0,2})(?<lead>(?:de|desde|entre)\\s+)?(?<las1>las?\\s+)?${clock("1")}(?:\\s+(?:a|y|hasta)\\s+|\\s?-\\s?)(?<las2>las?\\s+)?${clock("2")}${NOT_HOUR}`,
);
const HOUR_CUED = wholeWords(
  `(?:${BOUND}|${ROUGHLY}{0,3}(?:a|para|de)\\s+|${ROUGHLY}{1,3})(?<las>las?)\\s+${clock("")}${NOT_HOUR}`,
);
const HOUR_SHOWN = wholeWords(`(?<rough>${ROUGHLY}{0,2})(?<las>las?\\s+)?${clock("")}${NOT_HOUR}`);

/**
 * What can be before "tipo 5" or "17 hrs" for them to be an hour: nothing, another piece of time, or a
 * word from a list. In "diabetes tipo 2" and "ayuno de 14 hrs" there is something else.
 */
const HOUR_CAN_START = new RegExp(
  `(?:^|[\uFFFC.,;:!?¿¡()\n]|(?<!\\p{L})(?:(?:el|dia)\\s+\\d{1,2}|${anyOf(beforeHour)}))[^\\S\\n]*$`,
  "u",
);
/** "14 hrs de ayuno", but not "17 hrs de la tarde", where the part of the day was already taken. */
const IS_DURATION = new RegExp(`^\\s+(?:${anyOf(afterDuration)}|de(?!\\s+\uFFFC))(?!\\p{L})`, "u");
const TYPE = /(?<!\p{L})tipo\s+$/u;

const LESS: Readonly<Record<string, number>> = { cuarto: 15, cinco: 5, diez: 10, veinte: 20 };
const PAST: Readonly<Record<string, number>> = { media: 30, cuarto: 15, diez: 10, veinte: 20 };

function clockFrom(groups: Groups, n = ""): Clock | null {
  const hour = groups[`hour${n}`] ?? "";
  const value = /\d/.test(hour) ? Number(hour) : hourWords.indexOf(hour);
  if (value > 23) return null;
  const at: Clock = { hour: value, minute: Number(groups[`minute${n}`] ?? PAST[groups[`past${n}`] ?? ""] ?? 0) };
  if (groups[`am${n}`]) at.half = "am";
  if (groups[`pm${n}`]) at.half = "pm";
  return at;
}

/** "A la 3" is not an hour, and "a las 1" is not either. */
const agrees = (las: string | undefined, { hour }: Clock) =>
  las === undefined || (las.trim() === "la") === (hour === 1);

function findPieces(source: string, today: Day): Piece[] {
  const whole = fold(source);
  let text = whole;
  const pieces: Piece[] = [];
  const take = (pattern: RegExp, read: (groups: Groups, span: Span, found: string) => boolean) => {
    // Put together once at the end, because a long message can have thousands of them.
    let left = "";
    let from = 0;
    for (const match of text.matchAll(pattern)) {
      const span = { start: match.index, end: match.index + match[0].length };
      if (!read(match.groups ?? {}, span, match[0])) continue;
      left += text.slice(from, span.start) + "\uFFFC".repeat(match[0].length);
      from = span.end;
    }
    text = left + text.slice(from);
  };

  for (const pattern of HIDDEN) take(pattern, () => true);
  for (const [pattern, read] of DAYS) {
    take(pattern, (groups, span, found) => {
      const facts = read(groups, today, found);
      if (!facts) return false;
      const piece: DayPiece = { kind: "day", ...span, ...facts };
      // The question shows the words as the person wrote them.
      if (!facts.days && facts.question) {
        piece.question = facts.question.replace(`«${found}»`, `«${source.slice(span.start, span.end)}»`);
      }
      pieces.push(piece);
      return true;
    });
  }
  take(PART, ({ cue, which, part = "" }, span) => {
    // "Está tarde" is not "esta tarde".
    if (/está/i.test(source.slice(span.start, span.end))) return false;
    const name = parts[part];
    if (!name) return false;
    pieces.push({
      kind: "part",
      ...span,
      part: name,
      alone: cue !== undefined || which === "esta",
      today: which === "esta",
    });
    return true;
  });
  const partPiece = (part: PartName, alone: boolean) => (_: Groups, span: Span) => {
    pieces.push({ kind: "part", ...span, part, alone, today: false });
    return true;
  };
  take(NOON, partPiece("mediodia", true));
  take(EARLY, partPiece("temprano", false));
  take(TOMORROW, (_, span) => {
    pieces.push({ kind: "day", ...span, ...sure("near", oneDay(today + 1)) });
    return true;
  });

  const hourPiece = (span: Span, piece: Omit<HourPiece, "start" | "end" | "kind">) => {
    pieces.push({ kind: "hour", ...span, ...piece });
    return true;
  };
  const canStart = ({ start }: Span) => HOUR_CAN_START.test(text.slice(Math.max(0, start - 40), start));
  /** "Tipo 1 y 2" is of a diabetes, and not from 1 to 2, unless it is where an hour can be. */
  const isKind = (rough: string | undefined, span: Span) => TYPE.test(rough ?? "") && !canStart(span);
  take(TO_HOUR, (groups, span) => {
    const at = clockFrom(groups);
    if (!at || at.hour === 0) return false;
    const less = LESS[groups.less ?? ""] ?? Number(groups.less);
    const hour = at.hour === 1 ? 12 : at.hour - 1;
    return hourPiece(span, { at: { ...at, hour, minute: 60 - less }, weak: false });
  });
  take(HOUR_RANGE, (groups, span) => {
    const [at, until] = [clockFrom(groups, "1"), clockFrom(groups, "2")];
    if (!at || !until || !agrees(groups.las1, at) || !agrees(groups.las2, until)) return false;
    const certain = [groups.las1, groups.las2, groups.minute1, groups.minute2, at.half, until.half].some(Boolean);
    if (!certain && isKind(groups.rough, span)) return false;
    return hourPiece(span, { at, until, weak: !certain });
  });
  take(HOUR_CUED, (groups, span) => {
    const at = clockFrom(groups);
    if (!at || !agrees(groups.las, at)) return false;
    const bound = groups.before ? "before" : groups.after ? "after" : undefined;
    return hourPiece(span, { at, weak: false, ...(bound && { bound }) });
  });
  take(HOUR_SHOWN, (groups, span) => {
    const at = clockFrom(groups);
    if (!at || !agrees(groups.las, at)) return false;
    const shown = groups.minute !== undefined || at.half !== undefined;
    if (shown || new RegExp(`^\\s+${PART_OF_DAY}`).test(whole.slice(span.end, span.end + 20))) {
      return hourPiece(span, { at, weak: false });
    }
    if (!canStart(span)) return false;
    // "17 hrs" is an hour. "9 hrs" can also be how long, so it is asked.
    if (groups.hrs !== undefined) {
      if (at.hour <= 12 || IS_DURATION.test(text.slice(span.end, span.end + 20))) return false;
      return hourPiece(span, { at, weak: groups.hrs === "horas" });
    }
    // "Tipo 5" needs a day or a part of the day, because alone it can be a kind of anything.
    return TYPE.test(groups.rough ?? "") && at.hour >= 1 && at.hour <= 12 && hourPiece(span, { at, weak: true });
  });
  take(LONE_DAY, (groups, span, found) => {
    const facts = dayAlone(found, today, Number(groups.day), groups.next ? 1 : 0);
    const certain = groups.sure !== undefined || groups.next !== undefined || groups.current !== undefined;
    if (Number(groups.day) < 1 || Number(groups.day) > 31) return false;
    pieces.push({ kind: "day", ...span, ...facts, bare: !certain });
    return true;
  });
  return pieces.sort((a, b) => a.start - b.start);
}

const GLUE_WORDS = "del?|el|en|por|como|pero|mismo";
const GLUE = new RegExp(`^(?:[\\s,]|(?<!\\p{L})(?:${GLUE_WORDS})(?!\\p{L}))*$`, "u");
/** "El jueves puedo a las 5" */
const VERB = new RegExp(`^(?:[\\s,]|(?<!\\p{L})(?:${GLUE_WORDS}|${anyOf(betweenDayAndHour)})(?!\\p{L}))*$`, "u");

const OR = /^\s*(?:,|,?\s+[ouy])\s+(?:el\s+)?$/;
const isWeekday = (piece: Piece) => piece.kind === "day" && piece.role === "weekday";

const partsMeet = (a: PartName, b: PartName) => {
  const [first, second] = [partHours[a], partHours[b]];
  return Math.max(first[0], second[0]) < Math.min(first[1], second[1]);
};

/** If this piece says something more about the same time, and not another time. */
function fits(group: readonly Piece[], piece: Piece): boolean {
  const same = group.filter(({ kind }) => kind === piece.kind);
  if (same.length === 0) return true;
  const [other] = same;
  if (same.length > 1 || !other) return false;
  if (other.kind === "part" && piece.kind === "part") return partsMeet(other.part, piece.part);
  if (other.kind !== "day" || piece.kind !== "day" || !other.days || !piece.days) return false;
  const roles = [other.role, piece.role];
  if (roles.includes("stretch")) return false;
  // "Mañana jueves", "el jueves de la próxima semana", "mañana 10 de marzo"
  return roles.filter((role) => role === "weekday").length === 1 || (roles.includes("near") && roles.includes("date"));
}

function joinPieces(text: string, pieces: readonly Piece[]): Piece[][] {
  const groups: Piece[][] = [];
  let denied: ReadonlySet<Piece | undefined> | undefined;
  /** In "no puedo el jueves, puedo a las 5", the hour is not of that Thursday. */
  const isDenied = (piece: Piece) => {
    const times = () => pieces.map(({ start, end, kind }) => ({ start, end, hasDay: kind === "day" }));
    denied ??= new Set([...findDenied(text, times())].map((index) => pieces[index]));
    return denied.has(piece);
  };
  /** Only a day with its hour or its part of the day, and in "a las 5 puedo, el jueves no" the comma splits them. */
  const joinsByVerb = (group: readonly Piece[], piece: Piece, between: string) => {
    if (!VERB.test(between)) return false;
    const days = [...group, piece].filter(({ kind }) => kind === "day");
    const hasItsDay = piece.kind === "day" ? days.length === 1 && !between.includes(",") : days.length > 0;
    if (!hasItsDay || (piece.kind === "part" && group.some(({ kind }) => kind !== "day"))) return false;
    // "Hasta el jueves puedo a las 5" is many days.
    const isBound = days.some(({ start }) => DAY_BOUND.test(text.slice(Math.max(0, start - 30), start)));
    return !isBound && !days.some(isDenied);
  };
  for (const piece of pieces) {
    const group = groups.at(-1);
    const last = group?.at(-1);
    const between = text.slice(last?.end ?? 0, piece.start);
    if (group && fits(group, piece) && (GLUE.test(between) || joinsByVerb(group, piece, between))) group.push(piece);
    else groups.push([piece]);
  }
  // In "el jueves o viernes de la próxima semana", the week is for both.
  for (let index = groups.length - 1; index > 0; index--) {
    const [group = [], earlier = []] = [groups[index], groups[index - 1]];
    const week = group.filter((piece) => piece.kind === "day").find(({ role }) => role === "week");
    const days = earlier.filter((piece) => piece.kind === "day");
    if (!week || !group.some(isWeekday) || days.length !== 1 || !days.some(isWeekday)) continue;
    if (OR.test(text.slice(earlier.at(-1)?.end, group[0]?.start))) earlier.unshift({ ...week, borrowed: true });
  }
  return groups;
}

/** The day of a group with one or two pieces about it: "el jueves de la próxima semana", "mañana jueves". */
function dayOfGroup(pieces: readonly DayPiece[], today: Day): DayPiece | undefined {
  const [first, second] = pieces;
  if (!first || !second) return first;
  if (first.role !== "weekday" && second.role !== "weekday") {
    if (!first.days || !second.days || first.days.from === second.days.from) return second;
    return {
      ...first,
      confidence: "low",
      question: questions.wouldItBe([sayDays(first.days, today), sayDays(second.days, today)], []),
    };
  }
  const [weekday, other] = first.role === "weekday" ? [first, second] : [second, first];
  const { weekday: name = 0 } = weekday;
  if (!other.days) return other;
  if (other.role === "week") {
    const day = mondayOf(other.days.from) + ((name + 6) % 7);
    const { options: _, ...rest } = other;
    return { ...rest, role: "date", days: oneDay(day), ...(other.options && { options: [oneDay(day)] }) };
  }
  if (weekdayOf(other.days.from) === name) return other;
  return { ...other, confidence: "low", question: questions.otherWeekday(spoken(other.days.from, today)) };
}

const NOON_MINUTE = 12 * 60;
const MIDNIGHT = 24 * 60;

/** Every minute of the day that an hour can be. "Las 12" is noon, or the end of the day. */
function candidates({ hour, minute, half }: Clock): number[] {
  if (hour === 0 || hour > 12) return [hour * 60 + minute];
  const morning = (hour % 12) * 60 + minute;
  if (half === "am") return [morning];
  if (half === "pm") return [morning + NOON_MINUTE];
  return hour === 12 ? [NOON_MINUTE + minute, MIDNIGHT + minute] : [morning, morning + NOON_MINUTE];
}

type Minutes = { from: number; to: number; certain: boolean };

/** Which of the candidates it is, from the part of the day, from what is left of today, or from custom. */
function chooseMinute(
  at: Clock,
  part: PartName | undefined,
  after: number | undefined,
): { minute: number; certain: boolean } {
  const all = candidates(at);
  const [early = 0, late = early] = all;
  if (all.length === 1) return { minute: early, certain: true };
  if (part === "madrugada") return { minute: at.hour === 12 ? at.minute : early, certain: true };
  if (part === "manana" || part === "temprano") return { minute: early, certain: true };
  if (part === "tarde" || part === "mediodia") return { minute: at.hour === 12 ? early : late, certain: true };
  // "Las 3 de la noche" is before dawn, and "las 12 de la noche" is where the day ends.
  if (part === "noche") return { minute: at.hour < 6 ? early : late, certain: at.hour !== 12 };
  if (at.hour === 12) return { minute: early, certain: true };
  const left = all.filter((minute) => after !== undefined && minute >= after);
  if (left.length === 1 && left[0] !== undefined) return { minute: left[0], certain: true };
  return { minute: at.hour >= 7 ? early : late, certain: false };
}

function minutesOf({ at, until }: HourPiece, part: PartName | undefined, after: number | undefined): Minutes {
  if (!until) {
    const { minute, certain } = chooseMinute(at, part, after);
    return { from: minute, to: minute + 1, certain };
  }
  if (part !== undefined || until.half !== undefined) {
    // In "de 10 a 2 de la tarde", the afternoon is only for the 2.
    const end = chooseMinute(until, part, after).minute;
    const from = candidates(at).findLast((minute) => minute < end);
    return { from: from ?? end - 1, to: end, certain: from !== undefined };
  }
  const { minute: from, certain } = chooseMinute(at, undefined, undefined);
  const to = candidates(until).find((minute) => minute > from);
  if (to === undefined) return { from, to: from + 1, certain: false };
  // "Hoy de 8 a 10", said at noon, is tonight.
  const later = [from + NOON_MINUTE, to + NOON_MINUTE] as const;
  if (after !== undefined && to <= after && later[1] <= MIDNIGHT)
    return { from: later[0], to: later[1], certain: true };
  return { from, to, certain };
}

/**
 * The same hour in the other half of the day, when nothing says which half it is. Before dawn is not
 * offered: "a las 5" is never at 5 in the morning unless the person says so.
 */
function otherHalf({ at, until }: HourPiece, part: PartName | undefined, { from, to }: Minutes): Minutes | undefined {
  const isOpen = (clock: Clock) => clock.half === undefined && clock.hour >= 1 && clock.hour <= 12;
  if (part !== undefined || !isOpen(at) || (until && !isOpen(until))) return undefined;
  const shift = from < NOON_MINUTE ? NOON_MINUTE : -NOON_MINUTE;
  const other = { from: from + shift, to: to + shift, certain: false };
  return other.from >= partHours.madrugada[1] * 60 && other.to <= MIDNIGHT ? other : undefined;
}

const DAY_BOUND =
  /(?<!\p{L})(?:(?<before>antes\s+del?)|(?<until>hasta)|(?<by>a\s+mas\s+tardar)|(?<after>despues\s+del?)|(?<from>a\s+partir\s+del?)|(?<since>desde))\s+(?:el\s+)?$/u;

/** For "desde": the same day that already passed, when the text can also mean that one. */
function lastOneBefore({ role, confidence, ahead }: DayPiece, day: Day, today: Day): Day | undefined {
  if (role === "weekday" && day > today && !ahead) return nearest(weekdayOf(day), today - 7);
  const { year, ...rest } = partsOf(day);
  return role === "date" && confidence === "medium" ? dayOf({ ...rest, year: year - 1 }) : undefined;
}

/** What a question can call it, if the days say it well. If not, it repeats what the person wrote. */
type Subject = { days: string[]; details: string[] };
type GroupReading = {
  time: TimeReading;
  hasDay: boolean;
  subject?: Subject;
  /** It has no hour, and what to ask if a number that nobody read comes after it. */
  withoutHour?: string;
};

function readGroup(folded: string, pieces: readonly Piece[], now: LocalNow): GroupReading | null {
  const { today } = now;
  const written = pieces.filter((piece) => piece.kind !== "day" || !piece.borrowed);
  let start = written[0]?.start ?? 0;
  const end = written.at(-1)?.end ?? 0;
  const day = dayOfGroup(
    pieces.filter((piece) => piece.kind === "day"),
    today,
  );
  const partPieces = pieces.filter((piece) => piece.kind === "part");
  const hour = pieces.find((piece) => piece.kind === "hour");
  if (!day && !hour && !partPieces.some(({ alone }) => alone)) return null;
  if (!day && hour?.weak && partPieces.length === 0) return null;
  if (day && !day.days) {
    const clarify = day.question && { clarify: day.question };
    return { time: { start, end, from: null, to: null, confidence: "low", ...clarify }, hasDay: true };
  }

  // The part that says the most: "temprano" in "temprano en la mañana".
  const part = partPieces
    .map((piece) => piece.part)
    .sort((a, b) => partHours[a][1] - partHours[a][0] - (partHours[b][1] - partHours[b][0]))[0];
  const saysToday = day?.days?.from === today || partPieces.some((piece) => piece.today);
  const after = saysToday ? now.minute : undefined;
  const minutes = hour && minutesOf(hour, part, after);
  const window = minutes ?? (part && { from: partHours[part][0] * 60, to: partHours[part][1] * 60, certain: true });

  // With no day it is today, or tomorrow if that already passed.
  const passed = window !== undefined && (minutes ? window.from : window.to) <= now.minute;
  const days = day?.days ?? oneDay(saysToday || !passed ? today : today + 1);
  const impliedDay = !day && !saysToday;
  const sayMinutes = ({ from, to }: Minutes) => {
    if (hour?.until) return say.between(from, to);
    return hour?.bound ? say[hour.bound](from) : say.at(from);
  };
  const options = day?.options ?? [days];
  const details = minutes ? [sayMinutes(minutes)] : part ? [say.part[part]] : [];
  const ask = () => {
    if (!hour || !minutes) {
      return questions.wouldItBe(
        options.map((option) => sayDays(option, today)),
        details,
      );
    }
    const other = otherHalf(hour, part, minutes);
    const hours = other ? [minutes, other] : [minutes];
    // With no day, each hour is the next time that it comes. With one, only what is left of today.
    const choices = impliedDay
      ? hours.map((each) => ({ day: each.from > now.minute ? today : today + 1, hours: [each] }))
      : options.map(({ from }) => ({
          day: from,
          hours: hours.filter((each) => from !== today || each.from >= now.minute),
        }));
    const [first, second] = choices;
    const joined = impliedDay && first?.day === second?.day ? [{ day: days.from, hours }] : choices;
    const left = joined.filter((choice) => choice.hours.length > 0);
    if (left.length === 0) return questions.hourPassed;
    return questions.whichHour(
      left.map((choice) => ({ day: sayDays(oneDay(choice.day), today), hours: choice.hours.map(sayMinutes) })),
    );
  };
  // In "el jueves no puedo en la mañana", nobody said that the morning is the one of today.
  let subject: Subject | undefined = {
    days: impliedDay ? [] : options.map((option) => sayDays(option, today)),
    details,
  };
  const reading = (from: string | null, to: string | null, confidence: Confidence, clarify: string): GroupReading => ({
    time: { start, end, from, to, confidence, ...(confidence !== "high" && { clarify }) },
    hasDay: day !== undefined,
    ...(subject && { subject }),
    ...(day && !hour && { withoutHour: days.to - days.from > 1 ? questions.whatDay : questions.whatTime }),
  });

  if (day?.question || (days.to - days.from > 1 && window)) subject = undefined;
  if (days.to - days.from > 1 && window) {
    return reading(
      localTime(days.from),
      localTime(days.to),
      lowest("medium", day?.confidence ?? "high"),
      questions.whatDay,
    );
  }

  let confidence = lowest(day?.confidence ?? "high", impliedDay || window?.certain === false ? "medium" : "high");
  // The hour of "al rato a las 5" says what was missing.
  if (window?.certain && day?.fromNow) confidence = "high";
  let question = day?.question;
  if (day?.fromNow && window) question = undefined;
  if (day?.bare && !window && confidence === "high") confidence = "low";
  question ??= ask();
  if (minutes?.from === MIDNIGHT && !hour?.until) {
    confidence = lowest("medium", confidence);
    subject = undefined;
    question = questions.midnight(spoken(days.from, today), spoken(days.from + 1, today));
  }

  const from = window ? localTime(days.from, window.from) : localTime(days.from, day?.fromNow ? now.minute : 0);
  const to = window ? localTime(days.from, window.to) : localTime(days.to);
  if (hour?.bound === "before") {
    return reading(localTime(days.from, part ? partHours[part][0] * 60 : 0), from, confidence, question);
  }
  if (hour?.bound === "after") {
    const close = part && partHours[part][1] * 60 > (minutes?.from ?? 0) ? partHours[part][1] * 60 : MIDNIGHT;
    return reading(from, localTime(days.from, close), confidence, question);
  }

  const bound = day && DAY_BOUND.exec(folded.slice(Math.max(0, start - 30), start));
  if (day && bound?.groups) {
    subject = undefined;
    start = Math.max(0, start - 30) + bound.index;
    const current = localTime(today, now.minute);
    if (bound.groups.before) return reading(current < from ? current : null, from, confidence, question);
    if (bound.groups.after) return reading(to, null, confidence, question);
    if (bound.groups.from) return reading(from, null, confidence, question);
    if (bound.groups.since) {
      // "Me duele desde el lunes" is the last one, and "tengo cita desde el lunes" can be the next one.
      const last = lastOneBefore(day, days.from, today);
      if (last === undefined) return reading(from, null, confidence, question);
      const since = questions.since(sayDays(oneDay(last), today), sayDays(days, today));
      return reading(localTime(last, window?.from ?? 0), null, "low", since);
    }
    if (bound.groups.by) return reading(current < to ? current : null, to, confidence, question);
    const until = confidence === "high" ? questions.until(sayDays(days, today)) : question;
    return reading(current < to ? current : null, to, lowest("medium", confidence), until);
  }
  return reading(from, to, confidence, question);
}

/** After a day, a number that can be its hour, even if nobody knows how to read it: "mañana 5". */
const NUMBER_LEFT = new RegExp(
  `^(?:[^\\S\\n]|,|(?<!\\p{L})(?:${anyOf([...roughly, ...beforeHour, "sobre", "hacia", "casi", "desde", "entre"])}|del?|el|en|por|al?|las?|[ouy])(?!\\p{L})){1,20}(?<![\\p{L}\\p{N}])(?:\\d{1,4}(?:[.:-]\\d{1,2})?|${anyOf(hourWords.slice(2))})(?:\\s?hr?s?)?(?![\\p{L}\\p{N}/]|[.:-]\\d|\\s*%|\\s+${anyOf(countedThings)}(?!\\p{L}))`,
  "u",
);

/** Lowers a day that is followed by a number that no other time has, and asks for the hour. */
function askForHour(folded: string, readings: readonly GroupReading[], today: Day): GroupReading[] {
  return readings.map((reading, index) => {
    const { time, withoutHour } = reading;
    const { end, from } = time;
    // What already passed has no hour to ask for: "desde ayer 38 de fiebre".
    const passed = from !== null && from < localTime(today);
    if (withoutHour === undefined || time.confidence !== "high" || passed) return reading;
    const next = readings[index + 1]?.time.start ?? folded.length;
    if (!NUMBER_LEFT.test(folded.slice(end, Math.min(next, end + 80)))) return reading;
    return { ...reading, time: { ...time, confidence: "medium", clarify: withoutHour } };
  });
}

/** Every time in a text, in its order. The positions are the ones of `text`. */
export function findTimes(text: string, now: LocalNow): TimeReading[] {
  const folded = fold(text);
  const groups = joinPieces(folded, findPieces(text, now.today));
  const readings = askForHour(
    folded,
    groups.flatMap((group) => readGroup(folded, group, now) ?? []),
    now.today,
  );
  const denied = findDenied(
    folded,
    readings.map(({ time, hasDay }) => ({ start: time.start, end: time.end, hasDay })),
  );
  return readings.map(({ time, subject }, index) => {
    // A date that does not exist already has its question.
    if (!denied.has(index) || (time.from === null && time.to === null)) return time;
    const { days, details } = subject ?? { days: [questions.quoted(text.slice(time.start, time.end))], details: [] };
    return { ...time, confidence: "low", clarify: questions.ruledOut(days, details) };
  });
}
