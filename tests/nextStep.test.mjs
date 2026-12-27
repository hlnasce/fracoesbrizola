import test from "node:test";
import assert from "node:assert/strict";
import { loadSrc } from "./helpers.mjs";

const { nextStepSuggestion } = await loadSrc("lib/nextStep.js");

const empty = { visited: [], skills: {} };

test("sem respostas registradas, sugere começar ou fazer o diagnóstico", () => {
  const start = nextStepSuggestion(empty);
  assert.equal(start.slug, "descobrindo-as-fracoes");
  assert.match(start.text, /diagnóstic/);

  const visited = nextStepSuggestion({ visited: ["descobrindo-as-fracoes"], skills: {} });
  assert.equal(visited.slug, "centro-de-dominio");
  assert.match(visited.text, /já explorou/);
});

test("habilidade abaixo de 80% vira a próxima prática sugerida", () => {
  const s = nextStepSuggestion({
    visited: ["descobrindo-as-fracoes"],
    skills: {
      conceito: { correct: 5, total: 5 },
      comparacao: { correct: 1, total: 4 },
    },
  });
  assert.equal(s.slug, "comparador-de-fracoes");
  assert.match(s.text, /já vai bem em conceito de fração/);
  assert.match(s.text, /comparação e reta numérica/);
  assert.match(s.text, /25% de acerto/);
  assert.match(s.cta, /Praticar/);
});

test("não sugere repetir conteúdo dominado quando há habilidade ainda não praticada", () => {
  const s = nextStepSuggestion({
    visited: [],
    skills: { conceito: { correct: 4, total: 4 } },
  });
  assert.notEqual(s.slug, "descobrindo-as-fracoes");
  assert.match(s.text, /já vai bem nos conteúdos praticados/);
});

test("todas as habilidades dominadas sugerem a Arena para revisão", () => {
  const skills = {};
  for (const id of ["conceito", "equivalencia", "comparacao", "operacoes", "multiplicacao", "divisao", "conversoes"]) {
    skills[id] = { correct: 5, total: 5 };
  }
  const s = nextStepSuggestion({ visited: [], skills });
  assert.equal(s.slug, "arena-dos-desafios");
  assert.match(s.text, /Arena dos Desafios/);
});

test("a sugestão usa apenas dados registrados e nunca bloqueia", () => {
  const s = nextStepSuggestion(empty);
  assert.ok(s.text.length > 20);
  assert.ok(s.slug);
  assert.ok(s.cta);
});