import { commonEnglish, commonSpanish, englishWords } from "../data/english.ts";
import type { Rule } from "./engine.ts";
import { type Sentence, sentencesOf, vocabulary } from "./text.ts";

const count = (words: string[], common: Set<string>) => words.filter((word) => common.has(word)).length;

/**
 * Ported from Sinred, evals/check.ts at 596dd7d (MIT, same owner): the language with more common
 * words wins, and a tie is no evidence. Here it looks at one sentence at a time, so it also asks for
 * two English words: one alone can be a name, such as "The" in "The Home Depot".
 */
function isEnglish({ text }: Sentence): boolean {
  const words =
    text
      .toLowerCase()
      .replaceAll("’", "'")
      .match(/\p{L}+(?:'\p{L}+)*/gu) ?? [];
  const english = count(words, commonEnglish);
  return english >= 2 && english > count(words, commonSpanish);
}

const englishSentences = (text: string) => sentencesOf(text).filter(isEnglish);
const looseWords = vocabulary(englishWords);

export const englishRules: readonly Rule[] = [
  {
    id: "english-sentence",
    severity: "error",
    find: ({ text }) => englishSentences(text).map(({ start, end }) => ({ start, end })),
  },
  {
    id: "english-word",
    severity: "warning",
    find: ({ text }) => {
      const reported = englishSentences(text);
      return looseWords(text).filter(({ start }) => !reported.some((s) => s.start <= start && start < s.end));
    },
  },
];
