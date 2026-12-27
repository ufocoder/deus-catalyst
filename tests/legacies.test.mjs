import test from 'node:test';
import assert from 'node:assert/strict';
import { msg } from '../src/locales/index.ts';
import { silhouette } from '../src/ui/collectionIcons.ts';
import { catalogue, discoveries, newDiscoveries, hasVictory, markDiscovery, previewCollection, readCollection, recordCollection, replayTip, unreadDiscovery, visibleCatalogue } from '../src/game/collection.ts';
import { episodeNumbers } from '../src/game/types.ts';
import hints from '../src/locales/hints/ru.json' with { type: 'json' };
import { losses, chronicle } from '../src/game/journal.ts';
import { neighbourSettlements } from '../src/game/planetLife.ts';
import { crisis } from '../src/crises.ts';
import { advance, campaign, founding, nextCityDecision } from '../src/society.ts';
import { socialStory } from '../src/game/community.ts';
import { rockShelters } from '../src/morphology.ts';
import { generateWorld, systemAt } from '../src/world.ts';
import { projects } from '../src/game/horizons.ts';

const world = { ...systemAt(generateWorld(() => .5), 77), kind: 'rocky', water: 0, volcanism: 0 };
const mind = { singers: 12, weavers: 1, guide: 'shell', guides: 3, path: 'network', scores: [62, 68, 64, 77] };
const foundation = { scores: [60, 55, 60, 65], choices: [0], charter: { way: 0, kind: 'league', domain: 3 } };

test('После победы совет ведёт к другому виду или финалу и отдаёт приоритет неизвестному', () => {
  const tips = msg.voyageResult.tips;
  const keys = Object.keys(tips);
  assert.equal(keys.length, 15);
  assert.equal(new Set(Object.values(tips)).size, keys.length);
  for (const key of keys) {
    const [group, id] = key.split('.');
    assert.ok(['forms', 'endings'].includes(group) && catalogue[group].some(([name]) => name === id));
    const others = keys.filter(k => k !== key);
    assert.equal(replayTip([], new Set(others)), tips[key]);
    assert.equal(replayTip(others, new Set(keys)), tips[key]);
  }
});

test('Для каждого сохранённого ключа есть отдельное объяснение получения', () => {
  for (const [group, entries] of Object.entries(catalogue)) {
    const reasons = msg.collection.reasons[group];
    assert.deepEqual(Object.keys(reasons).sort(), entries.map(([id]) => id).sort());
    assert.equal(new Set(Object.values(reasons)).size, entries.length);
    for (const [id, label] of entries) {
      assert.ok(reasons[id].trim() && reasons[id] !== label && reasons[id] !== hints[group][id], id);
      assert.doesNotMatch(reasons[id], /[{}]/);
    }
  }
});

test('У каждого открытия своя подсказка без названия ответа', () => {
  const seen = new Set();
  for (const [group, entries] of Object.entries(catalogue)) {
    assert.deepEqual(Object.keys(hints[group]).sort(), entries.map(([id]) => id).sort());
    for (const [id, label] of entries) {
      const hint = hints[group][id];
      assert.ok(hint.trim() && !seen.has(hint), id);
      assert.ok(!hint.toLowerCase().includes(label.toLowerCase()), id);
      seen.add(hint);
    }
  }
});

