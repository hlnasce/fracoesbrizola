import test from "node:test";
import assert from "node:assert/strict";
import { loadSrc } from "./helpers.mjs";

const F = await loadSrc("lib/fractions.js");
const f = F.frac;

test("número misto simplifica a parte fracionária", () => {
  assert.deepEqual(F.toMixed(f(1, 2)), { whole: 0, n: 1, d: 2 });
  assert.deepEqual(F.toMixed(f(3, 4)), { whole: 0, n: 3, d: 4 });
  assert.deepEqual(F.toMixed(f(6, 4)), { whole: 1, n: 1, d: 2 });
  assert.deepEqual(F.toMixed(f(7, 4)), { whole: 1, n: 3, d: 4 });
  assert.deepEqual(F.toMixed(f(2, 1)), { whole: 2, n: 0, d: 1 });
  assert.deepEqual(F.toMixed(f(0, 3)), { whole: 0, n: 0, d: 1 });
  assert.deepEqual(F.toMixed(f(-7, 4)), { whole: -1, n: 3, d: 4 });
  assert.deepEqual(F.toMixed(f(-6, 4)), { whole: -1, n: 1, d: 2 });
  assert.deepEqual(F.toMixed(f(-1, 2)), { whole: 0, n: 1, d: 2 });
  assert.deepEqual(F.toMixed(f(-3, 4)), { whole: 0, n: 3, d: 4 });
  assert.deepEqual(F.toMixed(f(10, 5)), { whole: 2, n: 0, d: 1 });
});

test("formatação do número misto", () => {
  assert.equal(F.formatMixed(f(1, 2)), "1/2");
  assert.equal(F.formatMixed(f(3, 4)), "3/4");
  assert.equal(F.formatMixed(f(6, 4)), "1 1/2");
  assert.equal(F.formatMixed(f(7, 4)), "1 3/4");
  assert.equal(F.formatMixed(f(2, 1)), "2");
  assert.equal(F.formatMixed(f(0, 3)), "0");
  assert.equal(F.formatMixed(f(-7, 4)), "-(1 3/4)");
  assert.equal(F.formatMixed(f(-1, 2)), "-1/2");
  assert.equal(F.formatMixed(f(-3, 4)), "-3/4");
  assert.equal(F.formatMixed(f(-2, 1)), "-2");
  assert.equal(F.formatMixed(f(12, 8)), "1 1/2");
});

test("aritmética exata e limites", () => {
  assert.deepEqual(F.add(f(1, 3), f(1, 6)), f(1, 2));
  assert.deepEqual(F.sub(f(3, 4), f(3, 4)), f(0, 1));
  assert.deepEqual(F.mul(f(2, 3), f(3, 4)), f(1, 2));
  assert.deepEqual(F.div(f(3, 4), f(1, 4)), f(3, 1));
  assert.equal(F.div(f(3, 4), f(0, 1)), null);
  assert.equal(F.div(f(3, 4), null), null);
  assert.equal(F.frac(1, 0), null);
  assert.equal(F.compare(f(2, 4), f(1, 2)), 0);
  assert.equal(F.compare(f(3, 4), f(2, 3)), 1);
  assert.equal(F.compare(f(1, 3), f(1, 2)), -1);
  assert.equal(F.compare(f(-1, 2), f(0, 1)), -1);
});

test("classificação e conversões", () => {
  assert.equal(F.classify(f(1, 4)), "unit");
  assert.equal(F.classify(f(3, 4)), "proper");
  assert.equal(F.classify(f(6, 4)), "improper");
  assert.equal(F.classify(f(4, 4)), "apparent");
  assert.equal(F.classify(f(0, 5)), "zero");
  assert.equal(F.toDecimalString(f(3, 4)), "0,75");
  assert.equal(F.toDecimalString(f(1, 3)), "0,333333…");
  assert.equal(F.toPercentString(f(3, 4)), "75%");
  assert.deepEqual(F.parseDecimal("0,75"), f(3, 4));
  assert.deepEqual(F.parseDecimal("0.75"), f(3, 4));
  assert.deepEqual(F.parseDecimal("0001,5"), f(3, 2));
  assert.deepEqual(F.parsePercent("25%"), f(1, 4));
  assert.equal(F.parseDecimal("abc"), null);
  assert.equal(F.parseDecimal("1,1234567"), null, "mais de 6 casas decimais");
  assert.equal(F.parseDecimal("1234567"), null, "mais de 6 algarismos inteiros");
  assert.deepEqual(F.parseDecimal("1,123456"), F.simplify(f(1123456, 1000000)));
  assert.deepEqual(F.parseDecimal("999999,999999"), f(999999999999, 1000000));
  assert.equal(F.isTerminating(f(1, 8)), true);
  assert.equal(F.isTerminating(f(1, 3)), false);
  assert.deepEqual(F.simplify(f(6, 4)), f(3, 2));
});