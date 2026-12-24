import {
  beforeFormalSu,
  doubtfulOpenings,
  formalAsks,
  formalOpenings,
  formalOrders,
  formalRequests,
  formalWords,
  informalAsks,
  informalOpenings,
  informalRequests,
  informalWords,
} from "../data/register.ts";
import type { Match, Rule } from "./engine.ts";
import { anyOf, compose, findAll, hideForeignText, wholeWords } from "./text.ts";

type Marker = { start: number; end: number; found: string };

// The start of a sentence, past a bullet, a bold mark or an emoji. Not after "¿", because
// "¿Recuerda su folio?" asks usted.
const OPENING = "(?<=(?:^|[.!?…:\\n¡])[\\s*_•\\-–—\\p{Extended_Pictographic}\\uFE0F]*)";
const NOT_A_QUESTION = "(?![^.!?…\\n]*\\?)";
const AFTER_PLEASE = "(?<=(?<![\\p{L}])por favor,?\\s+)";
// "Pase lo que pase" is not an order, and neither are "pase de abordar" and "haga frío o calor".
const NOT_AN_IDIOM = "(?!\\s+(?:lo que|quien|cuando|como|donde|de|frío|calor)(?![\\p{L}]))";

const informal = [
  // "Hablar de tú" talks about the register. As "yours", it would be "de ti". And "haz de His" is a part of the heart.
  wholeWords(
    `(?<!(?<![\\p{L}])de\\s+)tú|haz(?!\\s+de(?!\\p{L}))|${anyOf(informalWords.filter((word) => word !== "tú"))}`,
  ),
  wholeWords(`${OPENING}${anyOf(informalOpenings)}${NOT_A_QUESTION}`),
  wholeWords(`${AFTER_PLEASE}${anyOf(informalRequests)}`),
];

// "Toma de muestras" and "espera de 10 minutos" are nouns.
const doubtful = wholeWords(`${OPENING}${anyOf(Object.keys(doubtfulOpenings))}(?!\\s+de(?!\\p{L}))${NOT_A_QUESTION}`);

const formal = [
  // The same for "hablar de usted" and "tratar de usted".
  wholeWords(`(?<!(?:habl|trat)\\p{L}*\\s+(?:de tú o\\s+)?de\\s+)${anyOf(formalWords)}`),
  wholeWords(`(?<!(?<![\\p{L}])que\\s+)${anyOf(formalOrders)}`),
  wholeWords(`${OPENING}${anyOf(formalOpenings)}${NOT_AN_IDIOM}${NOT_A_QUESTION}`),
  wholeWords(`${AFTER_PLEASE}${anyOf(formalRequests)}`),
];

const find = (text: string, patterns: RegExp[]): Marker[] => patterns.flatMap((pattern) => findAll(text, pattern));

const findDoubtful = (text: string): Match[] =>
  findAll(text, doubtful).map(({ start, end, found }) => {
    const hint = doubtfulOpenings[found.toLowerCase()];
    return { start, end, severity: "warning", ...(hint === undefined ? {} : { hint }) };
  });

/**
 * The "su" of "Hola, señora Ortega. Su cita es el jueves". Nobody else has been named yet, so it can
 * only be de usted. In "Hablé con Ana y su cita es el lunes" it is Ana's.
 */
function openingSu(text: string): Marker[] {
  let canBeName = false;
  for (const { 0: found, index } of text.matchAll(/[\p{L}\p{N}]+/gu)) {
    const end = index + found.length;
    const word = found.toLowerCase();
    if (word === "su" || word === "sus") return [{ start: index, end, found }];
    if (beforeFormalSu.has(word)) {
      canBeName = true;
    } else if (/^\p{Lu}/u.test(found) && (canBeName || /^\s*[,:]/.test(text.slice(end)))) {
      canBeName = true; // A first name can be followed by a last name.
    } else {
      return [];
    }
  }
  return [];
}

// "Una disculpa" is a noun, and people say it with usted too.
const informalAsk = wholeWords(`(?<!(?<!\\p{L})una\\s+)${anyOf(informalAsks)}`);
const formalAsk = wholeWords(anyOf(formalAsks));

/** How a person talks to whoever answers, or nothing if there is no sign of it, or signs of both. */
export function registerOf(message: string): "usted" | "tu" | undefined {
  const text = hideForeignText(compose(message).text);
  const tu = find(text, [...informal, informalAsk]).length > 0;
  const usted = find(text, [...formal, formalAsk]).length > 0;
  return tu === usted ? undefined : tu ? "tu" : "usted";
}

export const registerRules: readonly Rule[] = [
  {
    id: "register-tu-in-usted",
    severity: "error",
    find: ({ text, register }) => (register === "usted" ? [...find(text, informal), ...findDoubtful(text)] : []),
  },
  {
    id: "register-usted-in-tu",
    severity: "error",
    find: ({ text, register }) => (register === "tu" ? find(text, formal) : []),
  },
  {
    id: "register-mixed",
    severity: "error",
    find: ({ text, register }) => {
      if (register !== "auto") return [];
      const tu = find(text, informal);
      const usted = [...openingSu(text), ...find(text, formal)];
      const [firstTu, firstUsted] = [tu, usted].map((markers) => markers.toSorted((a, b) => a.start - b.start)[0]);
      if (!firstTu || !firstUsted) return [];
      // The reply picked a register when it started. What breaks it is everything in the other one.
      const [first, broken] = firstTu.start < firstUsted.start ? [firstTu, usted] : [firstUsted, tu];
      return broken.map(({ start, end }) => ({ start, end, hint: first.found }));
    },
  },
];
