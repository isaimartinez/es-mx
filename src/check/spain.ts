import {
  afterVale,
  beforeLameCoja,
  cogerWords,
  mobilePhone,
  phoneCalls,
  spainVocabulary,
  vosotrosWords,
} from "../data/spain.ts";
import type { Rule } from "./engine.ts";
import { anyOf, findAll, vocabulary, wholeWords } from "./text.ts";

const vosotros = wholeWords(anyOf(vosotrosWords));

// Only as an answer, on its own: "vale de despensa", "vale $600" and "no vale la pena" are fine.
const vale = [
  // "Vale, ...", "Vale.", "¡Vale!", "Vale 👍", "Vale, gracias"
  wholeWords(
    `(?<=(?:^|[.!?…\\n¡¿])[\\s*_\\-–—]*)vale(?=\\s*(?:[,.;!?…*]|[–—]|\\p{Extended_Pictographic}|\\n|$)|\\s+${anyOf(afterVale)}(?!\\p{L}))`,
  ),
  // "..., ¿vale?" and "..., vale?"
  wholeWords("(?<=[,.]\\s*¿?\\s*)vale(?=\\s*\\?)"),
  // "Sí, vale"
  wholeWords("(?<=(?<!\\p{L})(?:sí|ok|okay|bueno|ah),?\\s+)vale(?=\\s*(?:[,.;!…]|$))"),
];

const PHONE = `(?=\\s+(?:el|la|su|tu|mi|un|una|esta|nuestro)\\s+${anyOf(phoneCalls)}(?!\\p{L}))`;
const forms = anyOf(cogerWords);
const coger = wholeWords(`(?<!(?<!\\p{L})${anyOf(beforeLameCoja)}\\s+(?=coja))${forms}`);
const cogerPhone = wholeWords(`${forms}${PHONE}`);

const mobile = wholeWords(`(?<=(?<!\\p{L})${anyOf(mobilePhone.before)}\\s+)${anyOf(mobilePhone.words)}`);
const otherWords = vocabulary(spainVocabulary);

export const spainRules: readonly Rule[] = [
  { id: "spain-vosotros", severity: "error", find: ({ text }) => findAll(text, vosotros) },
  {
    id: "spain-vale",
    severity: "error",
    find: ({ text }) => {
      const found = vale.flatMap((pattern) => findAll(text, pattern));
      // "Sí. ¿Vale?" fits two of the patterns.
      return [...new Map(found.map((match) => [match.start, match])).values()];
    },
  },
  {
    id: "spain-coger",
    severity: "error",
    find: ({ text }) => {
      const calls = new Set(findAll(text, cogerPhone).map(({ start }) => start));
      return findAll(text, coger).map(({ start, end }) =>
        calls.has(start) ? { start, end, severity: "warning" } : { start, end },
      );
    },
  },
  {
    id: "spain-vocabulary",
    severity: "warning",
    find: ({ text }) => [
      ...otherWords(text),
      ...findAll(text, mobile).map(({ start, end }) => ({ start, end, hint: mobilePhone.mexican })),
    ],
  },
];
