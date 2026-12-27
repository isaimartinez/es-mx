import { afterFraction, beforeShortDate } from "../data/dates.ts";
import { amountWords, dollarWords } from "../data/money.ts";
import { canExist } from "../understand/calendar.ts";
import type { Context, Match, Rule } from "./engine.ts";
import { anyOf, findAll, wholeWords } from "./text.ts";

/** "5/6" where it can only be a date. `write` is how the text writes its words. */
export const shortDate = (write = (word: string) => word) => {
  const before = anyOf(beforeShortDate.map(write));
  const after = anyOf(afterFraction.map(write));
  return new RegExp(
    `(?<=(?<!\\p{L})${before}\\s+)(?<day>\\d{1,2})/(?<month>\\d{1,2})(?![\\d/-]|\\s+(?:de\\s+)?${after}(?!\\p{L}))`,
    "giu",
  );
};

// With the year it is a date. Without it, "5/6" can also be a fraction, as in "1/2 tableta", so it
// needs a word before, as in "el 5/6".
const NUMERIC_DATE = [
  /(?<![\d/.-])(?<day>\d{1,2})\/(?<month>\d{1,2})\/(?<year>\d{4}|\d{2})(?![\d/-])/g,
  /(?<![\d/.-])(?<day>\d{1,2})([-.])(?<month>\d{1,2})\2(?<year>\d{4})(?![\d/-])/g,
  shortDate(),
];

type NumericDate = Match & { first: number; second: number; year?: number; withDots: boolean };

const numericDates = (text: string): NumericDate[] =>
  NUMERIC_DATE.flatMap((pattern) =>
    [...text.matchAll(pattern)].map(({ 0: found, index, groups: { day, month, year } = {} }) => ({
      start: index,
      end: index + found.length,
      first: Number(day),
      second: Number(month),
      ...(year === undefined ? {} : { year: Number(year.length === 2 ? `20${year}` : year) }),
      withDots: found.includes("."),
    })),
  );

/**
 * With the day first, "02/31/2027" still does not exist, and `date-impossible` reports it. That rule does not
 * read dates with dots, because "31.2.2027" can be a version.
 */
const isLeftToAnother = ({ first, second, year, withDots }: NumericDate) =>
  !withDots && !canExist({ day: second, month: first, year });

const span = ({ start, end }: Match): Match => ({ start, end });

const AMOUNT = "(?:\\$\\s?)?\\d[\\d.,]*(?:\\s+(?:mil|millones|millón))?";
const DOLLARS = `(?:USD|${anyOf(dollarWords)})`;
const dollars = new RegExp(
  `(?<![\\p{L}\\p{N}]|\\d[.,])(?:(?:USD|US\\$|U\\$S)\\s?\\$?\\s?\\d(?:[\\d.,]*\\d)?|(?:${AMOUNT}|${anyOf(amountWords)})\\s*(?:de\\s+)?${DOLLARS}(?!\\p{L}))`,
  "giu",
);

const EUROPEAN = /(?<![\d.,])\d{1,3}(?:\.\d{3})+,\d{1,2}(?!\d|[.,]\d)/g;

export const europeanToMexican = (number: string) =>
  number.replace(/[.,]/g, (separator) => (separator === "." ? "," : "."));

export const europeanNumbers = (text: string) => findAll(text, EUROPEAN);

const noOneSaidDollars = ({ known, currency }: Context) => currency !== "USD" && !known?.dollars;

export const formatRules: readonly Rule[] = [
  {
    id: "date-month-first",
    severity: "error",
    find: ({ text }) =>
      numericDates(text)
        .filter(({ first, second }) => first >= 1 && first <= 12 && second > 12 && second <= 31)
        .filter((date) => !isLeftToAnother(date))
        .map(span),
  },
  {
    id: "date-ambiguous",
    severity: "warning",
    find: ({ text }) =>
      numericDates(text)
        // "05/05" is May 5 in both orders.
        .filter(({ first, second }) => first >= 1 && second >= 1 && first <= 12 && second <= 12 && first !== second)
        .map(span),
  },
  {
    id: "money-usd",
    severity: "error",
    find: (context) => (noOneSaidDollars(context) ? findAll(context.text, dollars).map(span) : []),
  },
  {
    id: "number-format",
    severity: "error",
    find: ({ text }) =>
      europeanNumbers(text).map(({ start, end, found }) => ({ start, end, hint: europeanToMexican(found) })),
  },
];

/** Also what a message can say when it talks about dollars. */
export const mentionsDollars = (text: string) =>
  wholeWords(`${DOLLARS}|dolar|dolares`).test(text) || /US\$|U\$S/i.test(text);
