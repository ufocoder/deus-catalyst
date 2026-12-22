import test from 'node:test';
import assert from 'node:assert/strict';
import { choiceContext, discoveryContext, turnContext } from '../src/game/choiceContext.ts';
import { culturalLessons, channels, signalTurn } from '../src/game/culture.ts';
import { awaken, curriculum } from '../src/game/mind.ts';
import { msg } from '../src/locales/index.ts';
import { advance, campaign, founding } from '../src/society.ts';
import { generateWorld, systemAt } from '../src/world.ts';

test('explanations pair the main benefit with the main cost, even when both biggest changes are gains', () => {
  assert.equal(choiceContext(7, [1, 0, 15, 9, -2]), 'Города могут производить больше, но расход энергии растёт');
  assert.equal(choiceContext(2, [-5, 0]), 'Выжить труднее');
  assert.equal(choiceContext(4, [0, 0, 4, 2]), 'Группа действует дружнее, опыт легче передать потомкам');
  assert.equal(choiceContext(5, [0, 0, 0, 0]), undefined);
});

test('the actual turn takes precedence over a cancelled benefit, a new cost or a full meter', () => {
  const reason = 'Запас пищи помогает пережить голод';
  const base = [5, 0, -4];
  assert.equal(turnContext(3, reason, base, [3, 0, -2]), reason);
  assert.equal(turnContext(3, reason, base, [0, 0, -2]), 'Пища заканчивается быстрее');
  assert.equal(turnContext(3, reason, base, [0, 0, 0]), msg.choiceContext.unchanged);
  assert.equal(turnContext(7, reason, [0, 0, 7, 0, 2], [0, 0, 7, 0, -3]),
    'Города могут производить больше, но расход энергии растёт');
  assert.equal(turnContext(1, reason, [0, 8, 0, 0], [-4, 8, 0, 0]),
    'Органика накапливается, но меньше энергии для реакций');
});

test('every visible meter has a non-numeric explanation for gains, costs and capped discoveries', () => {
  for (let episode = 1; episode <= 7; episode++) {
    const scores = Array(episode === 7 ? 5 : 4).fill(0);
    for (let i = 0; i < scores.length; i++) {
      scores[i] = 4;
      const gain = choiceContext(episode, scores);
      scores[i] = -4;
      const cost = choiceContext(episode, scores);
      scores[i] = 0;
      assert.ok(gain && cost && gain !== cost);
      assert.doesNotMatch(gain + cost, /[0-9↑↓{}]|undefined/);
      assert.equal(discoveryContext(episode, i, 2), gain);
      assert.equal(discoveryContext(episode, i, 0), msg.rare.limit);
    }
  }
});

test('city upkeep can reverse an apparent energy gain, and full meters do not promise growth', () => {
  const city = { ...founding(70, 70, true), levels: [50, 50, 80, 50, 50], horizon: 'flight' };
  const decision = campaign(systemAt(generateWorld(() => 0.5), 0))[3];
  const explain = () => {
    const after = advance(city, decision, 2);
    const actual = after.levels.map((v, i) => v - city.levels[i]);
    return turnContext(7, decision.why[2], decision.options[2][1], actual);
  };
  assert.ok(decision.options[2][1][4] > 0);
  assert.match(explain(), /расход энергии растёт/);
  city.levels.fill(100);
  assert.equal(explain(), 'Расход энергии растёт');
});

test('curiosity distinguishes the risks and signal explanations follow anatomy and inherited senses', () => {
  for (const [path, habitat, sense] of [['sky', 'air', 'chemical'], ['arms', 'water', 'light'], ['network', 'land', 'wave']]) {
    const mind = { ...awaken({ intellect: 70, vitality: 70, ecosystem: 70 }, path), habitat, sense };
    const lessons = culturalLessons(curriculum(path, 'giant', false, true), mind);
    assert.equal(new Set(lessons[0].why).size, 3);
    const signal = lessons[signalTurn];
    channels(path, habitat, sense).forEach((key, index) => {
      assert.equal(signal.options[index][0], msg.culture.signals[key].label);
      assert.ok(signal.why[index]);
      assert.equal(signal.why[index], msg.culture.signalTradeoffs[key]);
    });
  }
});
