import { drawBranch } from '../src/render/branches.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { drawDragonfly, drawNautilus, drawYoungNautilus, drawClawhorn } from '../src/render/lineageSprites.ts';
import { instincts } from '../src/game/wildlife.ts';
import { msg } from '../src/locales/index.ts';
import { samples } from '../scripts/form-samples.mjs';
import { anatomyPath } from '../src/scenarios/evolution.ts';
import { creatureForm, speciesName } from '../src/morphology.ts';

const forms = [
  ['deepSinger', 'Переливник', (ctx,t) => drawBranch(ctx, 'deepSinger', t, 1)],
  ['webbedOctopus', 'Наутилус', drawNautilus],
  ['armoured', 'Клешнерог', drawClawhorn],
  ['glider', 'Стрекозмей', drawDragonfly],
];

test('Старые ключи и маршруты открывают новые формы', () => {
  for (const [id, name] of forms) {
    const { home, path } = samples.find(row => row.id === id);
    const body = anatomyPath(Array.from(path, n => Number(n) - 1));
    assert.equal(msg.forms[id], name);
    assert.equal(speciesName(creatureForm(home, body)), name);
  }
  assert.equal(instincts.deepSinger[0], 'lure');
});

test('Анимации четырёх форм остаются на пиксельной сетке и в границах портрета', t => {
  const previous = globalThis.document;
  t.after(() => {
    if (previous === undefined) delete globalThis.document;
    else globalThis.document = previous;
  });
  let hash;
  const ctx = {
    translate() {},
    save() {},
    restore() {},
    drawImage(canvas, x, y) { this.fillRect(x, y, canvas.width, canvas.height); },
    fillRect(x, y, w, h) {
      if (![x, y, w, h].every(Number.isInteger) || x < -90 || y < -90 || x+w > 90 || y+h > 90)
        assert.fail(JSON.stringify({x, y, w, h}));
      hash = Math.imul(hash ^ (x * 181 + y), 16777619);
    },
  };
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  for (const [,name,draw] of forms) {
    const frames = new Set();
    for (let frame = 0; frame < 32; frame++) {
      hash = 0;
      draw(ctx, frame / 6);
      frames.add(hash);
    }
    assert.ok(frames.size > 20, name);
  }
});

test('Наутилус сохраняет синюю раковину до зачатков органов и удерживает добычу', () => {
  const target = { x: -72, y: 33 };
  for (let stage = 0; stage <= 5; stage++) {
    const colors = new Set();
    let contact = false;
    const c = {
      fillRect(x, y, w, h) {
        colors.add(this.fillStyle);
        if (x <= target.x && target.x < x + w && y <= target.y && target.y < y + h) contact = true;
      },
    };
    drawYoungNautilus(c, stage * .7, stage, target);
    assert.ok(contact);
    assert.ok(colors.has('#62e6cb'));
    assert.equal(colors.has('#fa7977'), stage === 5);
  }
});
