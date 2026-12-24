import { callingWord, rioplatenseVocabulary, voseoWords } from "../data/rioplatense.ts";
import type { Rule } from "./engine.ts";
import { anyOf, findAll, vocabulary, wholeWords } from "./text.ts";

const voseo = wholeWords(anyOf(voseoWords));
const calling = wholeWords(`(?<!(?<!\\p{L})el\\s+)${callingWord}(?=\\s*[,!?])`);
const words = vocabulary(rioplatenseVocabulary);

export const rioplatenseRules: readonly Rule[] = [
  { id: "rioplatense-voseo", severity: "error", find: ({ text }) => findAll(text, voseo) },
  {
    id: "rioplatense-vocabulary",
    severity: "warning",
    find: ({ text }) => [...findAll(text, calling).map(({ start, end }) => ({ start, end })), ...words(text)],
  },
];
