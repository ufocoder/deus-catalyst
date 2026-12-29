import test from 'node:test';
import assert from 'node:assert/strict';
import { originFilm, originCaption, originSeconds } from '../src/game/originFilms.ts';

test('Эпизод I · сцены следуют за решениями и учитывают тип мира', () => {
  const turns = kind => Array.from({ length: 25 }, (_, i) => originFilm(kind, Array(i + 1).fill(0)));
  const rocky = turns('rocky');
  assert.deepEqual(rocky.flatMap((scene, i) => scene ? [[i + 1, scene]] : []), [
    [3, 'ocean'], [5, 'organic'], [6, 'reactions'], [11, 'chains'], [16, 'shell'], [19, 'division'], [25, 'birth'],
  ]);
  for (const kind of ['icy', 'giant']) {
    assert.equal(turns(kind)[2], undefined);
    assert.deepEqual(turns(kind).slice(3), rocky.slice(3));
  }
  for (const scene of Object.keys(originSeconds)) assert.equal(originCaption(scene, []).length, 3);
});

test('Несостоявшиеся события пропускаются, варианты событий меняют подпись', () => {
  for (const [turn, skip, variant] of [[16, 2, 1], [19, 1, 2]]) {
    const choices = Array(turn - 1).fill(0);
    for (const value of [-1, skip]) assert.equal(originFilm('rocky', [...choices, value]), undefined);
    const film = originFilm('rocky', [...choices, 0]);
    assert.notDeepEqual(originCaption(film, [...choices, 0]), originCaption(film, [...choices, variant]));
  }
  assert.notDeepEqual(originCaption('ocean', [0, 0, 1]), originCaption('ocean', [0, 0, 2]));
});
