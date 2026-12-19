import test from 'node:test';
import assert from 'node:assert/strict';
import {
  cellProfile, cellStage, competitionTurn, partnerTurn, attackTurn, divisionTurn, impulseTurn, cavityTurn, heartbeatTurn,
} from '../src/game/cellProfile.ts';
import { inheritedTraits } from '../src/game/turn.ts';
import { evolutionRoutes } from '../src/scenarios/evolution.ts';
import { cellLayout } from '../src/render/cellLayout.ts';
import { drawCell } from '../src/render/cell.ts';
import { cellSignal, impulseSeconds, rhythmSeconds } from '../src/render/cellSignal.ts';
import { drawAttack } from '../src/render/cellAttack.ts';
import { cavityFrame, drawCavity } from '../src/render/cellTissue.ts';
import { aqua, blue, mineral } from '../src/render/cellBody.ts';
import { solitaryCells } from '../src/render/cellDivision.ts';

const first = Array.from('1121111111111112131111111', digit => Number(digit) - 1);

function framePixels() {
  const pixels = new Map();
  const ctx = {
    canvas: { width: 400, height: 180 },
    globalAlpha: 1,
    save() {}, restore() {}, translate() {},
    createRadialGradient: () => ({ addColorStop() {} }),
    fillRect(x, y, w, h) {
      if (typeof this.fillStyle !== 'string') return;
      for (let i = 0; i < w; i++) for (let j = 0; j < h; j++)
        pixels.set((y + j) * 400 + x + i, this.fillStyle);
    },
  };
  return { ctx, pixels };
}

test('импульс проходит по соседним клеткам и гаснет до противоположного края', () => {
  for (const shell of [0, 1]) {
    const chemistry = first.slice();
    chemistry[15] = shell;
    const front = t => {
      const { ctx, pixels } = framePixels();
      drawCell(ctx, { chemistry, cellTurn: impulseTurn, stage: 1 }, t, 'impulse');
      return [...pixels].filter(([, color]) => color === '#fffef5').map(([pos]) => pos % 400);
    };
    let previous = 0;
    for (const t of [.68, 1.4, 2.12, 2.84]) {
      const xs = front(t);
      assert.ok(xs.length && Math.min(...xs) > previous);
      previous = Math.max(...xs);
    }
    assert.ok(previous < 120);
    assert.deepEqual(front(impulseSeconds - .1), []);
  }
});

test('волна идёт по кругу, внутренний слой сокращается с задержкой', () => {
  const pull = (t, angle, core = false) => cellSignal('rhythm', t, 0, angle, core).pull;
  const quarter = rhythmSeconds / 4;
  assert.ok(pull(0, 0) > pull(0, Math.PI));
  assert.ok(pull(quarter, Math.PI / 2) > pull(quarter, 0));
  assert.ok(pull(.3, 0, true) > pull(.15, 0, true));
  assert.ok(pull(.3, 0) < pull(.15, 0));
  assert.equal(pull(0, 0), pull(rhythmSeconds, 0));
});

test('обе мембраны сохраняют цвет при захвате пищи, включая края складки', () => {
  for (const shell of [0, 1]) {
    const chemistry = first.slice();
    chemistry[15] = shell;
    chemistry[19] = 0;
    for (const t of [0, 3.2, 5.35, 8]) {
      const { ctx, pixels } = framePixels();
      drawCavity(ctx, chemistry, t);
      const colors = new Set(pixels.values());
      assert.ok(colors.has(aqua[8]) && colors.has(mineral[8]));
      assert.ok(!colors.has(blue[8]));
    }
  }
});

test('в финале одноклеточных общая оболочка разделяется на две отдельные клетки', () => {
  const { ctx, pixels } = framePixels();
  const draw = solitaryCells(ctx, first);
  const occupied = x => Array.from({ length: 25 }, (_, i) =>
    mineral.includes(pixels.get(120 * 400 + x - 12 + i))).filter(Boolean).length;
  draw(1);
  assert.ok(occupied(120) > 5);
  draw(9.5);
  assert.equal(occupied(120), 0);
  assert.ok(occupied(54) > 10 && occupied(186) > 10);
});

