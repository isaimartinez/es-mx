import { beforeShortDate, hourWords, months, numberWords, weekdays } from "../data/dates.ts";
import { knownNames, shortTitles } from "../data/names.ts";
import { canExist, exists } from "../understand/calendar.ts";
import type { Match, Rule } from "./engine.ts";
import { europeanNumbers, europeanToMexican, mentionsDollars, shortDate } from "./formats.ts";
import { anyOf, compose, fold, wholeWords } from "./text.ts";

/** What the app knows, as plain data. The names of the keys count too, such as `{ jueves: ["10:00"] }`. */
export type Facts = string | number | boolean | null | undefined | readonly Facts[] | { readonly [key: string]: Facts };

type Span = { start: number; end: number };
export type DateMention = Span & {
  weekday?: number;
  day?: number;
  month?: number;
  year?: number;
  /** Written as a date, and no calendar has it. */
  impossible?: true;
};
/** `minutes` are the times of the day it can be: "4:30" is 4:30 or 16:30, and "4:30 pm" only 16:30. */
type TimeMention = Span & { hour: number; minutes: number[]; inWords: boolean };
/** A date with its time, as in "2027-03-11T10:00". */
type Moment = { date: DateMention; minutes: number[] };
type NumberMention = Span & { value: string; isMoney: boolean };
type Mentions = { dates: DateMention[]; times: TimeMention[]; numbers: NumberMention[] };

export type Known = {
  dates: DateMention[];
  /** Only the ones written together. "El jueves 11, de 9 a 14" does not say which hour is of which day. */
  moments: Moment[];
  weekdays: Set<number>;
  times: Set<number>;
  numbers: Set<string>;
  words: Set<string>;
  dollars: boolean;
};

// Ported from Sinred, evals/check.ts at 596dd7d (MIT, same owner): the "1." that starts a line
// counts the items of a list. It is not a figure the reply claims.
const withoutListNumbers = (text: string) =>
  text.replace(/^[\s*_]*\d{1,2}[.)](?=[\s*_])/gm, (found) => found.replace(/[^\n]/g, " "));

/** Ported from Sinred too: "1,392.00" is the same amount as "1392". */
const canonical = (number: string) => {
  const value = Number(number.replaceAll(",", ""));
  return Number.isNaN(value) ? number : String(value);
};

const WEEKDAY = `(?<weekday>${anyOf(weekdays)})s?`;
const MONTH = `(?<month>${anyOf(months.flat())})`;
const YEAR = "(?<year>\\d{4})";
const PERIOD =
  "(?<period>a\\.?\\s?m(?![a-z])\\.?|p\\.?\\s?m(?![a-z])\\.?|de la (?:manana|tarde|noche|madrugada)|del (?:mediodia|dia))";

const ISO =
  /(?<!\d)(?<year>\d{4})-(?<month>\d{2})-(?<day>\d{2})(?:[t ](?<hour>\d{2}):(?<minute>\d{2})[\d:.]*(?:z|[+-]\d{2}:?\d{2})?)?(?!\d)/g;
const NUMERIC_DATE =
  /(?<![\d/.-])(?<day>\d{1,2})(?<separator>[/-])(?<month>\d{1,2})\k<separator>(?<year>\d{4}|\d{2})(?![\d/-])/g;
const SHORT_DATE = shortDate(fold);
// "jueves 11 de marzo de 2027", "11 mar", "1° de mayo", "primero de mayo"
const DAY_MONTH = wholeWords(
  `(?:${WEEKDAY},?\\s+(?:el\\s+)?)?(?<day>\\d{1,2}|primero)(?:o|ro|er|[°º])?\\.?\\s+(?:de\\s+)?${MONTH}(?:,?\\s+(?:del?\\s+)?${YEAR})?`,
);
const MONTH_DAY = wholeWords(`${MONTH}\\s+(?<day>\\d{1,2})(?!\\d|:|\\s+de)(?:,?\\s+${YEAR})?`);
// "jueves 11", but not "jueves 11:00" or "jueves 11 am"
const WEEKDAY_DAY = wholeWords(`${WEEKDAY}\\s+(?<day>\\d{1,2})(?!\\d|[:/]|\\s*(?:${PERIOD}|h(?:rs?|oras)?(?![a-z])))`);
const WEEKDAY_ALONE = wholeWords(`(?<!santo\\s)${WEEKDAY}`);
const WEEKDAY_RANGE = wholeWords(`(?<from>${anyOf(weekdays)})\\s+a\\s+(?<to>${anyOf(weekdays)})`);

