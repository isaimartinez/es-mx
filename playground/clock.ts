// `<input type="datetime-local">` has no time zone, and the library takes a Date. The page reads
// everything in the time of Mexico City, wherever the person is.
export const TIMEZONE = "America/Mexico_City";

// The Swedish format is the one that looks like ISO: "2027-03-09 10:00".
const wall = new Intl.DateTimeFormat("sv-SE", { timeZone: TIMEZONE, dateStyle: "short", timeStyle: "short" });

/** What the clocks of Mexico City say, as in "2027-03-09T10:00". */
export const toWall = (date: Date): string => wall.format(date).replace(" ", "T");

/** The opposite: the moment when the clocks of Mexico City say that. */
export function fromWall(local: string): Date {
  const asUtc = Date.parse(`${local}Z`);
  const offsetAt = (moment: number) => Date.parse(`${toWall(new Date(moment))}Z`) - moment;
  // Twice, because the first offset can be the one from the other side of a change of time.
  return new Date(asUtc - offsetAt(asUtc - offsetAt(asUtc)));
}
