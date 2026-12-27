import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadSrc } from "./helpers.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

function walk(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== "ui") walk(full, acc);
    } else if (/\.(jsx?|mjs)$/.test(entry.name)) {
      acc.push(full);
    }
  }
  return acc;
}

const appFiles = walk(path.join(ROOT, "src"));
const appSource = appFiles.map((file) => ({ file: path.relative(ROOT, file), code: fs.readFileSync(file, "utf8") }));
// Links das telas do laboratório (ignora o boilerplate de autenticação, que aponta para rotas de login do template).
const uiSource = appSource.filter(
  ({ file }) => !file.startsWith("src/components/auth/") && !file.startsWith("src/lib/")
);

const ROUTE_FILES = {
  "/": "src/routes/index.jsx",
  "/ambientes": "src/routes/ambientes.index.jsx",
  "/ambientes/$slug": "src/routes/ambientes.$slug.jsx",
  "/conquistas": "src/routes/conquistas.jsx",
  "/roteiro": "src/routes/roteiro.jsx",
  "/professor": "src/routes/professor.jsx",
};

test("cada rota de navegação tem um arquivo de rota real", () => {
  for (const [route, file] of Object.entries(ROUTE_FILES)) {
    assert.ok(fs.existsSync(path.join(ROOT, file)), `rota ${route} → ${file}`);
    const code = read(file);
    const ok =
      code.includes(`createFileRoute("${route}"`) || code.includes(`createFileRoute("${route}/"`);
    assert.ok(ok, `${file} registra ${route}`);
  }
});