test('Открытия показывают только знакомые этапы и не считают будущие события', () => {
  const entries = new Set(['events.unknown']);
  const visible = () => visibleCatalogue(entries);
  const tabs = () => Object.keys(catalogue).filter(group => visible()[group].length);
  assert.deepEqual(tabs(), []);
  entries.add('events.shadow');
  assert.deepEqual(tabs(), ['events']);
  assert.deepEqual(visible().events.map(([id]) => id), ['stardust', 'shadow', 'spectrum', 'lightTrap', 'blueStar', 'greenWorld']);
  entries.add('events.reserve');
  assert.equal(visible().events.length, 10);
  entries.add('forms.star');
  assert.deepEqual(tabs(), ['forms', 'events']);
  assert.ok(visible().forms.some(([id]) => id === 'star'));
  assert.ok(!visible().forms.some(([id]) => id === 'upright'));
  entries.add('events.migration');
  assert.deepEqual(visible().forms, catalogue.forms);
  entries.add('neighbours.singers');
  assert.deepEqual(tabs(), ['forms', 'neighbours', 'events']);
  entries.add('events.echo');
  assert.equal(visible().events.length, 26);
  entries.add('events.surplus');
  assert.equal(visible().governments.length, 0);
  entries.add('governments.league');
  assert.deepEqual(visible().governments, catalogue.governments);
  entries.add('events.seal');
  assert.equal(visible().events.length, 56);
  entries.add('events.relay');
  assert.equal(visible().endings.length, 0);
  assert.deepEqual(visible().events, catalogue.events);
  entries.add('endings.heirs');
  assert.deepEqual(visible(), catalogue);
});

test('Зелёный мир открывается при поиске, голубая звезда — только за успех в миссии', () => {
  const search = (biosphere, inhabited = true) => ({
    origin: () => ({ ...world, inhabited, biosphere }), selecting: () => true,
  });
  assert.deepEqual(discoveries(search('green')), ['events.greenWorld']);
  assert.deepEqual(discoveries(search('green', false)), []);
  assert.deepEqual(discoveries(search('ocean')), []);
  const nova = (type, screen, stability) => ({
    origin: () => ({ ...world, star: { type } }), selecting: () => false,
    screen: () => screen, stats: () => ({ stability, complexity: 60, concentration: 35 }),
    biology: () => [], neighbours: () => ({ known: [] }), history: () => [], foundation: () => undefined,
  });
  assert.deepEqual(discoveries(nova('O', 'game', 40)), []);
  assert.deepEqual(discoveries(nova('B', 'nova', 40)), []);
  assert.deepEqual(discoveries(nova('O', 'nova', 39)), []);
  const win = nova('O', 'nova', 40);
  assert.deepEqual(discoveries(win), ['events.blueStar']);
  assert.deepEqual(newDiscoveries(win, new Set(discoveries(win))), []);
  assert.equal(hasVictory(new Set(discoveries(win))), false);
});

test('У тестовых эпизодов есть независимые примеры открытий без будущих событий и финалов', () => {
  const game = { origin: () => world, biology: () => [], biologyChoices: () => [] };
  let previous = new Set();
  for (const episode of episodeNumbers) {
    const items = previewCollection(game, episode);
    const visible = visibleCatalogue(items);
    assert.equal(items.size, episode);
    assert.ok([...previous].every(key => items.has(key)));
    assert.equal(visible.events.length, [0, 6, 10, 19, 26, 44, 56, 66][episode]);
    assert.equal(visible.events.filter(([id]) => items.has('events.' + id)).length, episode);
    assert.equal(visible.endings.length, 0);
    previous = items;
  }
  previous.add('endings.heirs');
  assert.equal(hasVictory(previewCollection(game, 7)), false);
});

test('После любого победного финала видна вся коллекция', () => {
  assert.equal(hasVictory(new Set()), false);
  assert.equal(hasVictory(new Set(['forms.star', 'events.relay', 'endings.unknown'])), false);
  for (const [id] of catalogue.endings) {
    const items = new Set(['endings.' + id]);
    assert.ok(hasVictory(items));
    assert.deepEqual(visibleCatalogue(items), catalogue);
  }
});

test('Индикатор хранит последнее новое открытие и не сбрасывается просмотром старого в другой вкладке', () => {
  const data = new Map();
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value), removeItem: key => data.delete(key),
  } });
  try {
    recordCollection(new Set(['events.reserve']));
    assert.equal(unreadDiscovery(readCollection()), undefined);
    markDiscovery('events.reserve');
    assert.equal(unreadDiscovery(readCollection()), 'events.reserve');
    assert.equal(unreadDiscovery(new Set()), undefined);
    recordCollection(new Set(['events.bridge']));
    markDiscovery('events.bridge');
    markDiscovery('events.reserve', true);
    assert.equal(unreadDiscovery(readCollection()), 'events.bridge');
    markDiscovery('events.bridge', true);
    assert.equal(unreadDiscovery(readCollection()), undefined);
    assert.equal(readCollection().size, 2);
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  }
});