const PHONE = /(?<![\d.,:/$-])\+?\(?\d{1,4}\)?(?:[ -]\(?\d{2,4}\)?){2,5}(?![\d:/]|[.,]\d)/g;
const TIME = wholeWords(
  `(?<cue>las?\\s+)?(?<shown>(?<hour>\\d{1,2}|${anyOf(hourWords.slice(1))})(?::(?<minute>[0-5]\\d)(?::[0-5]\\d)?|\\s+y\\s+(?<part>media|cuarto))?)(?!\\d|[.,:/]\\d)(?:\\s*(?:${PERIOD}|(?<clock>h(?:rs?|oras)?(?![a-z])\\.?)))?`,
);
// Not the digits of a name, such as "B12" or "COVID-19".
const NUMBER = /(?<![\p{L}\d]|\p{L}-)\d+(?:[.,]\d+)*(?:\/\d+)?/gu;

type Groups = Record<string, string | undefined>;
type Shape = "digits" | "short" | "words" | "month-first";

const AFTER_DATE_WORD = new RegExp(`(?<!\\p{L})${anyOf(beforeShortDate.map(fold))}\\s+$`, "u");
/** "$30 de abril" and "10:31 de abril" have a figure that is not the day. */
const AFTER_FIGURE = /(?:\$\s?|\d[:.,])$/;

/** "29 de febrero, 1500 pesos" has no year. */
const likelyYear = (year: number | undefined) => (year !== undefined && year >= 1900 && year < 2100 ? year : undefined);

/** Whether it is written as a date, and not as something else that looks like one, and does not exist. */
function isImpossible(
  { weekday, day, month, year }: DateMention,
  shape: Shape,
  before: string,
  found: string,
): boolean {
  if (!day || !month || canExist({ day, month, year: likelyYear(year) })) return false;
  // "En abril 31 pacientes" says how many.
  if (shape === "month-first") return day <= 31 && likelyYear(year) !== undefined;
  if (shape === "words") {
    return !AFTER_FIGURE.test(before) && (day <= 31 || weekday !== undefined || AFTER_DATE_WORD.test(before));
  }
  const inRange = day <= 31 && month <= 12;
  // "7/64" can be a measure, and "31-04-55" a phone.
  return shape === "short" ? inRange : /\d{4}/.test(found) || (inRange && !found.includes("-"));
}

function minutesOf(hour: number, minute: number, period: string | undefined): number[] {
  const at = (h: number) => h * 60 + minute;
  if (hour > 12 || hour === 0) return [at(hour % 24)];
  const morning = hour % 12;
  if (period === undefined) return [at(morning), at(morning + 12)];
  if (/^a|manana|madrugada/.test(period)) return [at(morning)];
  if (period.includes("noche") && hour === 12) return [at(0)];
  return [at(morning + 12)];
}

