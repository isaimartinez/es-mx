import { deniesDate, noSuch } from "../data/dates.ts";
import type { Rule } from "./engine.ts";
import { type DateMention, read } from "./grounding.ts";
import { anyOf, fold, sentencesOf, wholeWords } from "./text.ts";

const DENIES = wholeWords(anyOf(deniesDate), "u");
const NO_SUCH = new RegExp(`(?<!\\p{L})${anyOf(noSuch)}\\s+$`, "u");

/** "El 31 de febrero no existe" is right. Only its own sentence counts. */
function isDenied({ start, end }: DateMention, text: string): boolean {
  const sentence = sentencesOf(text).find((other) => other.start <= start && end <= other.end);
  return NO_SUCH.test(fold(text.slice(0, start))) || (sentence !== undefined && DENIES.test(fold(sentence.text)));
}

export const impossibleRules: readonly Rule[] = [
  {
    id: "date-impossible",
    severity: "error",
    find: ({ text }) =>
      read(text)
        .dates.filter((date) => date.impossible && !isDenied(date, text))
        .map(({ start, end }) => ({ start, end })),
  },
];
