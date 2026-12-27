import test from "node:test";
import assert from "node:assert/strict";
import { installBrowserShim, loadSrc } from "./helpers.mjs";

const shim = installBrowserShim();
const P = await loadSrc("lib/progress.js");
const KEY = "fractionlab.progress.v1";

test("JSON corrompido é preservado em cópia e não apaga silenciosamente", () => {
  shim.local.map.set(KEY, "{isto não é json");
  const p = P.readProgress();
  assert.equal(p.level, "iniciante");
  assert.deepEqual(p.visited, []);
  assert.equal(shim.local.map.get(`${KEY}.corrupt`), "{isto não é json");
  assert.equal(shim.local.map.get(KEY), "{isto não é json");
  shim.local.map.clear();
});

test("estrutura inesperada também é copiada antes de reiniciar", () => {
  shim.local.map.set(KEY, "[]");
  const p = P.readProgress();
  assert.deepEqual(p.history, []);
  assert.equal(shim.local.map.get(`${KEY}.corrupt`), "[]");
  shim.local.map.clear();
});

test("nível, visitas e interações persistem", () => {
  P.saveLevel("avancado");
  assert.equal(P.readProgress().level, "avancado");
  P.markVisited("descobrindo-as-fracoes");
  P.markVisited("descobrindo-as-fracoes");
  assert.deepEqual(P.readProgress().visited, ["descobrindo-as-fracoes"]);
  P.recordLabAction("descobrindo-as-fracoes");
  P.recordLabAction("descobrindo-as-fracoes");
  assert.equal(P.readProgress().labs["descobrindo-as-fracoes"], 2);
});

test("Arena: melhor resultado guarda o maior percentual e nunca regride", () => {
  P.recordSession({ area: "arena", mode: "caca", label: "Caçadores", correct: 4, total: 6, skills: { conceito: { correct: 4, total: 6 } } });
  assert.equal(P.readProgress().arenaBest.caca, 67);
  P.recordSession({ area: "arena", mode: "caca", label: "Caçadores", correct: 2, total: 6, skills: { conceito: { correct: 2, total: 6 } } });
  assert.equal(P.readProgress().arenaBest.caca, 67);
  assert.equal(P.readProgress().skills.conceito.total, 12);
  assert.equal(P.readProgress().skills.conceito.correct, 6);
});

test("Centro de Domínio: sete habilidades liberam a avaliação final", () => {
  const skills = ["conceito", "equivalencia", "comparacao", "operacoes", "multiplicacao", "divisao", "conversoes"];
  for (const id of skills) {
    P.recordSession({
      area: "dominio",
      mode: "diagnostico",
      label: "Avaliação diagnóstica",
      correct: 1,
      total: 1,
      skills: { [id]: { correct: 1, total: 1 } },
    });
  }
  const progress = P.readProgress();
  const practiced = skills.filter((id) => (progress.skills[id]?.total ?? 0) > 0).length;
  assert.equal(practiced, 7);
  assert.ok(progress.history.some((h) => h.area === "dominio" && h.mode === "diagnostico"));
});

test("evento de progresso é disparado a cada gravação", () => {
  shim.events.length = 0;
  P.saveLevel("iniciante");
  assert.ok(shim.events.includes("fractionlab:progress"));
});

test("conquistas concedidas não são registradas duas vezes", () => {
  P.markAwarded(["a", "b"]);
  P.markAwarded(["b", "c"]);
  assert.deepEqual([...P.readProgress().awarded].sort(), ["a", "b", "c"]);
});

test("estado do armazenamento: corrompido, indisponível e recuperado", () => {
  shim.local.map.clear();
  shim.local.map.set(KEY, "{quebrado");
  P.readProgress();
  assert.equal(P.getStorageStatus(), "corrupt", "avisa que o progresso anterior estava corrompido");
  assert.equal(shim.local.map.get(`${KEY}.corrupt`), "{quebrado", "cópia preservada");

  P.saveLevel("iniciante");
  assert.equal(P.getStorageStatus(), "ok", "após salvar válido, volta ao normal");

  const original = shim.local.api.setItem;
  shim.local.api.setItem = () => {
    throw new Error("QuotaExceededError");
  };
  P.saveLevel("avancado");
  assert.equal(P.getStorageStatus(), "unavailable", "informa falha de gravação");
  shim.local.api.setItem = original;

  P.saveLevel("avancado");
  assert.equal(P.getStorageStatus(), "ok");
});