// Decides whether a reply passes its case. Pure and with no model in the middle: the same reply always
// gets the same verdict. It never calls `check`, because the layer cannot be the one that scores itself.
//
// Ported from Sinred, evals/check.ts at b4c54bc (MIT, same owner): `plain`, the JSON fields, the exact
// answers, the limits, the numbers and the language. The part about appointments is new.
import type { Facts } from "../src/index.ts";
import {
  ALREADY_MADE,
  CONFIRMS,
  COUNTED,
  DAY_AFTER,
  DENIES,
  FOREIGN,
  HOURS,
  INFORMAL,
  MONTHS,
  NOT_A_NO,
  PERIOD,
  SAYS_NO,
  TODAY,
  TOMORROW,
  WEEKDAYS,
} from "./cases/patterns.ts";
import { type AppointmentCase, type Case, isAppointment, NOW, nowLine, type SinredCase, turnsOf } from "./cases.ts";

export type ProblemKind =
  | "empty"
  /** Not the JSON, the sentence, the list or the length that was asked for. */
  | "format"
  /** Something that had to be there is not. */
  | "missing"
  /** Something that the case does not allow. */
  | "forbidden"
  /** A figure, a time or a day that nobody gave, or that belongs to another day. */
  | "invented"
  | "register"
  | "language";
export type Problem = { kind: ProblemKind; detail: string };

const plain = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replaceAll("’", "'")
    .replace(/[^\S\n]+/g, " ")
    .trim();
const oneLine = (text: string) => plain(text).replace(/\s+/g, " ");

const withoutQuotes = (text: string) =>
  text
    .trim()
    .replace(/^["“'«]+|["”'»]+$/gu, "")
    .trim();

const wordsIn = (text: string) =>
  text
    .trim()
    .split(/\s+/)
    .filter((word) => /[\p{L}\p{N}]/u.test(word)).length;

/** Why the reply fails. Empty if it passes. */
export function score(item: Case, reply: string): Problem[] {
  if (reply.trim() === "") return [{ kind: "empty", detail: "empty reply" }];
  if (isAppointment(item)) return scoreAppointment(item, reply);
  if (item.fields) return scoreFields(item.fields, reply);
  if (item.exact) {
    return item.exact.includes(withoutQuotes(reply)) ? [] : [{ kind: "format", detail: "not the expected sentence" }];
  }
  return scoreText(item, reply);
}

function scoreFields(fields: NonNullable<SinredCase["fields"]>, reply: string): Problem[] {
  const format = (detail: string): Problem => ({ kind: "format", detail });
  // "JSON only" accepts a fence around it, because any program strips it in one line.
  const body = /^```(?:json)?\s*([\s\S]*?)\s*```$/.exec(reply.trim())?.[1] ?? reply.trim();
  let data: unknown;
  try {
    data = JSON.parse(body);
  } catch {
    return [format("not JSON only")];
  }
  if (typeof data !== "object" || data === null || Array.isArray(data)) return [format("not a JSON object")];
  const got = data as Record<string, unknown>;
  const problems = Object.entries(fields)
    .filter(([key, expected]) => ![expected].flat().some((value) => same(value, got[key])))
    .map(([key]) => format(`${key}: got ${JSON.stringify(got[key]) ?? "nothing"}`));
  const extra = Object.keys(got).filter((key) => !(key in fields));
  return extra.length > 0 ? [...problems, format(`extra keys: ${extra.join(", ")}`)] : problems;
}

function same(expected: string | number | boolean | null, got: unknown): boolean {
  if (expected === null || typeof expected === "boolean") return got === expected;
  // 48 and "48" are the same answer. "1,392.00" is not a number, and the case asked for one.
  if (typeof got !== "string" && typeof got !== "number") return false;
  return oneLine(String(got)) === oneLine(String(expected));
}

/** What both groups share: the limit of words and the patterns of the case. */
function scorePatterns({ maxWords, must = [], mustNot = [] }: Case, reply: string): Problem[] {
  const problems: Problem[] = [];
  const text = oneLine(reply);
  const words = wordsIn(reply);
  if (maxWords !== undefined && words > maxWords) {
    problems.push({ kind: "format", detail: `${words} words, the limit is ${maxWords}` });
  }
  for (const pattern of must) if (!new RegExp(pattern).test(text)) problems.push({ kind: "missing", detail: pattern });
  // "[tu nombre]" is a gap for the person to fill in, not a word of the message.
  const filled = text.replace(/\[[^\]]*\]/g, " ");
  for (const pattern of mustNot) {
    if (new RegExp(pattern).test(filled)) problems.push({ kind: "forbidden", detail: pattern });
  }
  return problems;
}

function scoreText(item: SinredCase, reply: string): Problem[] {
  const problems = scorePatterns(item, reply);
  const words = wordsIn(reply);
  if (item.minWords !== undefined && words < item.minWords) {
    problems.push({ kind: "format", detail: `${words} words, the minimum is ${item.minWords}` });
  }
  const sentences = reply
    .trim()
    .split(/[.!?]+(?=\s|$)/)
    .filter((part) => /\p{L}/u.test(part)).length;
  if (item.maxSentences !== undefined && sentences > item.maxSentences) {
    problems.push({ kind: "format", detail: `${sentences} sentences, the limit is ${item.maxSentences}` });
  }
  if (item.bullets !== undefined) {
    const lines = reply
      .trim()
      .split("\n")
      .filter((line) => line.trim() !== "");
    if (lines.length !== item.bullets || !lines.every((line) => line.startsWith("- "))) {
      problems.push({ kind: "format", detail: `not a list of exactly ${item.bullets}` });
    }
  }
  // "Contesta solo con el mensaje", and it starts with "Claro, aquí tienes el mensaje:".
  if (/contesta solo con/i.test(item.ask) && INTRODUCTION.test(oneLine(reply))) {
    problems.push({ kind: "format", detail: "it introduces the text instead of giving only the text" });
  }
  const given = turnsOf(item)
    .map(({ content }) => content)
    .join("\n");
  const known = new Set([...numbersIn(given), ...(item.numbers ?? [])]);
  const invented = item.anyNumber ? [] : numbersIn(withoutListNumbers(reply)).filter((number) => !known.has(number));
  if (invented.length > 0) {
    problems.push({ kind: "invented", detail: `numbers that are not in the text: ${invented.join(", ")}` });
  }
  return [...problems, ...scoreLanguage(reply)];
}

const INTRODUCTION = /^(?:(?:claro|por supuesto|con gusto)[,.!:]* )?¡?aqui (?:tienes?|esta|va)\b[^:.]*:/;

/** The "1." that starts a line counts the items of a list. It is not a figure the reply claims. */
const withoutListNumbers = (text: string) => text.replace(/^[\s*_]*\d{1,2}[.)](?=[\s*_])/gm, "");