test('Открытия сохраняются между партиями, даже если в другой вкладке появились новые записи', () => {
  let data = 'invalid';
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
    getItem: () => data, setItem: (_, value) => { data = value; },
  } });
  try {
    assert.equal(readCollection().size, 0);
    const game = {
      selecting: () => false, origin: () => world, biology: () => [0,0,0,1],
      neighbours: () => ({ known: ['singers', 'guides'], guide: 'shell' }),
      foundation: () => foundation, history: () => [{ encounter: { id: 'relay' } }],
      screen: () => 'flight', horizon: () => 'flight', alternate: () => undefined,
    };
    const first = discoveries(game);
    const notices = newDiscoveries(game, new Set());
    assert.deepEqual(notices.map(item => item.key), first);
    assert.ok(notices.every(item => catalogue[item.group].some(([id, label]) => id === item.id && label === item.label)));
    assert.ok(notices.find(item => item.key === 'neighbours.singers').biology.length);
    assert.deepEqual(newDiscoveries(game, new Set(first)), []);
    assert.deepEqual(newDiscoveries(game, new Set(first.slice(0, -2))).map(item => item.key), first.slice(-2));
    assert.equal(hasVictory(new Set(discoveries({ ...game, screen: () => 'stranded' }))), false);
    assert.ok(hasVictory(new Set(first)));
    assert.ok(first.some(id => id.startsWith('forms.')));
    for (const id of ['neighbours.singers', 'neighbours.shell', 'governments.league', 'events.relay', 'endings.legacy-flight'])
      assert.ok(first.includes(id));
    assert.deepEqual(discoveries({ selecting: () => true, origin: () => world }), []);
    assert.ok(recordCollection(new Set(first)));
    assert.ok(hasVictory(readCollection()));
    const second = discoveries({ ...game, alternate: () => 'engineers' });
    recordCollection(new Set(second));
    assert.deepEqual(readCollection(), new Set([...first, 'endings.engineers']));
    for (const group of [catalogue.forms, catalogue.neighbours]) {
      const icons = group.map(([id]) => silhouette(id));
      assert.ok(icons.every(Boolean));
      assert.equal(new Set(icons).size, group.length);
    }
    for (const group of Object.values(catalogue)) {
      assert.equal(new Set(group.map(([id]) => id)).size, group.length);
      assert.ok(group.every(([, name]) => !!name));
    }
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  }
});

test('Хроника выбирает решения разных эпох и учитывает потери независимо от прироста других шкал', () => {
  const turn = title => ({ text: title + ' · Выбор — Итог', milestone: 'evolution' });
  const loss = losses([50,60,30], [44,52,80]);
  assert.equal(loss, 14);
  const a = turn('Деление'), b = turn('Слух'), c = turn(msg.community.government.title);
  const crisis = { text: 'Удар', disaster: 'Удар', loss };
  const history = [turn('Начало'), a, {chapter:'creatures'}, b, {text:'Голод',disaster:'Голод',loss:10},
    {chapter:'society'}, turn('Группы'), crisis, c, {chapter:'space'}, turn('Проект')];
  assert.deepEqual(chronicle(history), {highlights:[a,b,c], crisis});
  assert.deepEqual(chronicle([{text:'Старая запись'}]).highlights, []);
});

test('Предки и общественный уклад усиливают соответствующие проекты', () => {
  const base = campaign(world, mind, 'union', 'land');
  const group = campaign(world, {...mind, photosynthesis:true}, 'union', 'land', foundation);
  const solo = campaign(world, mind, 'union', 'land', {...foundation, charter: {...foundation.charter, way:2}});
  assert.equal(group[6].options[1][1][4], base[6].options[1][1][4] + 6);
  assert.equal(group[4].options[1][1][1], base[4].options[1][1][1] + 6);
  assert.equal(solo[6].options[2][1][2], base[6].options[2][1][2] + 6);
  const state = {choices: Array(12).fill(0), crisis:0};
  const order = path => socialStory(state, {...mind, path})[12].options[2][1][2];
  assert.ok(order('network') > order('arms'));
  const path = Array(30).fill(0);
  path[27] = 2;
  assert.ok(rockShelters(world, path));
  assert.equal(rockShelters({...world, kind:'icy'}, path), false);
  assert.equal(new Set(Object.values(projects).map(p => p.goals.join())).size, 6);
});