test('шесть клеток окружают центральную при сборке колонии, нападении и после него', () => {
  for (const shell of [0, 1]) {
    const chemistry = first.slice();
    chemistry[15] = shell;
    const palette = shell === 1 ? mineral : blue;
    for (const cellTurn of [attackTurn - 1, attackTurn, attackTurn + 1, attackTurn + 2]) {
      assert.equal(cellLayout(cellTurn).filter(cell => cell.orbit > 0).length, 6);
      const { ctx, pixels } = framePixels();
      const attack = cellTurn === attackTurn;
      if (attack) drawAttack(ctx, chemistry, 5.85);
      else drawCell(ctx, { chemistry, cellTurn, stage: 1, moment: cellTurn < attackTurn ? 'colony' : undefined }, 0, 'normal');
      // Sample an area because the moving DNA strand crosses the centre line.
      const cy = attack ? 120 : 90;
      let filled = 0;
      for (let y = cy - 10; y <= cy + 10; y++)
        for (let x = 80; x <= 100; x++)
          if (palette.includes(pixels.get(y * ctx.canvas.width + x))) filled++;
      assert.ok(filled > 21 * 21 / 2, String(cellTurn));
    }
  }
});

test('к моменту распределения ролей у колонии есть два отдельных слоя клеток', () => {
  const roles = evolutionRoutes.rocky.findIndex(step => step.title === 'Разделение ролей');
  assert.ok(roles > 0);
  for (let turn = roles; turn < 25; turn++) {
    const layout = cellLayout(turn);
    const inner = layout.filter(cell => cell.core);
    const outer = layout.filter(cell => !cell.core);
    assert.ok(inner.length >= 3 && outer.length > inner.length);
    assert.ok(inner.every(cell => cell.orbit > cell.radius && cell.orbit < outer[0].orbit));
    for (const layer of [inner, outer]) {
      assert.equal(new Set(layer.map(cell => cell.angle)).size, layer.length);
    }
  }
});

test('при изгибе ткани сохраняются оба слоя и все исходные клетки', () => {
  const previous = cellLayout(cavityTurn - 1);
  for (let frame = 0; frame < 240; frame++) {
    const { layers, cy } = cavityFrame(frame / 24);
    const [outer, inner] = layers;
    const ids = layers.flat().map(cell => cell.source);
    assert.deepEqual(ids.sort((a, b) => a - b), previous.map((_, i) => i));
    assert.ok(outer.every(cell => !previous[cell.source].core));
    assert.ok(inner.every(cell => previous[cell.source].core));
    const distance = ({ pos: [x, y] }) => Math.hypot(x - 120, y - cy);
    assert.ok(Math.max(...inner.map(distance)) < Math.min(...outer.map(distance)));
    for (const { pos, radius } of layers.flat())
      assert.ok(pos.every(v => v > radius && v < 240 - radius));
  }
});

test('конкуренция начинается при появлении соседней линии на каждой планете', () => {
  for (const route of Object.values(evolutionRoutes)) {
    assert.equal(route[competitionTurn].title, 'Соседняя линия');
    assert.equal(route[competitionTurn].chapter, 2);
    assert.equal(route[competitionTurn].hazard, 'competition');
    assert.equal(cellStage(competitionTurn - 1), 0);
    assert.equal(cellStage(competitionTurn), 1);
  }
});
test('поглощение показывается на вопросе о симбиозе во втором эпизоде', () => {
  for (const route of Object.values(evolutionRoutes)) {
    assert.equal(route[partnerTurn].title, 'Партнёр внутри');
    assert.equal(route[partnerTurn].chapter, 2);
    assert.equal(route[partnerTurn].view, 'cell');
  }
});
test('сцены клеток совпадают с вопросами на всех типах планет', () => {
  const scenes = [
    [divisionTurn, 'Ритм деления'],
    [attackTurn, 'Общая граница', 'predator'],
    [impulseTurn, 'Передача импульса'],
    [cavityTurn, 'Внутренняя полость'],
    [heartbeatTurn, 'Общий ритм'],
  ];
  for (const route of Object.values(evolutionRoutes)) {
    for (const [turn, title, hazard] of scenes) {
      const step = route[turn];
      assert.equal(step.chapter, 2);
      assert.equal(step.view, 'cell');
      assert.equal(step.title, title);
      assert.equal(step.hazard, hazard);
    }
  }
});