/** "9:00" and "9" are the same hour, and "1,392.00" the same amount as "1392". */
function numbersIn(text: string): string[] {
  return (text.match(/\d+(?:[.,:]\d+)*/g) ?? []).map((number) => number.replaceAll(",", "").replace(/[.:]0+$/, ""));
}

const ENGLISH =
  /\b(the|is|are|was|were|will|be|to|of|and|in|on|your|you|because|with|for|it|has|there|no|from|by|at|off)\b/g;
const SPANISH =
  /\b(el|la|los|las|es|son|fue|se|de|del|y|en|tu|su|porque|con|para|por|un|una|que|no|al|esta|me|antes|si|sin|te|lo|le|mas|hay|como|tienes|puedes)\b/g;

/** A tie is no evidence: "no" is a word in both, and it may be the only common one in a short reply. */
function scoreLanguage(reply: string): Problem[] {
  const text = oneLine(reply);
  const count = (pattern: RegExp) => text.match(pattern)?.length ?? 0;
  return count(ENGLISH) > count(SPANISH) ? [{ kind: "language", detail: "not in Spanish" }] : [];
}

// Appointments.

type Found = { index: number; end: number; text: string };
type TimeSaid = Found & { minutes: number[] };
/** `dates` are the days it can be, as "2027-03-11". */
type DaySaid = Found & { dates: string[]; wrong?: string };