test('Соседние виды выходят на орбиту по мере развития, на изолированной планете их нет', () => {
  assert.deepEqual(neighbourSettlements({...mind, isolated:true}, 16, 16), []);
  assert.equal(neighbourSettlements(mind, 7)[0].stage, 'camp');
  const sites = neighbourSettlements(mind, 16, 12);
  assert.equal(sites.length, 3);
  assert.ok(sites.every(site => site.stage === 'city'));
  const at = n => neighbourSettlements(mind, 16, 16, {path:Array(n).fill(0), horizon:'flight'});
  assert.equal(at(9)[0].stage, 'orbit');
  assert.ok(at(16).every(site => site.stage === 'fleet'));
});

test('Под водой показаны последствия удара по океану с тем же балансом и защитой', () => {
  const state = { ...founding(70, 65, true, {...mind, shelters:true}, foundation), course:'union',
    path:[0,0,0,0,0], technology:2 };
  const sea = {...world, terrainSeed: 0, water: 1};
  const underwater = crisis(sea, state, 'water');
  const shore = crisis(sea, state, 'land');
  assert.equal(underwater.title, msg.crises.oceanImpact.title);
  assert.ok(underwater.story.startsWith(msg.crises.oceanImpact.story));
  assert.equal(underwater.options[0][0], msg.crises.oceanImpact.rescue);
  assert.equal(shore.title, msg.crises.meteor.title);
  assert.deepEqual(underwater.options.map(o=>o.slice(1)), shore.options.map(o=>o.slice(1)));
  const hit = advance(state, underwater, 0);
  const shortage = Array.from({length:50}, (_,i)=>crisis({...sea,terrainSeed:i*2},hit,'water'))
    .find(step=>step?.event==='shortage');
  assert.ok(shortage.story.startsWith(msg.cascade.oceanImpact));
  assert.equal(crisis({...sea,kind:'icy'},state,'water').title, msg.crises.flood.title);
});

test('Последствия катастрофы зависят от запасов и способа помощи, каждая фаза происходит один раз', () => {
  const state = { ...founding(70, 65, true, {...mind, shelters:true}, foundation), course:'union',
    path: [0,0,0,0,0], technology:2 };
  const meteor = crisis(world, state);
  assert.equal(meteor.event, 'disaster');
  assert.equal(meteor.options[0][1][2], crisis(world, {...state, shelters:false}).options[0][1][2] + 6);
  const hit = advance({...state, shelters:false}, crisis(world, {...state, shelters:false}), 0);
  const cases = Array.from({length:100}, (_,terrainSeed) => ({...world,terrainSeed}));
  const home = cases.find(w => crisis(w,hit)?.event === 'shortage');
  assert.ok(home && cases.some(w => !crisis(w,hit)));
  assert.equal(crisis(home, {...hit, provisions:undefined}), undefined);
  const hunger = crisis(home, hit);
  assert.ok(hunger.options[0][1][4] > crisis(home,{...hit,provisions:false}).options[0][1][4]);
  const story = campaign(home, mind, 'union', 'land', foundation);
  function migrate(i) {
    const helped = advance(hit, hunger, i);
    assert.equal(helped.path.length,5);
    assert.equal(crisis(home, helped),undefined);
    const city = advance(helped, nextCityDecision(home,helped,story), 0);
    const step = crisis(home,city);
    assert.equal(step.event,'migration');
    assert.equal(crisis(home,advance(city,step,0)), undefined);
    return step;
  }
  assert.ok(migrate(0).options[0][1][2] > migrate(2).options[0][1][2]);
  assert.ok(migrate(1).options[1][1][2] > migrate(0).options[1][1][2]);
});
