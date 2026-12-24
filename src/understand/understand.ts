import type { Span } from "../check/engine.ts";
import { blank, compose, hideAddresses } from "../check/text.ts";
import { clockIn } from "./calendar.ts";
import { findIds, type IdReading } from "./ids.ts";
import { findMoney, type MoneyReading } from "./money.ts";
import { type Confidence, findTimes } from "./times.ts";

export type { Confidence } from "./times.ts";

type Found = {
  /** What the person wrote. */
  text: string;
  /** Positions in the original text, so that `original.slice(start, end)` is `text`. */
  span: Span;
  /** "high" is one clear reading, "medium" the likeliest one, and "low" one that needs an answer first. */
  confidence: Confidence;
  /** The question to ask, in Spanish. It is there whenever `confidence` is not "high". */
  clarify?: string;
};

/** From `start` until just before `end`, in the local time of the layer: "2027-03-11T17:00". */
export type TimeMention = Found & {
  /** Nothing when the date does not exist or nobody can know it, or when it has no beginning. */
  start: string | null;
  /** Nothing in those same cases, or when it has no end: "a partir del jueves". */
  end: string | null;
};
export type MoneyMention = Found & Pick<MoneyReading, "amount" | "currency">;
type WithoutPosition<T> = T extends unknown ? Omit<T, "start" | "end" | "confidence" | "clarify"> : never;
export type IdMention = Found & WithoutPosition<IdReading>;

export type Understood = { times: TimeMention[]; money: MoneyMention[]; ids: IdMention[] };

export type UnderstandOptions = {
  /** Required, because a hidden clock makes tests, and bugs, impossible to repeat. */
  now: Date;
  timezone?: string;
};

export const DEFAULT_TIMEZONE = "America/Mexico_City";

/** Text and `now` in; times, money and IDs out, each in the order of the text. Pure. */
export function understand(original: string, { now, timezone = DEFAULT_TIMEZONE }: UnderstandOptions): Understood {
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) throw new TypeError("now must be a valid Date");
  const local = clockIn(timezone)(now);
  const { text, positionOf } = compose(original);

  const place = (start: number, end: number) => {
    const span = { start: positionOf(start), end: positionOf(end) };
    return { text: original.slice(span.start, span.end), span };
  };
  // What one reader takes, the next one does not see: the digits of a phone are not an hour.
  let left = hideAddresses(text);
  const hide = (found: readonly { start: number; end: number }[]) => {
    for (const { start, end } of found) left = left.slice(0, start) + blank(left.slice(start, end)) + left.slice(end);
  };

  const ids = findIds(left, local.today);
  hide(ids);
  const money = findMoney(left);
  hide(money);
  const times = findTimes(left, local);

  return {
    times: times.map(({ start, end, from, to, ...rest }) => ({ ...place(start, end), start: from, end: to, ...rest })),
    money: money.map(({ start, end, ...rest }) => ({ ...place(start, end), ...rest })),
    ids: ids.map(({ start, end, ...rest }) => ({ ...place(start, end), ...rest })),
  };
}