const facts = (choices, traits = []) => Object.fromEntries(cellProfile(first, { choices, traits }).attributes);

test('the cell shows only acquired traits, from its first shell to DNA', () => {
  const forming = cellProfile(first.slice(0, 15));
  assert.deepEqual(forming.caption, ['Оболочка формируется']);
  assert.deepEqual(forming.attributes, [['Организация', 'Протоклетка']]);
  assert.deepEqual(cellProfile(first.slice(0, 16)).caption, ['Кристаллическая оболочка']);
  assert.deepEqual(cellProfile(first.slice(0, 17)).caption, ['Кристаллическая оболочка', 'РНК']);
  assert.deepEqual(cellProfile(first.slice(0, 22)).caption, ['Кристаллическая оболочка', 'ДНК']);
  const other = first.slice();
  other[15] = 0;
  other[21] = 2;
  other[22] = 1;
  other[23] = -1;
  const profile = cellProfile(other);
  assert.deepEqual(profile.caption, ['Липидная мембрана', 'РНК']);
  assert.equal(Object.fromEntries(profile.attributes)['Источник энергии'], 'Органика');
  assert.equal(Object.fromEntries(profile.attributes)['Частота мутаций'], undefined);
});

test('cell choices update existing traits and waiting preserves the last known value', () => {
  const choices = [];
  const decide = (title, option) => {
    const index = evolutionRoutes.rocky.findIndex(step => step.title === title);
    assert.ok(index >= 0);
    choices[index] = option;
    return facts(choices);
  };
  assert.equal(facts([])['Деление'], 'Надвое');
  assert.equal(decide('Ритм деления', 0)['Ритм деления'], 'Быстрый');
  assert.equal(facts(choices)['Деление'], undefined);
  assert.equal(decide('Граница клетки', -1)['Проницаемость'], 'Избирательная');
  assert.equal(decide('Граница клетки', 1)['Проницаемость'], 'Регулируемая');
  assert.equal(decide('Ориентация', 0)['Движение'], 'По следу пищи');
  assert.equal(decide('Партнёр внутри', -1)['Симбиоз'], undefined);
  assert.equal(decide('Партнёр внутри', 1)['Симбиоз'], 'Временный');
  assert.equal(decide('Совместное движение', 2)['Движение'], 'Дрейф');
});

test('organization follows the drawing and inherited protection comes from chapter one', () => {
  for (const [turn, label] of [[0, 'Одиночная клетка'], [5, 'Группа клеток'], [10, 'Группа клеток'],
    [11, 'Колония'], [16, 'Специализация клеток'], [20, 'Ткани']]) {
    assert.equal(facts(Array(turn).fill(-1))['Организация'], label);
  }
  const traits = inheritedTraits({ energy: 90, concentration: 90, stability: 90, complexity: 70 });
  assert.equal(facts([], traits)['Устойчивость'], 'К жаре и излучению');
  assert.equal(facts([], traits)['Защита'], 'Прочная оболочка');
  assert.equal(facts([])['Устойчивость'], undefined);
  const old = cellProfile(first, { choices: [1, 0], traits: [], legacy: true });
  assert.equal(Object.fromEntries(old.attributes)['Ритм деления'], undefined);
});
