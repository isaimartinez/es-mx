import type { TimeMention } from "../src/index.ts";
import { type Understood, understand } from "../src/understand/understand.ts";

/** Tuesday, March 9, 2027, at 10:00 in Mexico City. */
export const NOW = "2027-03-09T10:00-06:00";

export const read = (text: string, now = NOW, timezone?: string): Understood =>
  understand(text, { now: new Date(now), ...(timezone !== undefined && { timezone }) });

const NEXT_MINUTE = 60_000;
const DAY = 86_400_000;
const utc = (local: string) => Date.parse(`${local}Z`);
const dayBefore = (local: string) => new Date(utc(local) - DAY).toISOString().slice(0, 10);

/**
 * The way docs/understand.md writes a reading: "2027-03-11", "2027-03-11 to 2027-03-13" with both
 * days included, "2027-03-11 17:00", "2027-03-11 12:00 to 19:00", "from 2027-03-11" or "no date".
 */
export function when({ start, end }: Pick<TimeMention, "start" | "end">): string {
  if (start === null) return end === null ? "no date" : `until ${end}`;
  const [day = "", time = ""] = start.split("T");
  const from = time === "00:00" ? day : `${day} ${time}`;
  if (end === null) return `from ${from}`;
  if (utc(end) - utc(start) === NEXT_MINUTE) return `${day} ${time}`;
  const [lastDay = "", lastTime = ""] = end.split("T");
  if (time === "00:00" && lastTime === "00:00") {
    return dayBefore(end) === day ? day : `${day} to ${dayBefore(end)}`;
  }
  if (lastDay === day) return `${day} ${time} to ${lastTime}`;
  if (lastTime === "00:00") return `${day} ${time} to ${dayBefore(end) === day ? "" : `${dayBefore(end)} `}24:00`;
  return `${day} ${time} to ${lastDay} ${lastTime}`;
}

/** Each time as one line: "el jueves: 2027-03-11, high". */
export const timesOf = (text: string, now?: string, timezone?: string): string[] =>
  read(text, now, timezone).times.map((time) => `${time.text}: ${when(time)}, ${time.confidence}`);
