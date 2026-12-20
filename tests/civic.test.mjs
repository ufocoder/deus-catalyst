import test from 'node:test';
import assert from 'node:assert/strict';
import { civicStyle, districtStyle } from '../src/game/civicStyle.ts';
import { civicBuildings } from '../src/render/civic.ts';
import { msg } from '../src/locales/index.ts';

test('Все формы правления имеют архитектуру, старые сохранения без устава сохраняют вид города', () => {
  const styles = Object.keys(msg.community.governments).map(civicStyle);
  assert.deepEqual(new Set(styles), new Set(Object.keys(msg.cityStyles)));
  assert.equal(civicStyle(undefined), undefined);
  assert.equal(civicStyle('crown'), 'capital');
  assert.equal(civicStyle('collective'), 'network');
  assert.equal(civicStyle('solitary'), 'outposts');
  assert.equal(civicStyle('symbiosis'), 'twin');
});

test('В союзе видов соседние районы строят по-разному, сохраняя исходный стиль в центре', () => {
  for (let local = 0; local < 4; local++) {
    assert.equal(districtStyle('twin', local, 2), local);
    assert.notEqual(districtStyle('twin', local, 1), local);
    assert.equal(districtStyle(undefined, local, 1), local);
  }
});

test('При одинаковых условиях силуэты различимы, при отключении энергии сеть перестаёт пульсировать', () => {
  const shapes = new Set();
  for (const style of Object.keys(msg.cityStyles)) {
    const pixels = [];
    const context = { fillRect: (...args) => pixels.push(args) };
    const bases = [[45,160,20],[155,145,38],[270,175,21]];
    const frame = civicBuildings(context, style, bases, 95, true);
    assert.ok(pixels.length);
    assert.ok(pixels.flat().every(Number.isFinite));
    shapes.add(JSON.stringify(pixels));
    if (style === 'network') {
      pixels.length = 0;
      frame(0);
      const start = pixels.splice(0);
      frame(.6);
      assert.notDeepEqual(pixels, start);
      const outage = civicBuildings(context, style, bases, 95, false);
      pixels.length = 0;
      outage(1);
      assert.equal(pixels.length, 0);
    }
  }
  assert.equal(shapes.size, Object.keys(msg.cityStyles).length);
});