/** Every date, time and number in a text. What one pattern takes, the next one does not see. */
export function read(source: string): Mentions {
  let text = fold(source);
  const dates: DateMention[] = [];
  const times: TimeMention[] = [];
  const numbers: NumberMention[] = [];

  const take = (pattern: RegExp, use: (groups: Groups, span: Span, found: string) => boolean) => {
    for (const match of [...text.matchAll(pattern)]) {
      const end = match.index + match[0].length;
      if (!use(match.groups ?? {}, { start: match.index, end }, match[0])) continue;
      text = text.slice(0, match.index) + "\uFFFC".repeat(match[0].length) + text.slice(end);
    }
  };

  const date = (shape: Shape) => (groups: Groups, span: Span, found: string) => {
    const { weekday, day, month, year } = groups;
    const mention: DateMention = { ...span };
    if (weekday !== undefined) mention.weekday = weekdays.indexOf(weekday);
    if (day !== undefined) mention.day = day === "primero" ? 1 : Number(day);
    if (month !== undefined) {
      mention.month = /\d/.test(month) ? Number(month) : months.findIndex((names) => names.includes(month)) + 1;
    }
    if (year !== undefined) mention.year = Number(year.length === 2 ? `20${year}` : year);
    // Month first is a mistake that another rule reports. Here it is still the same date.
    if ((mention.month ?? 0) > 12) [mention.day, mention.month] = [mention.month ?? 0, mention.day ?? 0];
    if (isImpossible(mention, shape, text.slice(0, span.start), found)) mention.impossible = true;
    else if ((mention.month ?? 1) > 12 || (mention.day ?? 1) > 31) return false;
    dates.push(mention);
    return true;
  };

  take(ISO, (groups, span, found) => {
    if (!date("digits")(groups, span, found)) return false;
    const { hour, minute } = groups;
    if (hour !== undefined) {
      times.push({ ...span, hour: Number(hour), minutes: [Number(hour) * 60 + Number(minute)], inWords: false });
    }
    return true;
  });
  take(NUMERIC_DATE, date("digits"));
  take(SHORT_DATE, date("short"));
  take(DAY_MONTH, date("words"));
  take(MONTH_DAY, date("month-first"));
  // Without a month, any day can exist.
  for (const pattern of [WEEKDAY_DAY, WEEKDAY_ALONE]) take(pattern, date("words"));

  take(PHONE, (_, span, found) => {
    const digits = found.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 13) return false;
    numbers.push({ ...span, value: digits.slice(-10), isMoney: false });
    return true;
  });

  for (const { start, end, found } of europeanNumbers(text)) {
    numbers.push({ start, end, value: canonical(europeanToMexican(found)), isMoney: true });
    text = text.slice(0, start) + "\uFFFC".repeat(found.length) + text.slice(end);
  }

  take(TIME, ({ cue = "", shown = "", hour = "", minute, part, period }, { start }) => {
    const inWords = !/\d/.test(hour);
    // "3 horas" and "dos citas" are not times. "A las 3" and "3 pm" are.
    if (cue === "" && (inWords || (minute === undefined && period === undefined))) return false;
    const value = inWords ? hourWords.indexOf(hour) : Number(hour);
    if (value > 24) return false;
    const past = part === "media" ? 30 : part === "cuarto" ? 15 : Number(minute ?? 0);
    const from = start + cue.length;
    times.push({
      start: from,
      end: from + shown.length,
      hour: value,
      minutes: minutesOf(value, past, period),
      inWords,
    });
    return true;
  });

  text = text.replace(/(?<!\d)24\/7(?!\d)/g, "\uFFFC\uFFFC\uFFFC\uFFFC");
  take(NUMBER, (_, span, found) => {
    const value = canonical(found);
    const isMoney = /\$\s?$/.test(text.slice(0, span.start));
    numbers.push({ ...span, value: /^\d{11,13}$/.test(value) ? value.slice(-10) : value, isMoney });
    return true;
  });
  return { dates, times, numbers };
}

function flatten(facts: Facts): string[] {
  if (facts === null || facts === undefined || typeof facts === "boolean") return [];
  if (typeof facts !== "object") return [String(facts)];
  return Object.entries(facts).flatMap(([key, value]) => [...(Array.isArray(facts) ? [] : [key]), ...flatten(value)]);
}

export function readKnown(facts: Facts, input = ""): Known {
  const text = compose([...flatten(facts), input].join("\n")).text;
  const folded = fold(text);
  const { dates, times, numbers } = read(text);
  const known: Known = {
    dates,
    moments: times.flatMap(({ start, minutes }) => {
      const date = dates.find((other) => other.start === start);
      return date ? [{ date, minutes }] : [];
    }),
    weekdays: new Set(),
    times: new Set(times.flatMap(({ minutes }) => minutes)),
    numbers: new Set(numbers.map(({ value }) => value)),
    words: new Set(folded.match(/[\p{L}\p{N}]+/gu) ?? []),
    dollars: mentionsDollars(text),
  };

  for (const { weekday, day, month, year } of dates) {
    if (weekday !== undefined) known.weekdays.add(weekday);
    // In UTC on both sides, so the time zone of the computer cannot move the day.
    if (day && month && year && exists({ day, month, year }))
      known.weekdays.add(new Date(Date.UTC(year, month - 1, day)).getUTCDay());
    for (const number of [day, year]) if (number !== undefined) known.numbers.add(String(number));
  }
  for (const { groups = {} } of folded.matchAll(WEEKDAY_RANGE)) {
    const to = weekdays.indexOf(groups.to ?? "");
    for (let day = weekdays.indexOf(groups.from ?? ""); day !== to; day = (day + 1) % 7) known.weekdays.add(day);
  }
  for (const word of known.words) {
    const value = numberWords[word];
    if (value !== undefined) known.numbers.add(String(value));
  }
  return known;
}

