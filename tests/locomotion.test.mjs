import test from 'node:test';
import assert from 'node:assert/strict';
import { generateWorld } from '../src/world.ts';
import { creatureForm, creatureHabitat, gait, gaitOptions, habitatScene, specialization, speciesName } from '../src/morphology.ts';
import { biologyRoutes } from '../src/scenarios/biology.ts';
import { movementStep } from '../src/scenarios/movement.ts';
import { movementNote } from '../src/game/locomotion.ts';

const world = generateWorld(() => 0.5);

test('Смена среды запускает сцену один раз и учитывает последующий выбор крыльев', () => {
  const home = { ...world, kind: 'rocky', gravity: 8, water: 1 };
  const leaf = Array(27).fill(0);
  const star = [...leaf];
  star[3] = 1;
  assert.equal(creatureForm(home, star), 'Звезда');
  for (const body of [star, leaf]) {
    assert.equal(habitatScene(home, body, [...body, 3]), 'first-shore');
    assert.equal(habitatScene(home, body, [...body, 0]), undefined);
    assert.equal(habitatScene(home, body, [...body, -1]), undefined);
    assert.equal(habitatScene(home, [...body, 3], [...body, 3, 0]), undefined);
    for (const kind of ['icy', 'giant']) {
      assert.equal(habitatScene({ ...home, kind }, body, [...body, 3]), undefined);
      assert.equal(habitatScene({ ...home, kind }, body, [...body, 1]), undefined);
    }
  }
  assert.equal(habitatScene(home, leaf, [...leaf, 1]), 'first-flight');
  assert.equal(habitatScene(home, [...leaf, 1], [...leaf, 1, 0]), undefined);
  assert.equal(habitatScene(home, [...leaf, 2], [...leaf, 2, 1]), 'first-flight');
  assert.equal(habitatScene(home, [...leaf, 2, 1], [...leaf, 2, 1, 0]), undefined);
});

test('Названия из прилагательных согласуются со словом «вид»', () => {
  assert.equal(speciesName(creatureForm(world, [1, 1, 1, 0])), 'Восьмирукий вид');
  assert.equal(speciesName(creatureForm(world, [0, 1, 1, 0])), 'Наутилус');
  for (const name of ['Ярусник', 'Гребнехвост', 'Медуза', 'Ходульник']) {
    assert.equal(speciesName(name), name);
  }
});

test('на скалистом берегу разные способы ходьбы дают разные формы', () => {
  const home = { ...world, kind: 'rocky', gravity: 8, water: 1 };
  const path = [...Array(27).fill(0), 3];
  const options = gaitOptions(home, path);
  for (const [mode, form] of [['paws', 'Гребнехвост'], ['bird', 'Ходульник'], ['hoof', creatureForm(home, path)]]) {
    const selected = [...path, options.indexOf(mode)];
    assert.equal(creatureForm(home, selected), form);
    assert.equal(creatureHabitat(home, selected), 'land');
  }
});

test('паучья походка меняет форму и сохраняется у потомков', () => {
  const home = { ...world, kind: 'rocky', gravity: 8, water: 1 };
  const path = [1, 0, 0, 1, ...Array(23).fill(1), 3];
  assert.equal(creatureForm(home, path), 'Ярусник');
  const step = movementStep(biologyRoutes.rocky[28], home, path);
  const index = step.choices.findIndex(choice => choice.label.includes('восемь суставчатых ног'));
  assert.ok(index >= 0);
  const form = creatureForm(home, [...path, index, 0, 1]);
  assert.equal(form, 'Паукообразное');
  assert.equal(speciesName(form), 'Паукообразный вид');
});

test('Скалолаз доступен на открытых скалах, а в расщелинах по-прежнему развивается прямоход', () => {
  const home = { ...world, kind: 'rocky', water: 1 };
  const body = Array(27).fill(0);
  const path = [...body, 3];
  const step = movementStep(biologyRoutes.rocky[28], home, path);
  const index = step.choices.findIndex(c => c.label.includes('цепляться руками'));
  assert.equal(index, 4);
  assert.deepEqual(step.choices[index].effect, { intellect: 7, ecosystem: -4 });
  assert.equal(creatureForm(home, [...path, index]), 'Скалолаз');
  assert.equal(creatureForm(home, [...body, 2, 3]), 'Прямоход');
  for (const kind of ['icy', 'giant']) assert.ok(!gaitOptions({ ...home, kind }, path).includes('climber'));
  for (const symmetry of [1, 2, 3]) {
    const other = path.slice();
    other[3] = symmetry;
    assert.ok(!gaitOptions(home, other).includes('climber'));
  }
});

test('Новая ниша даёт 20 способов передвижения без смены походки на поздних этапах', () => {
  const seen = new Set();
  for (const kind of ['rocky', 'icy', 'giant']) {
    const route = biologyRoutes[kind];
    for (const gravity of [5, 14]) {
      const home = { ...world, kind, gravity, water: 1 };
      for (let n = 0; n < 108; n++) {
        const path = Array(27).fill(0);
        for (let i = 0; i < 3; i++) path[i] = Math.floor(n / 3 ** i) % 3;
        path[3] = Math.floor(n / 27);
        const niche = movementStep(route[27], home, path);
        assert.equal(niche.choices.length, 4);
        path.push(3);
        assert.equal(gait(home, path), undefined);
        const step = movementStep(route[28], home, path);
        const options = gaitOptions(home, path);
        assert.equal(options.length, step.choices.length);
        for (const [i, choice] of step.choices.entries()) {
          const selected = [...path, i];
          const id = gait(home, selected);
          assert.equal(id, options[i]);
          assert.equal(specialization(home, selected), undefined);
          assert.equal(choice.note, movementNote(id));
          assert.equal(gait(home, [...selected, ...Array(24).fill(2)]), id);
          const medium = kind === 'giant' || id === 'winged' ? 'air'
            : kind === 'icy' || id === 'jet' ? 'water' : 'land';
          assert.equal(creatureHabitat(home, selected), medium);
          seen.add(id);
        }
      }
    }
  }
  assert.equal(seen.size, 20);
});

test('Прежние ниши и пропуск хода не добавляют новые конечности', () => {
  for (const niche of [-1, 0, 1, 2, 3]) {
    const path = [...Array(27).fill(0), niche];
    assert.equal(gait(world, [...path, -1]), undefined);
    if (niche !== 3) assert.deepEqual(gaitOptions(world, path), []);
  }
});

test('Камнезвон и Эхолов занимают пятый выбор на скалах и остаются на суше', () => {
  const home = { ...world, kind: 'rocky', water: 1 };
  for (const [symmetry, options, name] of [
    [1, ['rays', 'crab', 'piston', 'spider', 'kamnezvon'], 'Камнезвон'],
    [2, ['sole', 'snake', 'roll', 'arms', 'echolov'], 'Эхолов'],
  ]) {
    const path = [0, 0, 0, symmetry, ...Array(23).fill(0), 3];
    assert.deepEqual(gaitOptions(home, path), options);
    for (const kind of ['icy', 'giant']) assert.ok(!gaitOptions({ ...home, kind }, path).includes(options[4]));
    const adult = [...path, 4, 0, 1];
    assert.equal(creatureForm(home, adult), name);
    assert.equal(creatureHabitat(home, adult), 'land');
  }
});
