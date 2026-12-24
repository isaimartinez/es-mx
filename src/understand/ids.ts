// Only the format, and that the date inside exists. The formats are in docs/sources.md. The check
// digit of the CURP and the RFC is not checked, because no official source has the formula.

import { anyOf, fold, wholeWords } from "../check/text.ts";
import { otherNumbers, postalCodeWords } from "../data/ids.ts";
import { questions } from "../data/questions.ts";
import { type Day, dayOf, exists } from "./calendar.ts";
import type { Confidence } from "./times.ts";

type IdKind =
  | { kind: "curp"; checkDigit: "unverified" }
  | { kind: "rfc"; holder: "person" | "company"; checkDigit: "unverified" }
  | { kind: "postal-code" }
  | { kind: "phone" };

export type IdReading = IdKind & {
  start: number;
  end: number;
  /** In capitals and without separators. Nothing when the date inside does not exist. */
  value: string | null;
  confidence: Confidence;
  clarify?: string;
};

const MONTH_AND_DAY = "(?<month>0[1-9]|1[0-2])(?<day>0[1-9]|[12]\\d|3[01])";

// SAT's expression, with the 17th position as the rules of 2021 say: a digit up to 1999, and A to J since 2000.
const CURP = wholeWords(
  `[A-Z][AEIOUX][A-Z]{2}(?<year>\\d{2})${MONTH_AND_DAY}[HMX](?:[ABCMTZ]S|[BCJMOT]C|[CNPST]L|[GNQ]T|[GQS]R|C[MH]|[MY]N|[DH]G|NE|VZ|DF|SP)[BCDFGHJ-NP-TV-Z]{3}(?<century>[0-9A-J])\\d`,
);
const RFC = wholeWords(`(?<letters>[A-ZÑ&]{3,4})-?(?<year>\\d{2})${MONTH_AND_DAY}-?[A-Z\\d]{2}[\\dA]`);

const PHONE = /(?<![\p{L}\p{N}_+(/:-]|\d[.,])\+?\(?\d+(?:(?:\)[ .-]?|[ .-]\(?)\d+)*(?![\p{L}\p{N}_/:-]|[.,]\d)/gu;
/** How people group the 10 digits. "2027 03 11 10" is not here, because it is a date and an hour. */
const PHONE_GROUPS = new Set([...["10", "2 8", "3 7", "2 4 4", "3 3 4", "2 2 2 2 2", "2 4 2 2", "3 3 2 2", "3 2 2 3"]]);

const POSTAL_CUE = new RegExp(`(?<!\\p{L})${anyOf(postalCodeWords)}(?:\\s+(?:es|es el))?[\\s:#]*$`, "u");
const OTHER_CUE = new RegExp(
  `(?<!\\p{L})${anyOf(otherNumbers)}(?:\\s+(?:es|es el|numero|num\\.?|no\\.?|de))?[\\s:#]*$`,
  "u",
);
const FIVE_DIGITS = /(?<![\p{L}\p{N}_$.,:/+-]|[$]\s)\d{5}(?![\p{L}\p{N}_/:-]|[.,]\d)/gu;

type Groups = Record<string, string | undefined>;
const dateIn = ({ year, month, day }: Groups, century: number) => ({
  year: century + Number(year),
  month: Number(month),
  day: Number(day),
});

/** The national number, or nothing if these digits are not a phone. */
function phoneFrom(found: string): string | null {
  const groups = found.match(/\d+/g) ?? [];
  const hasPlus = found.startsWith("+");
  const digits = groups.join("");
  if (hasPlus || digits.length === 12) {
    if (digits.length !== 12 || !digits.startsWith("52")) return null;
    if (groups[0] === "52") groups.shift();
    else groups[0] = (groups[0] ?? "").slice(2);
  }
  return PHONE_GROUPS.has(groups.map(({ length }) => length).join(" ")) ? groups.join("") : null;
}

/** Every ID in a text, in its order. `today` is only to see that nobody was born tomorrow. */
export function findIds(source: string, today: Day): IdReading[] {
  let text = source.replace(/\p{Ll}/gu, (letter) =>
    letter.toUpperCase().length === 1 ? letter.toUpperCase() : letter,
  );
  const folded = fold(source);
  const ids: IdReading[] = [];
  const take = (pattern: RegExp, read: (groups: Groups, found: string, start: number) => object | null) => {
    for (const match of [...text.matchAll(pattern)]) {
      const { 0: found, index: start } = match;
      const facts = read(match.groups ?? {}, found, start);
      if (!facts) continue;
      const end = start + found.length;
      ids.push({ start, end, ...facts } as IdReading);
      text = text.slice(0, start) + "\uFFFC".repeat(found.length) + text.slice(end);
    }
  };
  const before = (start: number) => folded.slice(Math.max(0, start - 40), start);

  take(CURP, (groups, found) => {
    const born = dateIn(groups, /\d/.test(groups.century ?? "") ? 1900 : 2000);
    const isReal = exists(born) && dayOf(born) <= today;
    const facts = { kind: "curp", checkDigit: "unverified" };
    if (isReal) return { ...facts, value: found, confidence: "high" };
    return { ...facts, value: null, confidence: "low", clarify: questions.curpDate };
  });
  take(RFC, (groups, found) => {
    // The RFC does not say the century, so February 29 is fine if either of the two had it.
    const isReal = [1900, 2000].some((century) => exists(dateIn(groups, century)));
    const holder = groups.letters?.length === 4 ? "person" : "company";
    const facts = { kind: "rfc", holder, checkDigit: "unverified" };
    if (isReal) return { ...facts, value: found.replaceAll("-", ""), confidence: "high" };
    return { ...facts, value: null, confidence: "low", clarify: questions.rfcDate };
  });
  take(PHONE, (_, found, start) => {
    const value = OTHER_CUE.test(before(start)) ? null : phoneFrom(found);
    return value === null ? null : { kind: "phone", value, confidence: "high" };
  });
  take(FIVE_DIGITS, (_, found, start) => {
    const facts = { kind: "postal-code", value: found };
    if (POSTAL_CUE.test(before(start))) return { ...facts, confidence: "high" };
    // Without the words, only when it is the whole message or ends an address: "Roma Norte, 06700".
    const rest = folded.slice(start + found.length);
    const endsAddress = /\p{L}[^\n]*,\s*$/u.test(before(start)) && /^\s*(?:$|[,.\n])/.test(rest);
    const isAlone = folded.slice(0, start).trim() === "" && /^[\s.]*$/.test(rest);
    if (!endsAddress && !isAlone) return null;
    return { ...facts, confidence: "medium", clarify: questions.postalCode(found) };
  });
  return ids.sort((a, b) => a.start - b.start);
}
