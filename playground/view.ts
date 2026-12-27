// What the page says about a text, with no DOM: this is what the unit tests read.
import {
  createLayer,
  type Finding,
  type IdMention,
  type MoneyMention,
  type Register,
  type Span,
  type TimeMention,
} from "../src/index.ts";
import { TIMEZONE } from "./clock.ts";
import { type Language, messagesForPeople, results, rulesInEnglish } from "./text.ts";

export type Mark = "error" | "warning" | "clear";

/** `spanish` says that the line is in Spanish even when the page is in English. */
export type Line = { text: string; spanish?: true; label?: string };
export type Note = { span: Span; mark: Mark; lines: Line[]; kind: string };
export type View = { title: string; detail?: string; notes: Note[] };

export function checkView(text: string, register: Register, language: Language): View {
  const say = results[language];
  if (text.trim() === "") return { title: say.emptyTitle, detail: say.emptyCheck, notes: [] };
  const findings = createLayer({ register, timezone: TIMEZONE }).check(text);
  if (findings.length === 0) return { title: say.noFindings, detail: say.noFindingsDetail, notes: [] };
  const errors = findings.filter(({ severity }) => severity === "error").length;
  const lines = ({ rule, span, message }: Finding): Line[] => {
    const spanish = messagesForPeople[rule]?.(text.slice(span.start, span.end)) ?? message;
    return language === "en" ? [{ text: rulesInEnglish[rule] }, { text: spanish, spanish: true }] : [{ text: spanish }];
  };
  return {
    title: say.findings(errors, findings.length - errors),
    ...(errors === 0 && { detail: say.warningsDetail }),
    notes: findings.map((finding) => ({
      span: finding.span,
      mark: finding.severity,
      lines: lines(finding),
      kind: say.ofRule(finding.severity, finding.rule),
    })),
  };
}

const MINUTE = 60_000;
const at = (local: string) => Date.parse(`${local}Z`);

/** `end` is the first moment that is not included, so midnight belongs to the day before, at 24:00. */
export function readingOf({ start, end }: Pick<TimeMention, "start" | "end">, language: Language): string {
  const say = results[language];
  const format = new Intl.DateTimeFormat(say.locale, { dateStyle: "full", timeZone: "UTC" });
  const day = (moment: number) => {
    const written = format.format(moment);
    return language === "es" ? written.replace(",", "") : written;
  };
  const capital = (words: string) => words.charAt(0).toUpperCase() + words.slice(1);
  if (start === null) return say.noDate;
  const from = at(start);
  const fromHour = start.slice(11);
  if (end === null) return say.since(fromHour === "00:00" ? day(from) : say.at(day(from), fromHour));
  const to = at(end);
  if (to - from === MINUTE) return say.at(capital(day(from)), fromHour);
  const toHour = end.slice(11) === "00:00" ? "24:00" : end.slice(11);
  const wholeDays = fromHour === "00:00" && toHour === "24:00";
  if (start.slice(0, 10) === new Date(to - MINUTE).toISOString().slice(0, 10))
    return wholeDays ? `${capital(day(from))}, ${say.allDay}` : say.hours(capital(day(from)), fromHour, toHour);
  const lastDay = day(to - MINUTE);
  return wholeDays ? say.days(day(from), lastDay) : say.days(`${day(from)}, ${fromHour},`, `${lastDay}, ${toHour}`);
}

const moneyOf = ({ amount, currency }: MoneyMention, language: Language) =>
  `${amount.toLocaleString(results[language].locale)} ${results[language].currency[currency]}`;

const idOf = ({ kind, value }: IdMention, language: Language): Line[] => {
  const say = results[language];
  if (value === null) return [{ text: say.kinds[kind] }, { text: say.badDate }];
  return [{ text: `${say.kinds[kind]}: ${value}` }, { text: say.onlyFormat }];
};

export function understandView(text: string, now: Date, language: Language): View {
  const say = results[language];
  if (text.trim() === "") return { title: say.emptyTitle, detail: say.emptyUnderstand, notes: [] };
  const { times, money, ids } = createLayer({ timezone: TIMEZONE }).understand(text, { now });
  const note = ({ span, confidence, clarify }: TimeMention | MoneyMention | IdMention, lines: Line[]): Note => ({
    span,
    mark: confidence === "high" ? "clear" : "warning",
    lines: clarify === undefined ? lines : [...lines, { label: say.question, text: `«${clarify}»`, spanish: true }],
    kind: say.confidence[confidence],
  });
  const notes = [
    ...times.map((time) => note(time, [{ text: readingOf(time, language) }])),
    ...money.map((amount) => note(amount, [{ text: moneyOf(amount, language) }])),
    ...ids.map((id) => note(id, idOf(id, language))),
  ].sort((a, b) => a.span.start - b.span.start);
  if (notes.length === 0) return { title: say.nothingRead, detail: say.nothingReadDetail, notes };
  return { title: say.readings(notes.length, notes.filter(({ mark }) => mark !== "clear").length), notes };
}

/** The type gets smaller as the text grows. Only a long text has the bar that goes through the notes. */
export type Size = "short" | "medium" | "long";
export const sizeOf = (text: string): Size => (text.length > 320 ? "long" : text.length > 110 ? "medium" : "short");

/** The example after this one, or the first if this text is not an example. */
export const exampleAfter = (all: readonly [string, ...string[]], text: string): string =>
  all[(all.indexOf(text) + 1) % all.length] ?? all[0];