function knowsTime(known: Known, { hour, minutes }: TimeMention): boolean {
  if (minutes.some((minute) => known.times.has(minute))) return true;
  const isOnTheHour = minutes.every((minute) => minute % 60 === 0);
  return isOnTheHour && [hour, ...minutes.map((minute) => minute / 60)].some((h) => known.numbers.has(String(h)));
}

function knowsNumber(known: Known, { value, isMoney }: NumberMention): boolean {
  if (known.numbers.has(value)) return true;
  // "De 4 a 6 de la tarde" says 4 for a time that the facts have as 16:00.
  const hour = Number(value);
  return !isMoney && (known.times.has(hour * 60) || (hour <= 12 && known.times.has((hour + 12) * 60)));
}

function knowsDate(known: Known, { weekday, day, month, year }: DateMention): boolean {
  if (weekday !== undefined && !known.weekdays.has(weekday)) return false;
  if (day === undefined) return true;
  if (month === undefined) return known.numbers.has(String(day));
  return known.dates.some(
    (date) =>
      date.day === day &&
      (date.month === month || date.month === undefined) &&
      (date.year === year || date.year === undefined || year === undefined),
  );
}

const span = ({ start, end }: Span): Match => ({ start, end });

const NAME = /(?<![\p{L}\p{N}])\p{Lu}[\p{L}'’-]*(?: +(?:(?:de|del|la|las|los) +){0,2}\p{Lu}[\p{L}'’-]*)*/gu;
const STARTS_SENTENCE = /(?:^|[.!?…:;¿¡(\n])[\s\p{P}\p{S}]*$/u;
const AFTER_TITLE = new RegExp(`(?<!\\p{L})${anyOf(shortTitles)}\\. *$`, "iu");

/** Words with a capital in the middle of a sentence. The first word of a sentence says nothing. */
function names(text: string): (Span & { words: string[] })[] {
  return [...text.matchAll(NAME)].flatMap(({ 0: found, index }) => {
    const before = text.slice(0, index);
    const startsSentence = STARTS_SENTENCE.test(before) && !AFTER_TITLE.test(before);
    const words = [...found.matchAll(/\p{Lu}[\p{L}'’-]*/gu)]
      .slice(startsSentence ? 1 : 0)
      .map(({ 0: word, index: offset }) => ({ word, start: index + offset, end: index + offset + word.length }))
      // "IMSS" and "CURP" are acronyms that a reply can bring on its own.
      .filter(({ word }) => !/^\p{Lu}{2,}$/u.test(word) && !knownNames.has(fold(word)));
    const [first, last] = [words[0], words.at(-1)];
    return first && last ? [{ start: first.start, end: last.end, words: words.map(({ word }) => fold(word)) }] : [];
  });
}

export const ungroundedRules: readonly Rule[] = [
  {
    id: "ungrounded-number",
    severity: "warning",
    find: ({ text, known }) => {
      if (!known) return [];
      const { times, numbers } = read(withoutListNumbers(text));
      return [
        ...times.filter((time) => !time.inWords && !knowsTime(known, time)),
        ...numbers.filter((number) => !knowsNumber(known, number)),
      ].map(span);
    },
  },
  {
    id: "ungrounded-date",
    severity: "warning",
    find: ({ text, known }) =>
      known
        ? read(text)
            // Another rule reports the ones that do not exist, and one is enough.
            .dates.filter((date) => !date.impossible && !knowsDate(known, date))
            .map(span)
        : [],
  },
  {
    id: "ungrounded-name",
    severity: "warning",
    find: ({ text, known }) =>
      known
        ? names(text)
            .filter(({ words }) => words.some((word) => !known.words.has(word)))
            .map(span)
        : [],
  },
];
