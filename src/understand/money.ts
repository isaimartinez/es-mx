import { anyOf, fold, wholeWords } from "../check/text.ts";
import {
  amountNumbers,
  multipliers,
  notMoneyAfter,
  notMoneyBefore,
  otherCurrencies,
  pesoWords,
  usdWords,
} from "../data/money.ts";
import { questions } from "../data/questions.ts";
import type { Confidence } from "./times.ts";

export type MoneyReading = {
  start: number;
  end: number;
  amount: number;
  /** Dollars only when the text says so. */
  currency: "MXN" | "USD";
  confidence: Confidence;
  clarify?: string;
};

// "2,500.50", "2500", "2.5", and "2.500", which here can only be a thousand written as in other countries.
const DIGITS = "\\d{1,3}(?:,\\d{3})+(?:\\.\\d{1,2})?|\\d{1,3}(?:\\.\\d{3})+(?:,\\d{1,2})?|\\d+(?:\\.\\d+)?";
const WORDS = anyOf([...Object.keys(amountNumbers), ...Object.keys(multipliers).filter((word) => word !== "k")]);
const TOKEN = `(?:(?:${DIGITS})(?:\\s?k(?!\\p{L}))?|${WORDS}(?!\\p{L}))`;
const RUN = new RegExp(
  `(?<![\\p{L}\\p{N}_]|\\d[.,]|[/:-])${TOKEN}(?:\\s+(?:y\\s+)?${TOKEN})*(?![\\p{L}\\p{N}_]|[.,:/-]\\d)`,
  "gu",
);
const TOKENS = new RegExp(`(?:${DIGITS})|${WORDS}(?!\\p{L})|k`, "gu");

const SIGN_BEFORE = /(?:(?<usd>us\s?\$|u\$s|usd\s?\$?)|(?<other>[€£]|eur)|(?<mxn>mxn\s?\$?|\$))\s*$/u;
const after = (words: readonly string[]) => new RegExp(`^\\s*(?:de\\s+)?${anyOf(words)}(?!\\p{L})`, "u");
const DOLLARS_AFTER = after(usdWords);
const PESOS_AFTER = after(pesoWords);
const OTHER_AFTER = after([...otherCurrencies, "€"]);
const NOT_MONEY_AFTER = after(notMoneyAfter);
const NOT_MONEY_BEFORE = wholeWords(`${anyOf(notMoneyBefore)}\\s+(?:de\\s+)?$`, "u");
/** "En dos mil veintisiete" is a year. */
const YEAR_BEFORE = /(?<!\p{L})(?:en|del?|ano|para|desde|hasta)\s+(?:el\s+)?(?:ano\s+)?$/u;

type Token = { start: number; end: number; text: string };

const DOTTED_THOUSANDS = /^\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/;

function numberFrom(text: string): number {
  if (!DOTTED_THOUSANDS.test(text)) return Number(text.replaceAll(",", ""));
  return Number(text.replaceAll(".", "").replace(",", "."));
}

/** "2 mil 500" is 2500. Nothing when the words do not make one number, as in "dos quinientos". */
function amountOf(tokens: readonly Token[]): number | null {
  let total = 0;
  let group: number | null = null;
  let limit = Number.POSITIVE_INFINITY; // What comes next has to be smaller than this.
  let lastMultiplier = Number.POSITIVE_INFINITY;
  for (const { text } of tokens) {
    const multiplier = multipliers[text];
    if (multiplier !== undefined) {
      if (multiplier >= lastMultiplier) return null;
      total += (group ?? 1) * multiplier;
      [group, limit, lastMultiplier] = [null, multiplier, multiplier];
      continue;
    }
    const isWord = !/\d/.test(text);
    const value = isWord ? (amountNumbers[text] ?? 0) : numberFrom(text);
    if (value >= limit || (group !== null && !isWord)) return null;
    group = (group ?? 0) + value;
    // After "quinientos" fits "treinta", after "treinta" fits "cinco", and after "cinco" or "2" nothing does.
    limit = !isWord ? 0 : value >= 100 ? 100 : value >= 30 ? 10 : 0;
  }
  return Math.round((total + (group ?? 0)) * 100) / 100;
}

const show = (amount: number) =>
  amount.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(amount) ? 0 : 2 });

/** Every amount in a text, in its order. A number alone, with nothing that says money, is not one. */
export function findMoney(source: string): MoneyReading[] {
  const text = fold(source);
  return [...text.matchAll(RUN)].flatMap(({ 0: found, index }) => {
    const before = text.slice(Math.max(0, index - 20), index);
    const sign = SIGN_BEFORE.exec(before);
    let tokens = [...found.matchAll(TOKENS)].map((match) => ({
      start: index + match.index,
      end: index + match.index + match[0].length,
      text: match[0],
    }));
    // In "2 y 500 pesos" the amount is only the end, and in "$500 2 veces" only the beginning.
    while (tokens.length > 0 && amountOf(tokens) === null) tokens = sign ? tokens.slice(0, -1) : tokens.slice(1);
    const [first, last] = [tokens[0], tokens.at(-1)];
    const amount = amountOf(tokens);
    if (!first || !last || !amount) return [];

    const rest = text.slice(last.end, last.end + 40);
    if (sign?.groups?.other || OTHER_AFTER.test(rest)) return [];
    const dollars = DOLLARS_AFTER.exec(rest);
    const pesos = PESOS_AFTER.exec(rest);
    // "Un peso de 70 kilos" is a weight.
    if (pesos && /^\s*peso(?!\p{L})/u.test(pesos[0]) && /^\s+(?:de|ideal|normal)/.test(rest.slice(pesos[0].length)))
      return [];
    const isDollars = dollars !== null || sign?.groups?.usd !== undefined;
    const isClear = isDollars || pesos !== null || sign !== null;
    if (!isClear) {
      const multiplied = tokens.length > 1 && tokens.some((token) => multipliers[token.text] !== undefined);
      if (!multiplied || NOT_MONEY_AFTER.test(rest) || NOT_MONEY_BEFORE.test(before)) return [];
      if (amount > 1900 && amount < 2100 && YEAR_BEFORE.test(before)) return [];
    }
    const isForeign = tokens.some((token) => DOTTED_THOUSANDS.test(token.text));
    const reading: MoneyReading = {
      start: sign ? index - sign[0].length : first.start,
      end: last.end + (dollars ?? pesos ?? [""])[0].length,
      amount,
      currency: isDollars ? "USD" : "MXN",
      confidence: isClear && !isForeign ? "high" : "medium",
    };
    if (reading.confidence !== "high") reading.clarify = questions[isDollars ? "dollars" : "pesos"](show(amount));
    return [reading];
  });
}
