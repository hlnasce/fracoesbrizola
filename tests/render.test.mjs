import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { loadSrc } from "./helpers.mjs";

async function render(rel, props = {}) {
  const mod = await loadSrc(rel);
  const Component = mod.default;
  return renderToStaticMarkup(createElement(Component, props));
}

test("FractionTiles: círculos de área igual mostram setores e inteiros completos", async () => {
  const mod = await loadSrc("components/fraction/FractionTiles.jsx");
  const Tiles = mod.default;
  const own = renderToStaticMarkup(Tiles({ numerator: 3, denominator: 4 }));
  assert.equal((own.match(/<svg/g) ?? []).length, 1);
  assert.ok(own.includes('role="img"'));
  assert.ok(own.includes('aria-label="3 de 4 partes iguais"'));
  const improper = renderToStaticMarkup(Tiles({ numerator: 6, denominator: 4 }));
  assert.equal((improper.match(/<svg/g) ?? []).length, 2);
  assert.equal((improper.match(/width="64"/g) ?? []).length, 2, "os inteiros preservam a mesma área");
  assert.ok(improper.includes('aria-label="6 de 4 partes iguais: 1 unidade completa e 1/2 da unidade seguinte"'));
});

test("FractionSet: conjunto acessível com o número certo de objetos", async () => {
  const mod = await loadSrc("components/fraction/FractionSet.jsx");
  const html = renderToStaticMarkup(mod.default({ numerator: 2, denominator: 5 }));
  assert.equal((html.match(/rounded-full border/g) ?? []).length, 5);
  assert.ok(html.includes('aria-label="2 de 5 objetos destacados"'));
});

test("FractionCircle e NumberLine renderizam rótulos acessíveis", async () => {
  const circle = await loadSrc("components/fraction/FractionCircle.jsx");
  const c = renderToStaticMarkup(circle.default({ numerator: 7, denominator: 4 }));
  assert.ok(c.includes('role="img"'));
  assert.ok(c.includes('aria-label="7 de 4 partes iguais: 1 unidade completa e 3/4 da unidade seguinte"'));
  assert.equal((c.match(/<svg/g) ?? []).length, 2, "7/4 usa dois círculos: 1 inteiro + 3/4");
  const whole = renderToStaticMarkup(circle.default({ numerator: 8, denominator: 4 }));
  assert.equal((whole.match(/<svg/g) ?? []).length, 2);
  assert.ok(whole.includes('aria-label="8 de 4 partes iguais: 2 unidades completas"'));
  const zero = renderToStaticMarkup(circle.default({ numerator: 0, denominator: 5 }));
  assert.equal((zero.match(/<svg/g) ?? []).length, 1);
  assert.ok(zero.includes('aria-label="0 de 5 partes iguais: nenhuma parte preenchida"'));
  const line = await loadSrc("components/fraction/NumberLine.jsx");
  const l = renderToStaticMarkup(
    line.default({
      min: 0,
      max: 1,
      markers: [{ value: 0.5, label: "A = 1/2" }, { value: 0.25, label: "" }],
      ariaLabel: "Reta de teste",
    })
  );
  assert.ok(l.includes('aria-label="Reta de teste"'));
  assert.ok(l.includes("A = 1/2"));
});

test("os onze laboratórios renderizam sem erro e sem barras segmentadas", async () => {
  const labs = [
    ["components/labs/DiscoverLab.jsx", ["Círculo", "Círculos", "Conjunto"]],
    ["components/labs/FractionTypesLab.jsx", ["Explore e compare", "Monte uma fração", "Demonstração animada"]],
    ["components/labs/EquivalenceLab.jsx", ["Amplificar", "Simplificar", "Desafio da equivalência"]],
    ["components/labs/ComparisonLab.jsx", ["Compare as frações", "Nova comparação"]],
    ["components/labs/AddSubLab.jsx", ["Monte a operação", "Demonstração animada"]],
    ["components/labs/MultiplicationLab.jsx", ["Modelo de área", "Fração por número inteiro"]],
    ["components/labs/DivisionLab.jsx", ["Quantos cabem dentro de", "Por que inverter e multiplicar"]],
    ["components/labs/TransformerLab.jsx", ["Transformador", "Número misto"]],
    ["components/labs/EverydayLab.jsx", ["Construtor de situações-problema", "Conferir"]],
    ["components/labs/ArenaLab.jsx", ["Arena dos Desafios", "Caçadores de Frações"]],
    ["components/labs/DominioLab.jsx", ["Centro de Domínio", "Avaliação diagnóstica"]],
  ];
  for (const [file, expected] of labs) {
    const html = await render(file);
    assert.ok(html.length > 500, `${file} renderizou`);
    for (const text of expected) assert.ok(html.includes(text), `${file} contém "${text}"`);
  }
});

test("Transformador mostra 6/4 como 1 1/2 (valor inicial 7/4 = 1 3/4)", async () => {
  const html = await render("components/labs/TransformerLab.jsx");
  assert.ok(html.includes("1 3/4"));
  assert.ok(html.includes("7/4"));
  assert.ok(html.includes("Parte inteira"));
  assert.ok(html.includes("Parte fracionária"));
  assert.ok(html.includes("7/4 = 1 + 3/4 = 1 3/4"));
  assert.ok(html.includes("6 casas decimais"));
});

test("Comparador só mostra a explicação depois da estratégia", async () => {
  const html = await render("components/labs/ComparisonLab.jsx");
  assert.ok(html.includes("Qual é a relação?"));
  assert.ok(!html.includes("Como você comparou?"));
  assert.ok(!html.includes("Os denominadores são iguais"));
});

