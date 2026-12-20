import test from 'node:test';
import assert from 'node:assert/strict';
import { awaken, curriculum, paths } from '../src/game/mind.ts';
import { meet, socialStory } from '../src/game/community.ts';
import { foundationStory } from '../src/game/foundation.ts';
import { campaign } from '../src/society.ts';
import { generateWorld, systemAt } from '../src/world.ts';
import { projects } from '../src/game/horizons.ts';
import { cellTurns, evolutionFor, evolutionRoutes, feedingGrounds } from '../src/scenarios/evolution.ts';
import { decisionText, driftText } from '../src/game/observation.ts';
import { splitPrompt } from '../src/presentation.ts';
import { biologyRoutes } from '../src/scenarios/biology.ts';
import { planetRoutes } from '../src/scenarios/chemistry.ts';
import { novaSteps } from '../src/game/supernova.ts';

test('Во всех ветвях встречи есть один вопрос и три разных ответа с последствиями', () => {
  for (const [kind, neighbourPlan] of [
    ['rocky', 'single'], ['rocky', 'pair'], ['rocky', 'shell'], ['rocky', 'swarm'],
    ['giant', 'sail'], ['icy', 'lights'],
  ]) {
    const route = evolutionFor({ ...generateWorld(() => .5), kind }, 0, { neighbourPlan });
    for (const step of route.slice(feedingGrounds).filter(s => s.neighbourPlan)) {
      const { story, question } = splitPrompt(step.text);
      assert.ok(story && question.endsWith('?'), step.title);
      assert.doesNotMatch(story, /[?{}]/);
      assert.equal(new Set(step.choices.map(c => c.label)).size, 3);
      assert.equal(new Set(step.choices.map(decisionText)).size, 3);
    }
  }
});

test('В поздних эпизодах вопрос отделён от описания и все подстановки выполнены', () => {
  const world = generateWorld(() => .5);
  const check = ({ title, story, question, options, outcomes }) => {
    assert.ok(story.trim() && question.endsWith('?'), title);
    assert.doesNotMatch(story, /\?/, title);
    assert.equal(new Set(options.map(([label]) => label)).size, options.length, title);
    const notes = outcomes ?? options.map(option => option[2]);
    for (const text of [title, story, question, ...options.map(([label]) => label), ...notes]) {
      assert.ok(text?.trim(), title);
      assert.doesNotMatch(text, /[{}]|undefined/, title);
    }
  };
  for (const path of Object.keys(paths)) {
    const mind = awaken({ intellect: 70, vitality: 70, ecosystem: 70 }, path, { guide: 'lights', guides: 9 });
    for (const kind of Object.keys(planetRoutes)) {
      for (const isolated of [false, true]) {
        curriculum(path, kind, isolated, true, { disaster: 1, visitors: true }).forEach(check);
      }
      campaign(systemAt({ ...world, kind }, 0), mind).forEach(check);
    }
    for (const medium of ['water', 'land', 'ice', 'air']) foundationStory(medium, mind).forEach(check);
    for (const crisis of [0, 1, 2, 3]) socialStory(meet(mind, crisis), mind).forEach(check);
  }
  for (const project of Object.values(projects)) project.stages.forEach(check);
});

test('У каждой сцены есть описание и отдельный вопрос', () => {
  for (const route of [...Object.values(planetRoutes), ...Object.values(biologyRoutes), ...Object.values(evolutionRoutes), novaSteps]) {
    for (const step of route) {
      const { story, question } = splitPrompt(step.text);
      assert.ok(story.trim(), step.title);
      assert.notEqual(question, 'Как поступить?', step.title);
      assert.ok(question.endsWith('?'), step.title);
      for (const choice of step.choices) {
        assert.ok(choice.label.trim() && choice.note.trim(), step.title);
        assert.doesNotMatch(decisionText(choice), /\d|undefined/, step.title);
      }
    }
  }
});

test('Вопросы первых двух эпизодов не повторяются за одно прохождение', () => {
  for (const [kind, steps] of Object.entries(planetRoutes)) {
    const questions = new Set();
    for (const step of [...steps, ...evolutionRoutes[kind].slice(0, cellTurns)]) {
      const { question } = splitPrompt(step.text);
      assert.ok(!questions.has(question), `${kind} — ${question}`);
      questions.add(question);
    }
  }
});

test('После решения видны только последствия, без цитаты и числовых подсказок', () => {
  const ice = planetRoutes.icy[1].choices[0];
  assert.match(decisionText(ice), /Вода.*замёрзла.*трещины/);
  assert.equal(decisionText({ label: 'Действие', note: 'Гости оставили карту. Связь получит +4.' }), 'Гости оставили карту.');
  assert.equal(decisionText({ label: 'Старое сохранение', note: '' }), '');
  for (const route of [...Object.values(planetRoutes), ...Object.values(evolutionRoutes), ...Object.values(biologyRoutes), novaSteps]) {
    for (const step of route) {
      assert.equal(new Set(step.choices.map(decisionText)).size, step.choices.length, step.title);
      for (const c of step.choices) assert.ok(decisionText(c) && !decisionText(c).includes('Твой выбор'), step.title);
    }
  }
});

test('Каждое решение в истории разума и финальных проектах имеет свой исход', () => {
  for (const path of Object.keys(paths)) {
    for (const isolated of [false, true]) {
      for (const events of [undefined, {visitors: true, disaster: 0}, {visitors: false, disaster: 1}]) {
        for (const kind of Object.keys(planetRoutes)) {
          for (const step of curriculum(path, kind, isolated, true, events)) {
            const notes = step.outcomes.map(note => decisionText({ note }));
            assert.ok(notes.every(Boolean), step.title);
            assert.equal(new Set(notes).size, step.options.length, step.title);
          }
        }
      }
    }
  }
  for (const project of Object.values(projects)) {
    for (const step of project.stages) {
      const notes = step.options.map(([, , note]) => decisionText({ note }));
      assert.ok(notes.every(Boolean), step.title);
      assert.equal(new Set(notes).size, step.options.length, step.title);
    }
  }
});

test('При ожидании описано самое заметное изменение открытой шкалы', () => {
  const before = { ecosystem: 40, vitality: 50, intellect: 10 };
  const visible = [{id: 'vitality'}, {id: 'ecosystem'}];
  assert.match(driftText(before, { ecosystem: 35, vitality: 52, intellect: 40 }, visible), /Корма осталось меньше/);
  assert.match(driftText(before, { ...before, ecosystem: 44 }, visible), /восстановиться/);
});

test('Расход пищи при быстром делении понятен до принятия решения', () => {
  for (const route of Object.values(evolutionRoutes)) {
    const step = route.find(s => s.title === 'Соседняя линия');
    assert.match(step.text, /делятся.*пища/);
    const expansion = step.choices.find(c => /Потратить запасы на быстрое деление/.test(c.label));
    assert.ok(expansion.effect.vitality > 0 && expansion.effect.ecosystem < 0);
    assert.match(expansion.note, /больше.*часть запасов/);
  }
});

test('Подсказки и события не называют будущие эпизоды, бонусы и финалы', async () => {
  const { msg } = await import('../src/locales/index.ts');
  for (const section of [msg.rare, msg.mind, msg.communityView, msg.settlementView, msg.spaceView, msg.status]) {
    assert.doesNotMatch(JSON.stringify(section), /в эпизоде «|ход в космосе|в космосе|откроет .*финал|доступен финал|если выбрать «|получит \+\d|поражение/i);
  }
});
