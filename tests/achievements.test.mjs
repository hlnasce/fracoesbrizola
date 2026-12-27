import test from "node:test";
import assert from "node:assert/strict";
import { installBrowserShim, loadSrc } from "./helpers.mjs";

const shim = installBrowserShim();
const P = await loadSrc("lib/progress.js");
const A = await loadSrc("lib/achievements.js");

test("trinta e três marcos, três por ambiente, ids únicos", () => {
  assert.equal(A.ACHIEVEMENTS.length, 33);
  const ids = A.ACHIEVEMENTS.map((a) => a.id);
  assert.equal(new Set(ids).size, 33);
  for (const env of Object.keys(A.ACHIEVEMENTS_BY_ENV)) {
    assert.equal(A.ACHIEVEMENTS_BY_ENV[env].length, 3, env);
  }
  assert.equal(Object.keys(A.ACHIEVEMENTS_BY_ENV).length, 11);
});

test("progresso limpo não desbloqueia conquistas", () => {
  shim.local.map.clear();
  assert.equal(A.collectNewAchievements().length, 0);
  assert.equal(A.unlockedIds(P.readProgress()).size, 0);
});

test("visita, interações e conquistas de exploração", () => {
  shim.local.map.clear();
  P.markVisited("descobrindo-as-fracoes");
  let fresh = A.collectNewAchievements();
  assert.deepEqual(fresh.map((a) => a.id), ["descobrindo-as-fracoes-bronze"]);
  assert.equal(A.collectNewAchievements().length, 0, "não anuncia de novo");

  for (let i = 0; i < 5; i++) P.recordLabAction("descobrindo-as-fracoes");
  assert.deepEqual(A.collectNewAchievements().map((a) => a.id), ["descobrindo-as-fracoes-prata"]);

  for (let i = 0; i < 15; i++) P.recordLabAction("descobrindo-as-fracoes");
  assert.deepEqual(A.collectNewAchievements().map((a) => a.id), ["descobrindo-as-fracoes-ouro"]);
  assert.equal(A.unlockedIds(P.readProgress()).size, 3);
});

test("Arena: visita, 60% e 100%", () => {
  shim.local.map.clear();
  P.markVisited("arena-dos-desafios");
  assert.deepEqual(A.collectNewAchievements().map((a) => a.id), ["arena-dos-desafios-bronze"]);
  P.recordSession({ area: "arena", mode: "caca", label: "Caçadores", correct: 4, total: 6, skills: {} });
  assert.deepEqual(A.collectNewAchievements().map((a) => a.id), ["arena-dos-desafios-prata"]);
  P.recordSession({ area: "arena", mode: "caca", label: "Caçadores", correct: 6, total: 6, skills: {} });
  assert.deepEqual(A.collectNewAchievements().map((a) => a.id), ["arena-dos-desafios-ouro"]);
});

test("Centro de Domínio: visita, diagnóstico e avaliação final", () => {
  shim.local.map.clear();
  P.markVisited("centro-de-dominio");
  assert.deepEqual(A.collectNewAchievements().map((a) => a.id), ["centro-de-dominio-bronze"]);
  P.recordSession({ area: "dominio", mode: "diagnostico", label: "Diagnóstico", correct: 5, total: 7, skills: {} });
  assert.deepEqual(A.collectNewAchievements().map((a) => a.id), ["centro-de-dominio-prata"]);
  P.recordSession({ area: "dominio", mode: "final", label: "Final", correct: 10, total: 14, skills: {} });
  assert.deepEqual(A.collectNewAchievements().map((a) => a.id), ["centro-de-dominio-ouro"]);
});

test("todas as conquistas podem ser obtidas", () => {
  shim.local.map.clear();
  const progress = P.readProgress();
  const ids = A.unlockedIds(progress);
  assert.equal(ids.size, 0);
  for (const env of Object.keys(A.ACHIEVEMENTS_BY_ENV)) P.markVisited(env);
  for (const env of Object.keys(A.ACHIEVEMENTS_BY_ENV)) {
    for (let i = 0; i < 20; i++) P.recordLabAction(env);
  }
  P.recordSession({ area: "arena", mode: "caca", label: "Caçadores", correct: 6, total: 6, skills: {} });
  P.recordSession({ area: "dominio", mode: "diagnostico", label: "Diagnóstico", correct: 7, total: 7, skills: {} });
  P.recordSession({ area: "dominio", mode: "final", label: "Final", correct: 14, total: 14, skills: {} });
  const all = A.collectNewAchievements();
  assert.equal(A.unlockedIds(P.readProgress()).size, 33);
  assert.ok(all.length > 0);
});