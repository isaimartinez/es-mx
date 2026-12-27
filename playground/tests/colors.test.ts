import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");

const color = (name: string): string => {
  const found = new RegExp(`--${name}: (#[0-9a-f]{6});`).exec(css)?.[1];
  assert.ok(found, `styles.css has no --${name}`);
  return found;
};

/** The formula of WCAG 2.2. */
function contrast(one: string, other: string): number {
  const light = (hex: string) => {
    const [r = 0, g = 0, b = 0] = [1, 3, 5].map((at) => {
      const part = Number.parseInt(hex.slice(at, at + 2), 16) / 255;
      return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [dark = 0, bright = 0] = [light(one), light(other)].sort((a, b) => a - b);
  return (bright + 0.05) / (dark + 0.05);
}

test("the formula gives the known values", () => {
  assert.equal(contrast("#000000", "#ffffff"), 21);
  assert.equal(contrast("#777777", "#ffffff").toFixed(2), "4.48");
});

// 4.5 is the minimum for text. The marks would need 3, and they are held to the same.
for (const [front, back] of [
  ["ink", "sheet"],
  ["ink", "wall"],
  ["muted", "sheet"],
  ["muted", "wall"],
  ["error", "sheet"],
  ["error", "wall"],
  ["warning", "sheet"],
  ["warning", "wall"],
  ["sheet", "band"],
  ["sheet", "ink"],
] as const)
  test(`${front} on ${back} can be read`, () => {
    const ratio = contrast(color(front), color(back));
    assert.ok(ratio >= 4.5, `${ratio.toFixed(2)} is less than 4.5`);
  });

test("the marks have the colors that were measured", () => {
  for (const [mark, name] of [
    ["error", "error"],
    ["warning", "warning"],
    ["clear", "ink"],
  ] as const) {
    const image = new RegExp(`--mark-${mark}: url\\("([^"]+)"\\)`).exec(css)?.[1] ?? "";
    const used = [...image.matchAll(/%23([0-9a-f]{6})/g)].map(([, hex]) => `#${hex}`);
    assert.deepEqual([...new Set(used)], [color(name)], mark);
  }
});

test("there is no color outside the list", () => {
  const outside = css.slice(css.indexOf("}", css.indexOf(":root {")));
  assert.deepEqual(outside.match(/#[0-9a-f]{3,8}\b(?![^{};]*\{)|rgba?\(|hsla?\(/gi) ?? [], []);
});