test("todos os links internos apontam para rotas existentes", () => {
  const targets = new Set();
  for (const { code } of uiSource) {
    for (const m of code.matchAll(/<Link[^>]*\bto="([^"]+)"/g)) targets.add(m[1]);
    for (const m of code.matchAll(/\{\s*to:\s*"([^"]+)"/g)) targets.add(m[1]);
  }
  assert.ok(targets.size > 0);
  for (const target of targets) {
    const known = ROUTE_FILES[target] || ROUTE_FILES[target.replace(/\/$/, "")];
    assert.ok(known, `destino de link desconhecido: ${target}`);
  }
});

test("âncoras internas (#) existem na página inicial", () => {
  const home = read("src/routes/index.jsx");
  const homeParts = [
    home,
    read("src/components/home/Hero.jsx"),
    read("src/components/home/ProgressPanel.jsx"),
    read("src/components/home/LevelSelector.jsx"),
    read("src/components/home/LearningSteps.jsx"),
    read("src/components/home/Roadmap.jsx"),
  ].join("\n");
  for (const { file, code } of uiSource) {
    for (const m of code.matchAll(/href="#([a-z0-9-]+)"/g)) {
      assert.ok(
        homeParts.includes(`id="${m[1]}"`),
        `${file}: âncora #${m[1]} não existe na página inicial`
      );
    }
  }
});

test("nenhum link usa hash de roteiro inexistente", () => {
  for (const { file, code } of uiSource) {
    assert.ok(!code.includes('hash="roteiro"'), `${file} ainda usa hash de roteiro`);
  }
});

test("status das fases vem de uma única fonte e é consistente", async () => {
  const D = await loadSrc("data/environments.js");
  assert.equal(D.ROADMAP_SUMMARY.total, 5);
  assert.equal(D.ROADMAP_SUMMARY.done, D.ROADMAP_SUMMARY.total);
  assert.equal(D.roadmapStatusLabel(), "Todas as 5 fases concluídas");
  assert.equal(D.ROADMAP.length, 5);
  for (const phase of D.ROADMAP) assert.equal(phase.status, "concluida");

  const footer = read("src/components/layout/SiteFooter.jsx");
  assert.ok(footer.includes("roadmapStatusLabel()"), "rodapé usa o rótulo compartilhado");
  assert.ok(!/Fase 1 de 5/.test(footer), "rodapé não contradiz o roteiro");
  const roadmap = read("src/components/home/Roadmap.jsx");
  assert.ok(roadmap.includes("ROADMAP_SUMMARY"), "roteiro usa o mesmo resumo");
});

test("sem representações em barra horizontal segmentada", () => {
  assert.ok(!fs.existsSync(path.join(ROOT, "src/components/fraction/FractionBar.jsx")));
  assert.ok(!fs.existsSync(path.join(ROOT, "src/components/fraction/FractionBars.jsx")));
  for (const { file, code } of appSource) {
    assert.ok(!/from "@\/components\/fraction\/FractionBars?"/.test(code), `${file} importa barra`);
    assert.ok(!/FractionBars?\b/.test(code), `${file} usa componente de barra`);
  }
});

test("representações alternativas existem e são acessíveis", () => {
  for (const file of ["src/components/fraction/FractionTiles.jsx", "src/components/fraction/FractionSet.jsx"]) {
    const code = read(file);
    assert.ok(code.includes('role="img"'), `${file} tem role de imagem`);
    assert.ok(code.includes("aria-label"), `${file} tem rótulo acessível`);
  }
  const circle = read("src/components/fraction/FractionCircle.jsx");
  assert.ok(circle.includes('role="img"') && circle.includes("aria-label"));
  const line = read("src/components/fraction/NumberLine.jsx");
  assert.ok(line.includes('role="img"') && line.includes("aria-label"));
});

test("modelo de área 2D da multiplicação preservado", () => {
  const code = read("src/components/labs/MultiplicationLab.jsx");
  assert.ok(code.includes("gridTemplateColumns"));
  assert.ok(code.includes("inWidth && inHeight"));
});

test("descrição do comparador corresponde à interação", () => {
  const env = read("src/data/environments.js");
  assert.ok(env.includes("estratégia usada para comparar"));
  const lab = read("src/components/labs/ComparisonLab.jsx");
  assert.ok(lab.includes("Como você comparou?"));
  assert.ok(lab.includes("strategyFeedback"));
});

test("acessibilidade estática: idioma, anúncios e rótulos", () => {
  const root = read("src/routes/__root.jsx");
  assert.ok(root.includes('lang="pt-BR"'));
  assert.ok(read("src/components/labs/QuizRunner.jsx").includes('aria-live="polite"'));
  assert.ok(read("src/components/fraction/FractionStepper.jsx").includes('aria-live="polite"'));
  assert.ok(read("src/components/labs/DominioLab.jsx").includes('role="progressbar"'));
  assert.ok(read("src/routes/conquistas.jsx").includes('role="progressbar"'));
  assert.ok(read("src/components/home/ProgressPanel.jsx").includes('role="progressbar"'));
});

test("avaliação em andamento informa a política de salvamento", () => {
  const code = read("src/components/labs/DominioLab.jsx");
  assert.ok(code.includes("entram no seu progresso quando a avaliação é concluída"));
  assert.ok(code.includes("Retomar de onde parei"));
  assert.ok(read("src/components/labs/QuizRunner.jsx").includes("persistKey"));
});

test("frações impróprias: círculo, manipulador e atividades que ensinam impróprias", () => {
  const stepper = read("src/components/fraction/FractionStepper.jsx");
  assert.ok(stepper.includes("allowImproper"), "controle permite liberar numerador > denominador");
  assert.ok(stepper.includes("maxUnits"), "limite explícito de unidades completas");
  assert.ok(!stepper.includes("Math.min(upperN, n)") || stepper.includes("Math.max(minN"), "faixa aplicada");

  const discover = read("src/components/labs/DiscoverLab.jsx");
  assert.ok(discover.includes("allowImproper"), "DiscoverLab ensina frações impróprias");
  assert.ok(discover.includes("Fração imprópria"), "DiscoverLab classifica imprópria");
  assert.ok(discover.includes("describeUnits"), "DiscoverLab mostra unidades completas");

  const manipulator = read("src/components/labs/UniversalManipulator.jsx");
  assert.ok(manipulator.includes("lineMin") && manipulator.includes("lineMax"), "reta se ajusta ao valor");
  assert.ok(!/min=\{0\}\s*\n\s*max=\{1\}/.test(manipulator), "reta não fica fixa em 0–1");
  assert.ok(manipulator.includes("allowImproper={allowImproper}"), "repassa a opção ao controle");

  const circle = read("src/components/fraction/FractionCircle.jsx");
  assert.ok(circle.includes("wholes") && circle.includes("describeParts"), "círculo suporta vários todos");
  assert.ok(!circle.includes("Math.min(Math.floor(numerator), d)"), "não limita a um denominador");
});

test("número misto: convenção de sinal explicada e partes separadas", () => {
  const lab = read("src/components/labs/TransformerLab.jsx");
  assert.ok(lab.includes("Parte inteira") && lab.includes("Parte fracionária"));
  assert.ok(lab.includes("Convenção para negativos"));
  assert.ok(lab.includes("decompositionText"));
  const fractions = read("src/lib/fractions.js");
  assert.ok(fractions.includes('`-(${Math.abs(whole)} ${n}/${d})`'), "formato -(1 3/4)");
});

test("entradas livres têm limites e mensagens de erro", () => {
  const lab = read("src/components/labs/TransformerLab.jsx");
  assert.ok(lab.includes("validateDecimalInput"));
  assert.ok(lab.includes("role=\"alert\""));
  assert.ok(lab.includes("última representação válida foi mantida"));
  const everyday = read("src/components/labs/EverydayLab.jsx");
  assert.ok(everyday.includes("validateAnswerInput"));
  assert.ok(everyday.includes("aria-invalid"));
});

test("conferência não conta a mesma tentativa duas vezes", () => {
  const eq = read("src/components/labs/EquivalenceLab.jsx");
  assert.ok(eq.includes("disabled={!answer || result !== null}"));
  assert.ok(eq.includes("if (result !== null) return;"));
  const ev = read("src/components/labs/EverydayLab.jsx");
  assert.ok(ev.includes("disabled={!validAnswer || result !== null}"));
  assert.ok(ev.includes("if (result !== null) return;"));
});

test("saída antecipada do QuizRunner avisa antes de descartar", () => {
  const code = read("src/components/labs/QuizRunner.jsx");
  assert.ok(code.includes("requestExit"));
  assert.ok(code.includes('role="alertdialog"'));
  assert.ok(code.includes("Sair agora descartará o progresso deste desafio."));
  assert.ok(code.includes("Continuar aqui"));
  assert.ok(code.includes("Sair e descartar"));
});

test("falhas de armazenamento local são comunicadas e sincronizadas entre abas", () => {
  const progress = read("src/lib/progress.js");
  assert.ok(progress.includes("getStorageStatus"));
  assert.ok(progress.includes('"unavailable"') && progress.includes('"corrupt"'));
  const footer = read("src/components/layout/SiteFooter.jsx");
  assert.ok(footer.includes("StorageNote"), "rodapé não afirma que salvou sem checar");
  const panel = read("src/components/home/ProgressPanel.jsx");
  assert.ok(panel.includes("StorageNote"));
  const note = read("src/components/layout/StorageNote.jsx");
  assert.ok(note.includes("Não foi possível salvar neste navegador"));
  assert.ok(read("src/hooks/useProgress.js").includes('addEventListener("storage"'));
  assert.ok(read("src/components/achievements/AchievementWatcher.jsx").includes('addEventListener("storage"'));
});

test("progresso orientado ao próximo passo e recomendações descartáveis", () => {
  const panel = read("src/components/home/ProgressPanel.jsx");
  assert.ok(panel.includes("nextStepSuggestion"));
  assert.ok(panel.includes("Próximo passo"));
  const dominio = read("src/components/labs/DominioLab.jsx").replace(/\s+/g, " ");
  assert.ok(dominio.includes("Dispensar"));
  assert.ok(dominio.includes("não há agenda automática de revisão"));
  assert.ok(dominio.includes("É opcional: você pode pular"));
  const transformer = read("src/components/labs/TransformerLab.jsx");
  assert.ok(transformer.includes("A parte inteira vem da divisão"));
});

test("modo professor não coleta nem grava dados de estudante", () => {
  const page = read("src/routes/professor.jsx");
  const lab = read("src/components/teacher/ClassChallenge.jsx");
  assert.ok(page.includes('createFileRoute("/professor"'));
  assert.ok(lab.includes("ARENA_MODES") && lab.includes("buildSession"), "reaproveita os geradores da Arena");
  assert.ok(lab.includes("QuizRunner"), "reaproveita o feedback imediato existente");
  assert.ok(!lab.includes("recordSession"), "não grava progresso");
  assert.ok(!lab.includes("persistKey"), "não persiste sessão");
  assert.ok(!/input|email|nome/i.test(lab.replace(/nome de estudante/g, "")), "não pede dados pessoais");
});

test("desempenho: nenhuma dependência nova foi adicionada", () => {
  const pkg = JSON.parse(read("package.json"));
  const names = Object.keys(pkg.dependencies);
  for (const banned of ["chart.js", "d3", "victory", "recharts-mobile"]) {
    assert.ok(!names.includes(banned));
  }
  assert.equal(pkg.devDependencies.esbuild, undefined, "esbuild não é dependência declarada");
});

test("comparações e equivalências usam inteiros visuais de área igual", () => {
  const tiles = read("src/components/fraction/FractionTiles.jsx");
  assert.ok(tiles.includes("FractionCircle"));
  assert.ok(tiles.includes("size={64}"));
  const circle = read("src/components/fraction/FractionCircle.jsx");
  assert.ok(circle.includes("const eachSize = size"), "inteiros de uma fração imprópria mantêm o tamanho");
  const comparison = read("src/components/labs/ComparisonLab.jsx");
  assert.ok(comparison.includes("allowImproper maxUnits={3}"));
  assert.ok(comparison.includes("min={lineMin}") && comparison.includes("max={lineMax}"));
  const equivalence = read("src/components/labs/EquivalenceLab.jsx");
  assert.ok(equivalence.includes("allowImproper"));
});

test("operações oferecem animação guiada e controlável", () => {
  const player = read("src/components/labs/StepByStepPlayer.jsx");
  for (const label of ["Assistir sequência", "Pausar", "Etapa anterior", "Próxima etapa", "Recomeçar animação"]) {
    assert.ok(player.includes(label), `controle ${label}`);
  }
  assert.ok(read("src/components/labs/AddSubLab.jsx").includes("StepByStepPlayer"));
  assert.ok(read("src/components/labs/AddSubLab.jsx").includes('mode === "visual"'));
  assert.ok(read("src/components/labs/MultiplicationLab.jsx").includes("StepByStepPlayer"));
});

test("ambiente didático dos tipos de fração está registrado", async () => {
  const D = await loadSrc("data/environments.js");
  assert.equal(D.ENVIRONMENTS.length, 11);
  const types = D.getEnvironment("tipos-de-fracoes");
  assert.ok(types);
  assert.equal(types.number, 2);
  assert.ok(types.title.includes("Próprias, Impróprias e Aparentes"));
  const registry = read("src/components/labs/index.js");
  assert.ok(registry.includes('"tipos-de-fracoes": FractionTypesLab'));
  const lab = read("src/components/labs/FractionTypesLab.jsx");
  assert.ok(lab.includes("classify(fraction)"));
  assert.ok(lab.includes("StepByStepPlayer"));
});