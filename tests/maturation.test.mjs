import test from 'node:test';
import assert from 'node:assert/strict';
import { bodyForm } from '../src/morphology.ts';
import { msg } from '../src/locales/index.ts';
import { samples } from '../scripts/form-samples.mjs';
import { anatomyPath, evolutionFor } from '../src/scenarios/evolution.ts';
import { maturation } from '../src/render/maturation.ts';
import { drawOrganBuds } from '../src/render/adaptation.ts';
import { appearance } from '../src/render/appearance.ts';
import { adaptationProgress, retainedAge } from '../src/render/organGrowth.ts';

test('Взросление во всех 48 ветвях сохраняет порядок после сериализации истории', () => {
  let branches = 0,
    retained = 0;
  const portraits = new Set();
  for (const { home, name, path, cell } of samples) {
    const choices = Array.from(path, (n) => Number(n) - 1);
    const route = evolutionFor(home, 60);
    const ages = route.map(({ stage }, i) => {
      const biology = anatomyPath(choices.slice(0, i + 1));
      const age = maturation({ biology, stage });
      assert.equal(maturation({ biology: JSON.parse(JSON.stringify(biology)), stage }), age, name);
      return age;
    });
    const first = route.findIndex((s) => s.stage === 6 && s.phase === 1);
    assert.equal(ages[first], 0, name);
    assert.equal(ages.at(-1), 1, name);
    assert.deepEqual(
      [...ages].sort((a, b) => a - b),
      ages,
      name,
    );
    assert.deepEqual(ages.slice(first), Array.from({ length: 15 }, (_, i) => i / 14), name);
    const biology = anatomyPath(choices.slice(0, first + 1));

    if (bodyForm(home, biology) === name && name !== msg.forms.webbedOctopus) {
      retained++;
      continue;
    }
    branches++;
    const look = appearance({ home, biology, stage: 6, chemistry: cell.chemistry });
    let pixels = 0;
    const strokes = [];
    const c = {
      save() {},
      restore() {},
      translate() {},
      scale() {},
      fillRect(x, y, w, h) {
        if (
          ![x, y, w, h].every(Number.isInteger) ||
          x < -90 ||
          y < -90 ||
          x + w > 90 ||
          y + h > 90 ||
          !/^#[a-f0-9]{6}$/i.test(this.fillStyle)
        )
          assert.fail(name);
        strokes.push([x, y, w, h, this.fillStyle]);
        pixels += w * h;
      },
    };
    drawOrganBuds(c, look, name, 1.1, 0.6);
    assert.ok(pixels > 1000, name);
    const signature = JSON.stringify(strokes);
    assert.ok(!portraits.has(signature), 'Повторный портрет зачатков: ' + name);
    portraits.add(signature);
  }
  assert.equal(branches, 30);
  assert.equal(retained, 18);
});

test('Рост органов проходит через оба промежуточных портрета без скачка', () => {
  const frames = Array.from({ length: 121 }, (_, i) => adaptationProgress(i / 20));
  assert.deepEqual([frames[0], frames[26], frames[74], frames[94], frames[120]], [0, 0.31, 0.49, 0.68, 0.68]);
  assert.ok(frames.every((v, i) => !i || (v >= frames[i - 1] && v - frames[i - 1] < 0.013)));
});

test('Рост сохранённого тела заметен между портретами и продолжается после специализации', () => {
  const frames = Array.from({ length: 95 }, (_, i) => retainedAge(adaptationProgress(i / 20), 0));
  assert.equal(frames[0], 0);
  assert.ok(frames[74] - frames[26] > 0.24);
  assert.ok(frames.every((v, i) => !i || (v >= frames[i - 1] && v - frames[i - 1] < 0.01)));
  assert.ok(retainedAge(1, 0.12) > frames.at(-1));
  assert.equal(retainedAge(1, 1), 1);
});

test('Камнезвон и Эхолов постепенно расправляют конечности и продолжают расти после выхода на сушу', async () => {
  const { drawLandCreature } = await import('../src/render/landCreatures.ts');
  for (const id of ['kamnezvon', 'echolov']) {
    const bounds = Array.from({ length: 101 }, (_, i) => {
      let left = 90, right = -90, top = 90, bottom = -90;
      drawLandCreature({
        fillRect(x, y, w, h) {
          left = Math.min(left, x);
          right = Math.max(right, x + w);
          top = Math.min(top, y);
          bottom = Math.max(bottom, y + h);
        },
      }, id, 1, i / 100);
      return [left, right, top, bottom];
    });
    const width = i => bounds[i][1] - bounds[i][0];
    const height = i => bounds[i][3] - bounds[i][2];
    assert.ok(width(31) < width(49) && width(49) < width(68), id);
    assert.ok(height(68) < height(100), id);
    for (let i = 1; i < bounds.length; i++) {
      assert.ok(bounds[i].every((v, j) => Math.abs(v - bounds[i - 1][j]) <= 5), id + ' ' + i);
    }
  }
});
