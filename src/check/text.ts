// Helpers to look at a text without ever moving a position: everything here keeps the length.

/** A character that is not a letter, a digit or a space, so no pattern can match across it. */
const BLANK = "\uFFFC";

export const blank = (text: string) => text.replace(/[^\n]/g, BLANK);

// Each kind of quote closes with its own mark, and never across an empty line, so that a mark
// left open cannot hide the rest of the reply. The single ones need a space around them,
// because "pa'l" and "pa’ la casa" use the same character.
const QUOTES = [
  /"(?:(?!\n\s*\n)[^"])+"/g,
  /“(?:(?!\n\s*\n)[^”])+”/g,
  /«(?:(?!\n\s*\n)[^»])+»/g,
  /‘(?:(?!\n\s*\n)[^’])+’/g,
  /(?<![\p{L}\p{N}])'(?=\S)(?:(?!\n\s*\n)[^'])+(?<=\S)'(?![\p{L}\p{N}])/gu,
];

const ADDRESS = /(?:https?:\/\/|www\.)[^\s)]+|(?<![\w.+-])[\w.+-]+@[\w-]+(?:\.[\w-]+)+/gi;

/** Links and email addresses, whose digits mean nothing. */
export const hideAddresses = (text: string) => text.replace(ADDRESS, blank);

const WRAPPED = /^\s*(?:"[^"]*"|“[^“”]*”|«[^«»]*»)\s*$/;

/** What is not the reply speaking: quoted text, addresses, and gaps such as "[tu nombre]". */
export function hideForeignText(text: string): string {
  // Models often put quotes around the whole reply. That is the reply, not something it quotes.
  let result = WRAPPED.test(text) ? text.replace(/["“”«»]/g, BLANK) : text;
  for (const quote of QUOTES) result = result.replace(quote, blank);
  return (
    hideAddresses(result)
      // Ported from Sinred, evals/check.ts at 596dd7d (MIT, same owner): a gap is for the person to
      // fill in. The text of a link, "[texto](https://...)", is read by everyone, so it stays.
      .replace(/\[[^\]\n]*\](?!\()/g, blank)
  );
}

/** The text with composed accents, and where each position was in the original. */
export function compose(original: string): { text: string; positionOf: (index: number) => number } {
  if (original === original.normalize("NFC")) return { text: original, positionOf: (index) => index };
  let text = "";
  const positions: number[] = [];
  for (const { 0: piece, index } of original.matchAll(/\P{M}\p{M}*|\p{M}+/gu)) {
    const composed = piece.normalize("NFC");
    for (let offset = 0; offset < composed.length; offset++) positions.push(index + Math.min(offset, piece.length));
    text += composed;
  }
  positions.push(original.length);
  return { text, positionOf: (index) => positions[index] ?? original.length };
}

/**
 * Lower case and without accents, in the same positions. The rules about language never use this:
 * it is only to see that the "miercoles" someone typed is the "miércoles" of the reply.
 */
export const fold = (text: string) =>
  text.replace(/\p{L}/gu, (letter) => {
    const plain = letter.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
    return plain.length === letter.length ? plain : letter;
  });

const literal = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Any of these words or phrases, as the inside of a regular expression. The longest one wins. */
export const anyOf = (phrases: readonly string[]) =>
  `(?:${[...phrases]
    .sort((a, b) => b.length - a.length)
    .map((phrase) => literal(phrase).replaceAll(" ", "\\s+"))
    .join("|")})`;

/** JavaScript's \b does not know accents: it sees the end of a word in the middle of "después". */
export const wholeWords = (source: string, flags = "giu") =>
  new RegExp(`(?<![\\p{L}\\p{N}_])(?:${source})(?![\\p{L}\\p{N}_])`, flags);

/** "TI", "OS" and "SOS" are not "ti", "os" and "sos". In a text all in capitals nobody can tell. */
const isAcronym = (word: string, text: string) => /^(?:TI|TE|OS|SOS)$/.test(word) && /\p{Ll}/u.test(text);

export type Sentence = { start: number; end: number; text: string };

export function sentencesOf(text: string): Sentence[] {
  const sentences: Sentence[] = [];
  let from = 0;
  const add = (to: number) => {
    const piece = text.slice(from, to);
    const start = from + (piece.length - piece.trimStart().length);
    const trimmed = piece.trim();
    if (/\p{L}/u.test(trimmed)) sentences.push({ start, end: start + trimmed.length, text: trimmed });
    from = to;
  };
  for (const { 0: mark, index } of text.matchAll(/[.!?…]+(?=\s|$)|\n+/g)) add(index + mark.length);
  add(text.length);
  return sentences;
}

/** Everything that matches, except acronyms. */
export const findAll = (text: string, pattern: RegExp): { start: number; end: number; found: string }[] =>
  [...text.matchAll(pattern)]
    .filter(({ 0: found }) => !isAcronym(found, text))
    .map(({ 0: found, index }) => ({ start: index, end: index + found.length, found }));

/** Finds each group of words, and says what to use instead. */
export function vocabulary(groups: readonly (readonly [words: readonly string[], better: string])[]) {
  const patterns = groups.map(([words, hint]) => ({ pattern: wholeWords(anyOf(words)), hint }));
  return (text: string) =>
    patterns.flatMap(({ pattern, hint }) => findAll(text, pattern).map(({ start, end }) => ({ start, end, hint })));
}
