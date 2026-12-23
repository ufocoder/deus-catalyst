import test from 'node:test';
import assert from 'node:assert/strict';
import { report } from '../src/game/turnReport.ts';
import { saveProgress, readProgress } from '../src/game/progress.ts';

test('saving preserves orbit lifetimes, planet chances and decisions', t => {
  const values = new Map();
  Object.defineProperty(globalThis, 'localStorage', { configurable:true, value:{
    setItem:(k,v)=>values.set(k,v), getItem:k=>values.get(k), removeItem:k=>values.delete(k)
  }});
  t.after(() => { delete globalThis.localStorage; });
  const data = { screen:'game', episode:1, difficulty:'hard', splitBiology:true, checkpoint:{number:1, stats:{}}, stats:{}, history:[], lineage:[],
    age:12, decisions:[0,-1], biology:[], last:report({ label: 'a', note: 'b', duration: 1, advice: 'advice', event: 'event' }, ['x','y'],[1,2],[1,0]),
    origin:{star:{}, end:Infinity, forecast:{planets:new Map([[2,55]])}} };
  assert.ok(saveProgress(data));
  assert.deepEqual(readProgress(), data);
  saveProgress();
  assert.equal(readProgress(), undefined);
});

test('Сводка пропускает неизменные показатели, а подсказки сохраняют порядок шкал', () => {
  const turn = report({ label: 'a', note: 'b', duration: 1 }, ['x', 'y', 'z'], [1, 2, 5], [1, 0, 9]);
  assert.deepEqual(turn.changes, ['y 2 → 0', 'z 5 → 9']);
  assert.deepEqual(turn.deltas, [0, -2, 4]);
});

test('Старые сохранения сохраняют порядок решений и получают новые номера поздних эпизодов', () => {
  let stored;
  globalThis.localStorage = { setItem: (_, v) => { stored = v; }, getItem: () => stored };
  try {
    for (const [number, screen, expected] of [[1,'legacy',1],[2,'game',2],[3,'mind',4],[4,'civilization',7]]) {
      const data = { screen, goal: number, episode: number === 1 ? 1 : 2, checkpoint: { number, stats: {} },
        stats: {}, history: [], lineage: [], age: 12, decisions: [], biology: number === 1 ? [] : [0,1,1],
        origin: { star: {}, forecast: { planets: new Map() } } };
      saveProgress(data);
      const loaded = readProgress();
      assert.equal(loaded.splitBiology, number === 1);
      assert.equal(loaded.checkpoint.number, expected);
      assert.equal(loaded.goal, expected);
      assert.deepEqual(loaded.biology, data.biology);
      saveProgress(loaded);
      assert.deepEqual(readProgress(), loaded);
    }
  } finally { delete globalThis.localStorage; }
});

test('Журнал сохраняет даты и катастрофы, старым записям не приписывает возраст', () => {
  let stored;
  globalThis.localStorage = { setItem: (_, v) => { stored = v; }, getItem: () => stored };
  try {
    const recorded = { age: 1732.552, text: 'Звёздная буря · Подключить резервы — Связь восстановлена.', disaster: 'Катастрофа' };
    const legacy = 'Выбор мира · Ледяная планета';
    const data = {
      screen: 'civilization', episode: 2, splitBiology: true, stats: {}, lineage: [], age: 1732.562,
      decisions: [], biology: [], origin: { star: {}, forecast: { planets: new Map() } },
      history: [legacy, recorded], checkpoint: { number: 5, stats: {}, history: [legacy] },
    };
    saveProgress(data);
    const loaded = readProgress();
    assert.deepEqual(loaded.history, [{ text: legacy }, recorded]);
    assert.deepEqual(loaded.checkpoint.history, [{ text: legacy }]);
    saveProgress(loaded);
    assert.deepEqual(readProgress(), loaded);
  } finally { delete globalThis.localStorage; }
});

test('Сохранённый проект ковчега продолжает ветку машин с того же хода', () => {
  let stored;
  globalThis.localStorage = { setItem: (_, v) => { stored = v; }, getItem: () => stored };
  try {
    const society = { horizon: 'ark', path: Array(13).fill(1), levels: [60, 65, 75, 60, 70] };
    saveProgress({
      screen: 'civilization', episode: 2, splitBiology: true, stats: {}, lineage: [], age: 12,
      decisions: [], biology: [], origin: { star: {}, forecast: { planets: new Map() } },
      history: [{ text: 'ark' }], checkpoint: { number: 5, stats: {} },
      city: { society, reserves: 2, launch: false }, lost: { society },
    });
    const data = readProgress();
    assert.deepEqual(data.city.society, { ...society, horizon: 'machines' });
    assert.deepEqual(data.lost.society, data.city.society);
    assert.equal(data.history[0].text, 'ark');
  } finally { delete globalThis.localStorage; }
});

test('Старое сохранение не раскрывает будущие бонусы в журнале, при повторе и в отчёте', t => {
  const values = new Map();
  globalThis.localStorage = { setItem: (k, v) => values.set(k, v), getItem: k => values.get(k) };
  t.after(() => { delete globalThis.localStorage; });
  const note = 'Гости оставили карту звёзд. В эпизоде «Путь к звёздам» связь получит +4.';
  const visit = { text: 'Встреча · ' + note + ' Сородичи вернулись.', age: 100, milestone: 'decision' };
  const expected = { ...visit, text: 'Встреча · Гости оставили карту звёзд. Сородичи вернулись.' };
  const last = report({ label: 'Ответить', note, duration: 1 }, ['Связь'], [40], [44]);
  saveProgress({
    screen: 'mind', episode: 2, splitBiology: true, checkpoint: { number: 4, stats: {}, history: [visit] },
    stats: {}, history: [visit, 'Связисты восстановили правила передачи. Если выбрать «Первый контакт», после установления связи можно будет открыть сеть для других миров. Связь +4'],
    age: 120, decisions: [], biology: [], lineage: [], last,
    origin: { star: {}, forecast: { planets: new Map() } },
  });
  const loaded = readProgress();
  assert.deepEqual(loaded.history, [expected, { text: 'Связисты восстановили правила передачи. Связь +4' }]);
  assert.deepEqual(loaded.checkpoint.history, [expected]);
  assert.equal(loaded.last.note, 'Гости оставили карту звёзд.');
  assert.deepEqual(loaded.last.deltas, last.deltas);
  assert.deepEqual(loaded.last.changes, last.changes);
  saveProgress(loaded);
  assert.deepEqual(readProgress(), loaded);
});

test('Загрузка незавершённых или повреждённых сохранений не затирает исходную запись', t => {
  let stored;
  globalThis.localStorage = { getItem: () => stored, setItem: (_, value) => { stored = value; } };
  t.after(() => { delete globalThis.localStorage; });
  const base = {
    screen: 'game', episode: 1, age: 0, stats: {}, history: [], lineage: [], decisions: [], biology: [],
    origin: { star: {}, forecast: { planets: new Map() } }, checkpoint: { number: 1, stats: {} },
  };
  stored = '{';
  assert.equal(readProgress(), undefined);
  for (const fields of [{ screen: 'unknown' }, { screen: 'community' }, { screen: 'foundation' },
    { origin: {} }, { checkpoint: null }, { history: null }]) {
    saveProgress({ ...base, ...fields });
    const raw = stored;
    assert.equal(readProgress(), undefined);
    assert.equal(stored, raw);
  }
});
