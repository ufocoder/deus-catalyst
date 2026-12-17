import test from 'node:test';
import assert from 'node:assert/strict';
import { impactFor } from '../src/game/observation.ts';
import { approachPath, drawApproach, trajectory, drawComet } from '../src/render/comet.ts';
import { biologyRoutes } from '../src/scenarios/biology.ts';

test('пролёт, ледяное тело и метеоритный дождь различаются на всех планетах', () => {
  for (const [kind, steps] of Object.entries(biologyRoutes)) {
    const i = steps.findIndex(step => step.era === 'comet');
    const impact = choice => impactFor(kind, 2, i, steps[i].era, choice);
    assert.equal(impact(0), undefined);
    assert.equal(impact(1), 'fragments');
    assert.equal(impact(2), 'comet');
    assert.equal(impact(-1), undefined);
    assert.equal(impactFor(kind, 1, 0, undefined, 2), kind === 'giant' ? undefined : 'meteor');
    assert.equal(impactFor(kind, 1, 3, undefined, 0), 'comet');
    assert.equal(impactFor(kind, 1, 3, undefined, 1), kind === 'rocky' ? 'fragments' : undefined);
    assert.equal(impactFor(kind, 1, 3, undefined, 2), undefined);
  }
});

test('до решения комета приближается к родной планете, оставаясь за пределами диска', () => {
  for (const [width, height] of [[160, 160], [280, 160], [160, 220], [516, 600]]) {
    const cx = width / 2, cy = height / 2;
    let previous = Infinity;
    for (const time of [0, 1, 3, 10, 60, 3600]) {
      const { x, y } = approachPath(width, height, 38, time);
      const distance = Math.hypot(x - cx, y - cy);
      assert.ok(distance < previous && distance > 38);
      assert.ok(Math.hypot((x - cx) / cx, (y - cy) / cy) < 1);
      previous = distance;
    }
  }
});

test('точки удара остаются на поверхности', () => {
  for (const r of [36, 54, 68]) {
    const points = new Set();
    for (let i = 0; i < 5; i++) {
      const hit = trajectory(r, .7, i);
      const end = trajectory(r, 1, i);
      assert.ok(Math.hypot(hit.x, hit.y) < r);
      assert.deepEqual([hit.x, hit.y], [end.x, end.y]);
      points.add(hit.x);
    }
    assert.equal(points.size, 5);
  }
});

test('отрисовка всех фаз не выходит за пределы прозрачности и завершает эффект', () => {
  let painted;
  const ctx = {
    canvas: { width: 160, height: 160 },
    save() {}, restore() {}, translate() {}, scale() {},
    createRadialGradient: () => ({ addColorStop() {} }),
    fillRect(...args) {
      assert.ok(args.every(Number.isFinite));
      assert.ok(this.globalAlpha >= 0 && this.globalAlpha <= 1);
      if (this.globalAlpha > 0) painted++;
    },
  };
  painted = 0;
  drawApproach(ctx, 38, 60);
  assert.ok(painted > 0);
  for (const kind of ['meteor', 'comet', 'fragments']) {
    for (let i = 0; i <= 60; i++) {
      painted = 0;
      drawComet(ctx, 55, i / 60, kind);
      if (i === 30) assert.ok(painted > 0);
      if (i === 60) assert.equal(painted, 0);
    }
  }
});