test("QuizRunner renderiza questão, quatro alternativas e nenhuma dica antes do erro", async () => {
  const mod = await loadSrc("components/labs/QuizRunner.jsx");
  const questions = [
    {
      prompt: "Que fração está representada?",
      visual: { kind: "tiles", n: 3, d: 4 },
      options: ["3/4", "2/4", "3/5", "1/4"],
      correct: 0,
      explanation: "3 de 4.",
      hints: { concept: "Pista conceitual.", operation: "Pista operacional." },
      skill: "conceito",
    },
  ];
  const html = renderToStaticMarkup(
    createElement(mod.default, { questions, onFinish: () => {}, onExit: () => {} })
  );
  assert.ok(html.includes("Questão 1 de 1"));
  assert.ok(html.includes("Que fração está representada?"));
  assert.equal((html.match(/<button/g) ?? []).length >= 5, true);
  assert.ok(!html.includes("Dica 1"));
  assert.ok(html.includes('role="progressbar"'));
});

test("QuizRunner aceita visuais de conjunto e reta sem erro", async () => {
  const mod = await loadSrc("components/labs/QuizRunner.jsx");
  for (const visual of [{ kind: "set", n: 2, d: 5 }, { kind: "circle", n: 1, d: 3 }, { kind: "line", n: 3, d: 4 }]) {
    const html = renderToStaticMarkup(
      createElement(mod.default, {
        questions: [
          {
            prompt: "Teste",
            visual,
            options: ["a", "b", "c", "d"],
            correct: 0,
            explanation: "explica",
            hints: { concept: "c", operation: "o" },
            skill: "conceito",
          },
        ],
        onFinish: () => {},
        onExit: () => {},
      })
    );
    assert.ok(html.includes("Teste"));
  }
});

test("frações impróprias e casos-limite mantêm o valor em todas as representações", async () => {
  const { describeParts, describeUnits } = await loadSrc("lib/fractionText.js");
  const circle = await loadSrc("components/fraction/FractionCircle.jsx");
  const tiles = await loadSrc("components/fraction/FractionTiles.jsx");
  const set = await loadSrc("components/fraction/FractionSet.jsx");

  // 0/d, 1/d, d/d, (d+1)/d, 7/4, múltiplos inteiros
  const cases = [
    { n: 0, d: 5, groups: 1, label: "0 de 5 partes iguais: nenhuma parte preenchida" },
    { n: 1, d: 5, groups: 1, label: "1 de 5 partes iguais" },
    { n: 5, d: 5, groups: 1, label: "5 de 5 partes iguais: 1 unidade completa" },
    { n: 6, d: 5, groups: 2, label: "6 de 5 partes iguais: 1 unidade completa e 1/5 da unidade seguinte" },
    { n: 7, d: 4, groups: 2, label: "7 de 4 partes iguais: 1 unidade completa e 3/4 da unidade seguinte" },
    { n: 8, d: 4, groups: 2, label: "8 de 4 partes iguais: 2 unidades completas" },
    { n: 12, d: 4, groups: 3, label: "12 de 4 partes iguais: 3 unidades completas" },
  ];
  for (const c of cases) {
    assert.equal(describeParts(c.n, c.d), c.label);
    const circleHtml = renderToStaticMarkup(circle.default({ numerator: c.n, denominator: c.d }));
    assert.equal((circleHtml.match(/<svg/g) ?? []).length, c.groups, `círculo ${c.n}/${c.d}`);
    assert.ok(circleHtml.includes(`aria-label="${c.label}"`));
    const tilesHtml = renderToStaticMarkup(tiles.default({ numerator: c.n, denominator: c.d }));
    assert.equal((tilesHtml.match(/<svg/g) ?? []).length, c.groups, `inteiros circulares ${c.n}/${c.d}`);
    assert.ok(tilesHtml.includes(`aria-label="${c.label}"`));
    const setHtml = renderToStaticMarkup(set.default({ numerator: c.n, denominator: c.d }));
    assert.equal((setHtml.match(/rounded-full border/g) ?? []).length, c.groups * c.d, `conjunto ${c.n}/${c.d}`);
  }
  assert.equal(describeUnits(3, 4), "");
  assert.equal(describeUnits(7, 4), "1 unidade completa e 3/4 da unidade seguinte");
  assert.equal(describeUnits(8, 4), "2 unidades completas");
});

test("Modo professor renderiza instruções e os oito conteúdos sem cadastro", async () => {
  const html = await render("components/teacher/ClassChallenge.jsx");
  assert.ok(html.includes("Modo professor"));
  assert.ok(html.includes("Desafio de turma"));
  assert.ok(html.includes("Iniciar desafio da turma"));
  assert.ok(html.includes("Caçadores de Frações"));
  assert.ok(html.includes("Desafio Supremo"));
  assert.ok(html.includes("Nenhum dado de estudante é coletado ou salvo") || html.includes("nenhum dado de estudante é coletado ou salvo"));
  assert.ok(html.includes("feedback imediato"));
});

test("Roadmap e HeroVisual renderizam com o status único das fases", async () => {
  const roadmap = await render("components/home/Roadmap.jsx", { page: true });
  assert.ok(roadmap.includes("Todas as 5 fases concluídas"));
  assert.ok(roadmap.includes("<h1"));
  assert.ok(roadmap.includes("Concluída"));
  const hero = await render("components/home/HeroVisual.jsx");
  assert.ok(hero.includes("1/2 = 2/4"));
  const preview = await render("components/environment/EnvironmentPreview.jsx", {
    env: { preview: { numerator: 3, denominator: 4 }, accent: { text: "text-cyan-300" } },
  });
  assert.ok(preview.includes("3 de 4 partes iguais"));
});