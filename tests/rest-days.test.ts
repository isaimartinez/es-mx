// Article 74 of the Ley Federal del Trabajo, as docs/sources.md records it. The dates were taken
// from a calendar, not from the code.
import assert from "node:assert/strict";
import { test } from "node:test";
import { restDays } from "../src/index.ts";

const datesOf = (year: number) => restDays(year).days.map(({ date }) => date.slice(5));

for (const [year, ...dates] of [
  [2025, "01-01", "02-03", "03-17", "05-01", "09-16", "11-17", "12-25"],
  [2026, "01-01", "02-02", "03-16", "05-01", "09-16", "11-16", "12-25"],
  [2027, "01-01", "02-01", "03-15", "05-01", "09-16", "11-15", "12-25"],
  // The first of February is a Tuesday, and the first of November a Wednesday.
  [2028, "01-01", "02-07", "03-20", "05-01", "09-16", "11-20", "12-25"],
] as const) {
  test(`the rest days of ${year}`, () => assert.deepEqual(datesOf(year), dates));
}

test("October 1 is a rest day only every six years, and December 1 never is", () => {
  const withOctober = Array.from({ length: 20 }, (_, index) => 2020 + index).filter((year) =>
    datesOf(year).includes("10-01"),
  );
  assert.deepEqual(withOctober, [2024, 2030, 2036]);
  assert.ok(!datesOf(2030).includes("12-01"));
});

test("each day says its part of the law, and what it commemorates if it moves", () => {
  const { days } = restDays(2030);
  assert.deepEqual(
    days.map(({ part }) => part),
    ["I", "II", "III", "IV", "V", "VII", "VI", "VIII"],
  );
  assert.deepEqual(
    days.filter(({ commemorates }) => commemorates),
    [
      { date: "2030-02-04", part: "II", commemorates: "02-05" },
      { date: "2030-03-18", part: "III", commemorates: "03-21" },
      { date: "2030-11-18", part: "VI", commemorates: "11-20" },
    ],
  );
});

test("it says that it does not know the election days", () => {
  assert.equal(restDays(2027).electionDays, "unknown");
});

test("something that is not a year is an error", () => {
  for (const year of [Number.NaN, 27, 2027.5]) assert.throws(() => restDays(year), RangeError);
});
