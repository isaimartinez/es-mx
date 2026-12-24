// Which times a person rules out, as in "el jueves no puedo". It looks for closed lists of words in
// the same clause, so it misses some. A miss is a time read as before.

import { anyOf } from "../check/text.ts";
import {
  aboutSomethingElse,
  afterNo,
  beforeNo,
  cannot,
  coming,
  newIdea,
  notReally,
  notThis,
} from "../data/negation.ts";

export type TimeInText = {
  start: number;
  end: number;
  /** "En la tarde" and "a las 5" do not say a day. */
  hasDay: boolean;
};

const word = (source: string) => `(?<!\\p{L})(?:${source})(?!\\p{L})`;
const LINK = "(?:(?:para|pa|pa['’]?l|en|a|por|de|del|el|la|este|esta|como)\\s+)*";

const BREAK = new RegExp(`[.,;:!?¿¡()\\n]|${word(anyOf(newIdea))}`, "gu");
const NEGATION = new RegExp(word(`(?<cannot>${anyOf(cannot)})|(?<notThis>${anyOf(notThis)})|no|tampoco`), "gu");
const SOMETHING_ELSE = new RegExp(`^\\s+(?:a\\s+)?${anyOf(aboutSomethingElse)}(?!\\p{L})`, "u");
const NOT_REALLY = new RegExp(`(?:¿|(?<!\\p{L})${anyOf(notReally)})\\s*$`, "u");
const ENDS_IDEA = new RegExp(`^\\s*(?:${anyOf(coming)}(?!\\p{L}).*|${anyOf(afterNo)}\\s*)?$`, "su");

const TIME_THEN_NO = new RegExp(`^\\s+(?:${anyOf(beforeNo)}\\s+)*$`, "u");
const NO_THEN_TIME = new RegExp(`^\\s+${LINK}$`, "u");
const AND = new RegExp(`^\\s+(?:y|o|u|ni)\\s+${LINK}$`, "u");
/** "El viernes sí" */
const YES = /^\s+(?:yo\s+)?si(?=\s*(?:$|[.,;!?])|\s+(?:puedo|podria|se|me)(?!\p{L}))/u;
/** "No puedo hasta el jueves" is a yes for that day, and "no puedo desde el lunes" says since when. */
const LIMIT = /^(?:hasta|desde)\s/;

/** The positions in `times` of the ones that are ruled out. `text` is without accents. */
export function findDenied(text: string, times: readonly TimeInText[]): Set<number> {
  const denied = new Set<number>();
  if (times.length === 0) return denied;

  const breaks = [...text.matchAll(BREAK)]
    .map(({ 0: found, index }) => ({ start: index, end: index + found.length }))
    // The points of "5 p.m." do not end anything.
    .filter(({ start }) => !times.some((time) => start >= time.start && start < time.end));
  let from = 0;
  let next = 0;
  for (const { start: to, end } of [...breaks, { start: text.length, end: text.length }]) {
    const inside: number[] = [];
    while (next < times.length && (times[next]?.start ?? 0) < to) inside.push(next++);
    if (inside.length > 0) readClause(text, times, inside, { from, to }, denied);
    from = end;
  }
  return denied;
}

function readClause(
  text: string,
  times: readonly TimeInText[],
  inside: readonly number[],
  { from, to }: { from: number; to: number },
  denied: Set<number>,
): void {
  const between = (a: number | undefined, b: number | undefined) =>
    text.slice(times[a ?? -1]?.end ?? to, times[b ?? -1]?.start ?? from);
  const deny = (position: number, step: 1 | -1) => {
    for (let at = position; ; at += step) {
      const time = times[inside[at] ?? -1];
      if (!time || YES.test(text.slice(time.end, to + 1))) return;
      denied.add(inside[at] ?? -1);
      const gap = step === 1 ? between(inside[at], inside[at + 1]) : between(inside[at - 1], inside[at]);
      if (!AND.test(gap)) return;
    }
  };

  for (const match of text.slice(from, to).matchAll(NEGATION)) {
    const start = from + match.index;
    const end = start + match[0].length;
    const rest = text.slice(end, to);
    if (NOT_REALLY.test(text.slice(Math.max(0, start - 12), start)) || SOMETHING_ELSE.test(rest)) continue;

    const nextOne = inside.findIndex((index) => (times[index]?.start ?? 0) >= end);
    const lastOne = (nextOne === -1 ? inside.length : nextOne) - 1;
    const [last, following] = [times[inside[lastOne] ?? -1], times[inside[nextOne] ?? -1]];
    const comesAfter = last !== undefined && TIME_THEN_NO.test(text.slice(last.end, start));
    const isRight = following !== undefined && NO_THEN_TIME.test(text.slice(end, following.start));
    const canDenyNext = following !== undefined && !LIMIT.test(text.slice(following.start));

    if (match.groups?.cannot !== undefined) {
      if (comesAfter) {
        deny(lastOne, -1);
        // "El jueves no puedo en la mañana"
        if (canDenyNext && isRight && !following.hasDay) deny(nextOne, 1);
      } else if (following !== undefined) {
        if (canDenyNext) deny(nextOne, 1);
      } else if (last !== undefined && ENDS_IDEA.test(rest)) deny(lastOne, -1);
      continue;
    }
    // "¿El jueves no?" asks for that day.
    const closes = ENDS_IDEA.test(rest) && text[to] !== "?";
    if (match.groups?.notThis === undefined && comesAfter && (closes || isRight)) deny(lastOne, -1);
    if (isRight && canDenyNext) deny(nextOne, 1);
  }
}
