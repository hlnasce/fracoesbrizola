import test from "node:test";
import assert from "node:assert/strict";
import { loadSrc } from "./helpers.mjs";

const C = await loadSrc("lib/challenge.js");

const VISUAL_KINDS = new Set(["circle", "tiles", "set", "line", null, undefined]);

function checkQuestion(q, label) {
  assert.equal(q.options.length, 4, `${label}: 4 opções`);
  assert.equal(new Set(q.options).size, 4, `${label}: opções distintas`);
  assert.ok(q.correct >= 0 && q.correct < q.options.length, `${label}: índice correto`);
  assert.ok(typeof q.prompt === "string" && q.prompt.length > 0, `${label}: enunciado`);
  assert.ok(typeof q.explanation === "string" && q.explanation.length > 0, `${label}: explicação`);
  assert.ok(q.hints && typeof q.hints.concept === "string" && q.hints.concept.length > 10, `${label}: dica conceitual`);
  assert.ok(
    q.hints && typeof q.hints.operation === "string" && q.hints.operation.length > 10,
    `${label}: dica operacional`
  );
  assert.ok(VISUAL_KINDS.has(q.visual?.kind), `${label}: visual permitido (${q.visual?.kind})`);
  assert.ok(q.skill, `${label}: habilidade`);
}

test("oito modalidades, seis questões cada, sempre válidas", () => {
  assert.equal(C.ARENA_MODES.length, 8);
  for (const mode of C.ARENA_MODES) {
    for (let i = 0; i < 150; i++) {
      const session = C.buildSession(mode.id, 6);
      assert.equal(session.length, 6, `${mode.id}: 6 questões`);
      session.forEach((q, idx) => checkQuestion(q, `${mode.id}[${idx}]`));
    }
  }
});

test("nenhuma questão usa barra horizontal segmentada", () => {
  for (const mode of C.ARENA_MODES) {
    for (let i = 0; i < 50; i++) {
      for (const q of C.buildSession(mode.id, 6)) {
        assert.notEqual(q.visual?.kind, "bar");
        assert.notEqual(q.visual?.kind, "bars");
        assert.equal(q.hints?.visual, undefined);
      }
    }
  }
});

test("diagnóstico cobre as sete habilidades; avaliação final tem quatorze questões", () => {
  const diag = C.buildDiagnostic();
  assert.equal(diag.length, 7);
  assert.deepEqual(new Set(diag.map((q) => q.skill)), new Set(C.SKILLS.map((s) => s.id)));
  diag.forEach((q, i) => checkQuestion(q, `diag[${i}]`));

  const final = C.buildFinal();
  assert.equal(final.length, 14);
  for (const skill of C.SKILLS) {
    assert.equal(final.filter((q) => q.skill === skill.id).length, 2, `2 questões de ${skill.id}`);
  }
  final.forEach((q, i) => checkQuestion(q, `final[${i}]`));
});

test("limiares de medalha", () => {
  assert.equal(C.medalFor(0), null);
  assert.equal(C.medalFor(59), null);
  assert.equal(C.medalFor(60).id, "bronze");
  assert.equal(C.medalFor(79).id, "bronze");
  assert.equal(C.medalFor(80).id, "prata");
  assert.equal(C.medalFor(99).id, "prata");
  assert.equal(C.medalFor(100).id, "ouro");
});