import test from "node:test";
import assert from "node:assert/strict";
import { loadSrc } from "./helpers.mjs";

const V = await loadSrc("lib/inputValidation.js");
const F = await loadSrc("lib/fractions.js");

test("decimal válido com vírgula e com ponto", () => {
  assert.deepEqual(V.validateDecimalInput("0,75").value, F.frac(3, 4));
  assert.deepEqual(V.validateDecimalInput("0.75").value, F.frac(3, 4));
  assert.deepEqual(V.validateDecimalInput(" 2,5 ").value, F.frac(5, 2));
  assert.equal(V.validateDecimalInput("0,75").ok, true);
});

test("decimal com muitas casas ou valores grandes é rejeitado com mensagem", () => {
  const many = V.validateDecimalInput("0,123456789");
  assert.equal(many.ok, false);
  assert.match(many.error, /6 casas decimais/);
  const big = V.validateDecimalInput("123456789");
  assert.equal(big.ok, false);
  assert.match(big.error, /6 algarismos/);
  assert.equal(V.validateDecimalInput("1,123456").ok, true);
});

test("entradas incompletas ou inválidas não convertem silenciosamente", () => {
  assert.equal(V.validateDecimalInput("").empty, true);
  assert.equal(V.validateDecimalInput("").value, null);
  assert.equal(V.validateDecimalInput("-").ok, false);
  assert.equal(V.validateDecimalInput("1,").ok, false);
  assert.equal(V.validateDecimalInput("1.").ok, false);
  assert.equal(V.validateDecimalInput("1,2,3").ok, false);
  assert.equal(V.validateDecimalInput("abc").ok, false);
  assert.equal(V.validateDecimalInput("1e3").ok, false);
});

test("porcentagem usa os mesmos limites e converte para fração", () => {
  assert.deepEqual(V.validateDecimalInput("25", { allowPercent: true }).value, F.frac(1, 4));
  assert.deepEqual(V.validateDecimalInput("12,5%", { allowPercent: true }).value, F.frac(1, 8));
  assert.equal(V.validateDecimalInput("12,1234567", { allowPercent: true }).ok, false);
});

test("resposta livre aceita fração ou decimal e rejeita entradas fora dos limites", () => {
  assert.deepEqual(V.validateAnswerInput("3/4").value, F.frac(3, 4));
  assert.deepEqual(V.validateAnswerInput("0,75").value, F.frac(3, 4));
  assert.deepEqual(V.validateAnswerInput("45").value, F.frac(45, 1));
  assert.equal(V.validateAnswerInput("3/0").ok, false);
  assert.match(V.validateAnswerInput("3/0").error, /zero/);
  assert.equal(V.validateAnswerInput("1/12345").ok, false);
  assert.equal(V.validateAnswerInput("1234567/3").ok, false);
  assert.equal(V.validateAnswerInput("3/").ok, false);
  assert.equal(V.validateAnswerInput("").empty, true);
});