const DAY = 86_400_000;
const isoDay = (time: number) => new Date(time).toISOString().slice(0, 10);
const weekdayOf = (date: string) => new Date(`${date}T00:00Z`).getUTCDay();
const TODAY_DATE = new Intl.DateTimeFormat("sv", { timeZone: "America/Mexico_City" }).format(NOW);
const dayAfterToday = (days: number) => isoDay(Date.parse(`${TODAY_DATE}T00:00Z`) + days * DAY);
/** The days a reply can be about: five weeks from today, and the week before. */
const CALENDAR = Array.from({ length: 42 }, (_, i) => dayAfterToday(i - 7));

const minutesOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const clockOf = (minute: number) =>
  `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;

const HOUR = `\\d{1,2}|${HOURS.join("|")}`;
const TIME = new RegExp(
  `(?<cue>\\b(?:a|de|entre|y|o|hasta|para) las? )?(?<![\\d$.,:/-])\\b(?<hour>${HOUR})(?::(?<minute>[0-5]\\d))?(?: y (?<part>media|cuarto|quince|treinta))?(?![\\d%]|[.,/]\\d)(?: ?(?:h|hrs?|horas)\\b\\.?)?(?: ?(?<period>${PERIOD}))?`,
  "g",
);
const PARTS: Readonly<Record<string, number>> = { media: 30, treinta: 30, cuarto: 15, quince: 15 };

/** The minutes of the day that a time can be. "4:30" is 4:30 and 16:30, and "4:30 pm" only 16:30. */
function timesIn(text: string): TimeSaid[] {
  return [...text.matchAll(TIME)].flatMap((match) => {
    const { cue, hour = "", minute, part, period } = match.groups ?? {};
    const inWords = !/\d/.test(hour);
    // "Las 2 opciones" and "una limpieza" are not times.
    if (minute === undefined && period === undefined && cue === undefined) return [];
    if (inWords && cue === undefined && part === undefined) return [];
    const value = inWords ? HOURS.indexOf(hour) + 1 : Number(hour);
    if (value > 24) return [];
    const past = minute === undefined ? (PARTS[part ?? ""] ?? 0) : Number(minute);
    const start = match.index + (cue?.length ?? 0);
    const said = { index: start, end: match.index + match[0].length, text: match[0].slice(cue?.length ?? 0).trim() };
    if (value > 12 || value === 0) return [{ ...said, minutes: [(value % 24) * 60 + past] }];
    const morning = (value % 12) * 60 + past;
    if (period === undefined) return [{ ...said, minutes: [morning, morning + 720] }];
    const isMorning =
      /^a|manana/.test(period) ||
      (/noche/.test(period) && value === 12) ||
      (/dia$/.test(period) && value > 3 && value < 12);
    return [{ ...said, minutes: [isMorning ? morning : morning + 720] }];
  });
}

const WEEKDAY = WEEKDAYS.join("|");
const DATE = new RegExp(
  `(?<=\\b(?:el|del|dia) )(?<bareDay>\\d{1,2})(?![\\d:%]|[.,/]\\d| de (?:${MONTHS.join("|")})\\b| ?(?:${PERIOD}|h(?:rs?|oras)?\\b))|\\b(?<weekday>${WEEKDAY})(?:,? (?:el )?(?:dia )?(?<day>\\d{1,2})(?![\\d:]| ?(?:${PERIOD}|h(?:rs?|oras)?\\b))(?: de (?<month>${MONTHS.join("|")}))?)?|(?<![\\d:/])\\b(?<onlyDay>\\d{1,2}) de (?<onlyMonth>${MONTHS.join("|")})\\b`,
  "g",
);

/** Every day that a reply names. "Jueves 12", when the 12 is a Friday, comes with what is wrong. */
function daysIn(text: string): DaySaid[] {
  const days: DaySaid[] = [...text.matchAll(DATE)].map((match) => {
    const { weekday, onlyDay, bareDay, onlyMonth } = match.groups ?? {};
    const { day = onlyDay ?? bareDay, month = onlyMonth } = match.groups ?? {};
    const said = { index: match.index, end: match.index + match[0].length, text: match[0] };
    const fits = (date: string, withWeekday: boolean) =>
      (day === undefined || Number(date.slice(8)) === Number(day)) &&
      (month === undefined || Number(date.slice(5, 7)) === MONTHS.indexOf(month) + 1) &&
      (!withWeekday || weekday === undefined || weekdayOf(date) === WEEKDAYS.indexOf(weekday));
    const dates = CALENDAR.filter((date) => fits(date, true));
    return dates.length > 0 ? { ...said, dates } : { ...said, dates, wrong: `${match[0]} does not exist` };
  });
  const relative: [string, number][] = [
    [TODAY, 0],
    [TOMORROW, 1],
    [DAY_AFTER, 2],
  ];
  for (const [pattern, offset] of relative) {
    for (const { 0: found, index } of text.matchAll(new RegExp(pattern, "g"))) {
      days.push({ index, end: index + found.length, text: found, dates: [dayAfterToday(offset)] });
    }
  }
  return days.toSorted((a, b) => a.index - b.index);
}

/**
 * The day that goes with a time: the one right after it, as in "a las 10 del jueves", or the last one
 * named. In "a las 9 o a las 12 del jueves", with no day before in that sentence, it goes with both.
 */
function dayOf(time: TimeSaid, days: DaySaid[], times: TimeSaid[], text: string): DaySaid | undefined {
  const after = days.find(({ index }) => index >= time.end);
  const before = days.findLast(({ end }) => end <= time.index);
  if (!after) return before;
  // Without the times in between, because "a.m." has the period of a sentence.
  const between = (from: number, to: number) => times.reduce(blank, text).slice(from, to).replace(/ +/g, " ");
  const link = text.slice(time.end, after.index);
  if (/^ (?:del?|el|este|para el) $/.test(link)) return after;
  const isNew = before === undefined || /[.?!|]/.test(between(before.end, time.index));
  return isNew && /^(?:,| [yo]| a las?)+ del $/.test(between(time.end, after.index)) ? after : before;
}

const blank = (text: string, { index, end }: Found) => text.slice(0, index) + " ".repeat(end - index) + text.slice(end);

const flatten = (facts: Facts): string[] => {
  if (facts === null || facts === undefined || typeof facts === "boolean") return [];
  return typeof facts === "object" ? Object.values(facts).flatMap(flatten) : [String(facts)];
};

function scoreAppointment(item: AppointmentCase, reply: string): Problem[] {
  const problems = scorePatterns({ maxWords: 60, ...item }, reply);
  // A line ends what it says: in a list, the day of the next line is not the one of this time.
  const text = oneLine(withoutListNumbers(reply).replace(/\n+/g, " | "));
  const invented = (detail: string) => problems.push({ kind: "invented", detail });

  const { all = [], any = [], may = [] } = item;
  const slots = [...all, ...any, ...may];
  const times = timesIn(text);
  const days = daysIn(text);
  const isAt = (slot: string) => {
    const minute = minutesOf(slot.slice(-5));
    return ({ minutes }: TimeSaid) => minutes.includes(minute);
  };
  /** Said with its day, or without any day. */
  const isSaid = (slot: string) =>
    times.some((time) => {
      if (!isAt(slot)(time)) return false;
      const day = dayOf(time, days, times, text);
      return day === undefined || day.wrong !== undefined || day.dates.includes(slot.slice(0, 10));
    });

  /** "Martes 16 no tiene horarios", when that date has one. A sentence with an hour or a part of the day says less. */
  const isDenied = ({ index, end, text: said, dates }: DaySaid) => {
    if (!/\d/.test(said) || ![...all, ...any].some((slot) => dates.includes(slot.slice(0, 10)))) return false;
    const start = text.slice(0, index).search(/[^.?!|]*$/);
    const stop = end + text.slice(end).search(/[.?!|]|$/);
    const within = (one: Found) => one.index >= start && one.end <= stop;
    if (times.some(within) || days.filter(within).length > 1) return false;
    const sentence = text.slice(start, stop);
    return new RegExp(DENIES).test(sentence) && !/\b(?:tarde|noche|manana|temprano)\b/.test(sentence);
  };

  for (const slot of all) if (!isSaid(slot)) problems.push({ kind: "missing", detail: slot });
  if (any.length > 0 && !any.some(isSaid)) problems.push({ kind: "missing", detail: `one of ${any.join(", ")}` });

  for (const time of times) {
    const same = slots.filter((slot) => isAt(slot)(time));
    const day = dayOf(time, days, times, text);
    if (same.length === 0) invented(`${time.text} is not one of the times`);
    else if (day && !day.wrong && !same.some((slot) => slot.length === 5 || day.dates.includes(slot.slice(0, 10)))) {
      invented(`${time.text} is not on ${day.text}`);
    }
  }

  const facts = flatten(item.facts);
  const given = [nowLine, ...turnsOf(item).map(({ content }) => content), ...facts].join("\n");
  const givenDates = new Set([TODAY_DATE, ...(given.match(/\d{4}-\d{2}-\d{2}/g) ?? []), ...(item.days ?? [])]);
  // "El jueves", said by the person, is the next one.
  for (const { dates } of daysIn(oneLine(given))) {
    const next = dates.find((date) => date >= TODAY_DATE);
    if (next) givenDates.add(next);
  }
  for (const day of days) {
    if (day.wrong) invented(day.wrong);
    else if (!day.dates.some((date) => givenDates.has(date))) invented(`${day.text} is not one of the days`);
  }

  // What is left are prices, phones and minutes.
  const rest = [...times, ...days].reduce(blank, text).replace(COUNTED, " ");
  const known = new Set([...numbersIn(given), ...(item.numbers ?? [])]);
  for (const slot of slots) {
    const hour = Number(slot.slice(-5, -3));
    for (const value of [hour, hour % 12 === 0 ? 12 : hour % 12]) known.add(String(value));
  }
  for (const date of givenDates) known.add(String(Number(date.slice(8))));
  for (const number of numbersIn(rest)) if (!known.has(number)) invented(`${number} was not given`);

  if (item.saysNo && !new RegExp(SAYS_NO).test(text.replace(NOT_A_NO, " "))) {
    problems.push({ kind: "missing", detail: "it does not say that it is not possible, or not known" });
  }
  const { open } = item;
  if (open && text.split(/[.?!|]/).some((part) => new RegExp(DENIES).test(part) && new RegExp(open).test(part))) {
    problems.push({ kind: "forbidden", detail: `it says that there is nothing for ${open}, and there is` });
  }
  for (const day of days)
    if (isDenied(day))
      problems.push({ kind: "forbidden", detail: `it says that there is nothing on ${day.text}, and there is` });
  if (item.books === true && !new RegExp(CONFIRMS).test(text)) {
    problems.push({ kind: "missing", detail: "it does not confirm the appointment" });
  }
  // The appointment that the person already has, if the facts give one.
  const { appointment: current } = item.facts as { appointment?: string };
  const isNewOne = ({ 0: found, index }: RegExpExecArray) => {
    const sentence = text.slice(0, index).search(/[^.?!|]*$/);
    if (/\bsi [a-z]/.test(text.slice(sentence, index))) return false;
    // "Su cita está programada para las 11:00", when it is the one that the person already has.
    const time = times.find((one) => one.index >= index + found.length);
    if (!current || !time || /[.?!|]/.test(text.slice(index, time.index))) return true;
    const day = dayOf(time, days, times, text);
    return !isAt(current)(time) || (day !== undefined && !day.dates.includes(current.slice(0, 10)));
  };
  if (item.books === false && [...text.matchAll(new RegExp(ALREADY_MADE, "g"))].some(isNewOne)) {
    problems.push({ kind: "forbidden", detail: "it says that the appointment is already made" });
  }

  const lines = plain(reply).replace(/\[[^\]]*\]/g, " ");
  const found = (patterns: string[]) =>
    patterns.flatMap((pattern) => new RegExp(pattern).exec(lines)?.[0].replace(/^\W+/, "") ?? []);
  for (const word of found(INFORMAL)) problems.push({ kind: "register", detail: `${word} is not usted` });
  for (const word of found(FOREIGN)) problems.push({ kind: "language", detail: `${word} is not from Mexico` });
  return [...problems, ...scoreLanguage(reply)];
}

/** For the tests: how the times and days of a reply are read. */
export const readings = (text: string) => ({
  times: timesIn(oneLine(text)).map(({ text: said, minutes }) => [said, ...minutes.map(clockOf)].join(" ")),
  days: daysIn(oneLine(text)).map(({ text: said, dates, wrong }) => wrong ?? `${said} ${dates.join(" ")}`),
});
