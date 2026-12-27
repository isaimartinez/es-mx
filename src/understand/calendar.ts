// Days as whole numbers, so that adding seven is a week and no time zone can move a date.

const DAY = 86_400_000;

/** A day, counted from 1970-01-01. */
export type Day = number;
/** Whole days. `to` is not included. */
export type Stretch = { from: Day; to: Day };
export type YearMonthDay = { year: number; month: number; day: number };

/** What the clock on the wall says. `minute` counts from midnight. */
export type LocalNow = { today: Day; minute: number };

export const dayOf = ({ year, month, day }: YearMonthDay): Day => Date.UTC(year, month - 1, day) / DAY;

export const partsOf = (day: Day): YearMonthDay => {
  const date = new Date(day * DAY);
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
};

/** 0 is Sunday, as in Date.getUTCDay(). */
export const weekdayOf = (day: Day): number => new Date(day * DAY).getUTCDay();

/** Date.UTC turns February 30 into March 2. This says that it does not exist. */
export function exists(date: YearMonthDay): boolean {
  const real = partsOf(dayOf(date));
  return real.year === date.year && real.month === date.month && real.day === date.day;
}

/** Without a year, February 29 can exist: some years have it. */
export const canExist = ({ year = 2024, month, day }: Omit<YearMonthDay, "year"> & { year?: number | undefined }) =>
  exists({ year, month, day });

/** The week starts on Monday. */
export const mondayOf = (day: Day): Day => day - ((weekdayOf(day) + 6) % 7);

export const oneDay = (day: Day): Stretch => ({ from: day, to: day + 1 });

/** The month `offset` months after this one. */
export const monthAfter = (year: number, month: number, offset: number) => {
  const index = year * 12 + month - 1 + offset;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
};

/** The first day of the next month, which is where this one ends. */
export const endOfMonth = (year: number, month: number): Day => dayOf({ ...monthAfter(year, month, 1), day: 1 });

/** "2027-03-11T17:00", in the local time of the layer. */
export const localTime = (day: Day, minute = 0): string =>
  new Date(day * DAY + minute * 60_000).toISOString().slice(0, 16);

/** Reads the clock of a time zone. It fails here if the time zone does not exist. */
export function clockIn(timezone: string): (now: Date) => LocalNow {
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    calendar: "gregory",
    numberingSystem: "latn",
    hourCycle: "h23",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
  });
  return (now) => {
    const parts = format.formatToParts(now);
    const read = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value);
    return {
      today: dayOf({ year: read("year"), month: read("month"), day: read("day") }),
      minute: read("hour") * 60 + read("minute"),
    };
  };
}
