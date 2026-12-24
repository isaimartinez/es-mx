// The format of each ID. All of them are made up: the letters are X, and the
// phones have 0000 after the area code.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { read } from "./understand-helpers.ts";

type Table = readonly (readonly [text: string, ...ids: string[]])[];

const reads = (table: Table) => {
  for (const [text, ...ids] of table) {
    test(`${text} -> ${ids.length === 0 ? "nothing" : ids.join(" | ")}`, () => {
      assert.deepEqual(
        read(text).ids.map((id) => `${id.text}: ${id.kind} ${id.value}, ${id.confidence}`),
        ids,
      );
    });
  }
};

describe("CURP", () => {
  reads([
    ["XAXX850315MDFXXX09", "XAXX850315MDFXXX09: curp XAXX850315MDFXXX09, high"],
    ["mi curp es xaxx850315mdfxxx09.", "xaxx850315mdfxxx09: curp XAXX850315MDFXXX09, high"],
    // SAT accepts X in position 11, and the Instructivo does not.
    ["XAXX850315XDFXXX09", "XAXX850315XDFXXX09: curp XAXX850315XDFXXX09, high"],
    ["XXXX850315HNEXXX09", "XXXX850315HNEXXX09: curp XXXX850315HNEXXX09, high"],
    // Position 17 says the century: only 2000 had a February 29, and nobody was born in 2085.
    ["XAXX000229MDFXXXA9", "XAXX000229MDFXXXA9: curp XAXX000229MDFXXXA9, high"],
    ["XAXX000229MDFXXX09", "XAXX000229MDFXXX09: curp null, low"],
    ["XAXX850315MDFXXXA9", "XAXX850315MDFXXXA9: curp null, low"],
    ["XAXX270309MDFXXXA9", "XAXX270309MDFXXXA9: curp XAXX270309MDFXXXA9, high"],
    ["XAXX270310MDFXXXA9", "XAXX270310MDFXXXA9: curp null, low"],
    ["XAXX850230MDFXXX09", "XAXX850230MDFXXX09: curp null, low"],
    // Nothing: another state, month, sex, vowel, position 17, last digit and length
    ["XAXX850315MZZXXX09"],
    ["XAXX851315MDFXXX09"],
    ["XAXX850315ADFXXX09"],
    ["XBXX850315MDFXXX09"],
    ["XAXX850315MDFXXXK9"],
    ["XAXX850315MDFXXX0A"],
    ["XAXX850315MDFAXX09"],
    ["XAXX850315MDFXXX0"],
    ["XAXX850315MDFXXX099"],
  ]);
});

describe("RFC", () => {
  reads([
    ["XAXX850315XX1", "XAXX850315XX1: rfc XAXX850315XX1, high"],
    ["XXX850315XX1", "XXX850315XX1: rfc XXX850315XX1, high"],
    ["mi rfc: xaxx-850315-xxa", "xaxx-850315-xxa: rfc XAXX850315XXA, high"],
    ["ñ&x850315xx1", "ñ&x850315xx1: rfc Ñ&X850315XX1, high"],
    // It does not say the century, and 2000 had a February 29.
    ["XAXX000229XX1", "XAXX000229XX1: rfc XAXX000229XX1, high"],
    ["XAXX850229XX1", "XAXX850229XX1: rfc null, low"],
    // Nothing: another month, last character and length
    ["XAXX851315XX1"],
    ["XAXX850315XXB"],
    ["XX850315XX1"],
    ["XAXX850315"],
  ]);

  test("says if it is a person or a company, and that the check digit was not checked", () => {
    const [person, company] = read("XAXX850315XX1 y XXX850315XX1").ids;
    assert.deepEqual(person, {
      text: "XAXX850315XX1",
      span: { start: 0, end: 13 },
      kind: "rfc",
      holder: "person",
      checkDigit: "unverified",
      value: "XAXX850315XX1",
      confidence: "high",
    });
    assert.equal(company?.kind === "rfc" && company.holder, "company");
    const [curp] = read("XAXX850315MDFXXX09").ids;
    assert.equal(curp?.kind === "curp" && curp.checkDigit, "unverified");
  });
});

describe("phone", () => {
  const phone = (text: string) => `${text}: phone 5500001234, high`;
  reads([
    ["55 0000 1234", phone("55 0000 1234")],
    ["(55) 0000-1234", phone("(55) 0000-1234")],
    ["550-000-1234", phone("550-000-1234")],
    ["55 00 00 12 34", phone("55 00 00 12 34")],
    ["Mi cel es 5500001234.", phone("5500001234")],
    ["+52 55 0000 1234", phone("+52 55 0000 1234")],
    ["+525500001234", phone("+525500001234")],
    ["525500001234", phone("525500001234")],
    // Nothing: another country, old prefixes, other lengths, other numbers, and a date
    ["+1 55 0000 1234"],
    ["+34 55 0000 1234"],
    ["+345500001234"],
    ["044 55 0000 1234"],
    ["+52 1 55 0000 1234"],
    ["55 0000 123"],
    ["550000123456789"],
    ["Mi folio es 5500001234"],
    ["2027 03 11 10"],
  ]);
});

describe("postal code", () => {
  reads([
    ["C.P. 06700", "06700: postal-code 06700, high"],
    ["cp 06700", "06700: postal-code 06700, high"],
    ["Mi código postal es 06700", "06700: postal-code 06700, high"],
    // Without the words it asks.
    ["06700", "06700: postal-code 06700, medium"],
    ["Colonia Inventada, 06700", "06700: postal-code 06700, medium"],
    // Nothing
    ["C.P. 0670"],
    ["C.P. 067000"],
    ["Mi folio es 06700"],
    ["Pagué 15000"],
    ["$15000"],
    ["15000 pesos"],
  ]);
});
