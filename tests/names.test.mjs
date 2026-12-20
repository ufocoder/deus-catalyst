import test from 'node:test';
import assert from 'node:assert/strict';
import { customNames, nameKeys, nameLimit, worldNames } from '../src/game/names.ts';
import { generateWorld } from '../src/world.ts';

const home = generateWorld(() => 0.5);

test('Названия планеты и вида остаются прежними при развитии цивилизации', () => {
  for (const kind of ['rocky', 'icy', 'giant']) {
    const world = { ...home, kind };
    const body = [0, 1, 0, 2];
    const start = worldNames(world, []);
    const species = worldNames(world, body);
    const later = worldNames(world, [...body, 1, 2], { way: 1, value: 1, home: 2 });
    assert.equal(later.planet, start.planet);
    assert.equal(later.species, species.species);
    assert.notEqual(later.civilization, species.civilization);
    assert.notEqual(start.planet, worldNames({ ...world, slot: world.slot + 1 }, []).planet);
    for (const key of nameKeys) assert.ok(later[key]?.length > 0 && later[key].length <= nameLimit);
  }
});

test('Для старого сохранения и пустых полей используются исходные названия', () => {
  assert.deepEqual(customNames(), {});
  assert.deepEqual(customNames({
    planet: '  Синий   мир  ', species: ' ', settlement: null, ship: 'а'.repeat(nameLimit + 1), extra: 'лишнее',
  }), { planet: 'Синий мир' });
});
