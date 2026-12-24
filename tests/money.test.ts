// Amounts, and the numbers that are not one. All the messages are made up.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { read } from "./understand-helpers.ts";

type Table = readonly (readonly [text: string, ...amounts: string[]])[];

const reads = (table: Table) => {
  for (const [text, ...amounts] of table) {
    test(`${text} -> ${amounts.length === 0 ? "nothing" : amounts.join(" | ")}`, () => {
      const found = read(text).money.map(
        (money) => `${money.text}: ${money.amount} ${money.currency}, ${money.confidence}`,
      );
      assert.deepEqual(found, amounts);
    });
  }
};

describe("pesos", () => {
  reads([
    ["$2,500", "$2,500: 2500 MXN, high"],
    ["Son $ 2,500.50 pesos", "$ 2,500.50 pesos: 2500.5 MXN, high"],
    ["$2500", "$2500: 2500 MXN, high"],
    ["$2.5k", "$2.5k: 2500 MXN, high"],
    ["$500 mil", "$500 mil: 500000 MXN, high"],
    ["500 varos", "500 varos: 500 MXN, high"],
    ["un varo", "un varo: 1 MXN, high"],
    ["2 mil varos", "2 mil varos: 2000 MXN, high"],
    ["500 MXN", "500 MXN: 500 MXN, high"],
    ["quinientos pesos", "quinientos pesos: 500 MXN, high"],
    ["treinta y cinco pesos", "treinta y cinco pesos: 35 MXN, high"],
    ["un millón doscientos mil pesos", "un millón doscientos mil pesos: 1200000 MXN, high"],
    ["2 millones de pesos", "2 millones de pesos: 2000000 MXN, high"],
    ["De $500 a $800", "$500: 500 MXN, high", "$800: 800 MXN, high"],
    ["entre 2 y 500 pesos", "500 pesos: 500 MXN, high"],
    ["dos quinientos pesos", "quinientos pesos: 500 MXN, high"],
    ["$500 2 veces", "$500: 500 MXN, high"],
  ]);
});

describe("amounts that do not say that they are money", () => {
  reads([
    ["2 mil 500", "2 mil 500: 2500 MXN, medium"],
    ["dos mil quinientos", "dos mil quinientos: 2500 MXN, medium"],
    ["2 mil quinientos", "2 mil quinientos: 2500 MXN, medium"],
    ["2.5k", "2.5k: 2500 MXN, medium"],
    ["mil quinientos", "mil quinientos: 1500 MXN, medium"],
    ["cuesta dos mil veinte", "dos mil veinte: 2020 MXN, medium"],
    // The format of other countries
    ["$1.500", "$1.500: 1500 MXN, medium"],
    ["1.500,50 pesos", "1.500,50 pesos: 1500.5 MXN, medium"],
  ]);

  test("the question says the amount", () => {
    assert.equal(read("2 mil 500").money[0]?.clarify, "¿Serían $2,500 pesos?");
    assert.equal(read("1.500,50 pesos").money[0]?.clarify, "¿Serían $1,500.50 pesos?");
    assert.equal(read("1.500 dólares").money[0]?.clarify, "¿Serían 1,500 dólares?");
  });
});

describe("dollars are never pesos", () => {
  reads([
    ["50 dólares", "50 dólares: 50 USD, high"],
    ["50 dolares", "50 dolares: 50 USD, high"],
    ["$50 dólares", "$50 dólares: 50 USD, high"],
    ["50 dlls", "50 dlls: 50 USD, high"],
    ["US$50", "US$50: 50 USD, high"],
    ["USD 50", "USD 50: 50 USD, high"],
    ["$50 USD", "$50 USD: 50 USD, high"],
    ["2 mil dólares", "2 mil dólares: 2000 USD, high"],
    ["dos mil quinientos dólares", "dos mil quinientos dólares: 2500 USD, high"],
    ["$1.5k usd", "$1.5k usd: 1500 USD, high"],
  ]);
});

describe("nothing", () => {
  reads([
    ["Mil gracias"],
    ["Somos 2 mil personas"],
    ["En dos mil veintisiete"],
    ["Corrí 10k"],
    ["Una pantalla 4k"],
    ["Tiene un peso de 70 kilos"],
    ["50 euros"],
    ["€50"],
    ["500 pesos colombianos"],
    ["dos quinientos"],
    ["Me cobraron 500"],
    ["Mucho varo"],
    ["$0"],
    ["Tomo 500 mg"],
  ]);
});
