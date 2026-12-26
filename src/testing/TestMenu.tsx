import { createMemo, createSignal, ErrorBoundary, For, Show } from 'solid-js';
import { GameScreen } from '../GameScreen';
import { episodeNumbers, type Difficulty, type EpisodeNumber } from '../game/types';
import { livingPaths, type Preview } from '../game/preview';
import type { Way } from '../game/civilizations';
import { planetNames } from '../game/indicators';
import { worldNames } from '../game/names';
import { missions } from '../ui/EpisodeGoal';
import { msg } from '../locales/index.ts';
import { endings, planetForms, testPlanets } from './routes';
import { catalogue, initialPreview, walk } from './moments';
import { projects, routes, type Horizon } from '../game/horizons';
import './testMenu.css';

const ways: Way[] = ['engineer', ...livingPaths];

export default function TestMenu() {
  const planets = testPlanets();
  const [planet, setPlanet] = createSignal(planets[0]);
  const [episode, setEpisode] = createSignal<EpisodeNumber>(1);
  const [mode, setMode] = createSignal('start');
  const end = () => mode() === 'end';
  const specific = () => mode() === 'event' || mode() === 'mini';
  const [project, setProject] = createSignal<Horizon>('flight');
  const [ambition, setAmbition] = createSignal(0);
  const [selected, setSelected] = createSignal(0);
  const [difficulty, setDifficulty] = createSignal<Difficulty>('normal');
  const [form, setForm] = createSignal('');
  const [way, setWay] = createSignal<Way>('engineer');
  const [ending, setEnding] = createSignal(0);
  const [active, setActive] = createSignal<{ preview: Preview; entry?: ReturnType<typeof catalogue>[number] }>();
  const forms = createMemo(() => planetForms(planet()));
  const route = createMemo(() => forms().find(r => r.form === form()) ?? forms()[0]);
  const stage = () => episode() + Number(end());
  const final = () => stage() === 8;
  const options = createMemo(() => final() && route() ? endings(route(), way()) : []);
  const showWay = () => stage() >= 7 || (episode() === 6 && specific());
  const engineering = () => episode() === 7 && way() === 'engineer';
  const goals = createMemo(() => episode() === 7 && !engineering() && route() ? endings(route(), way()) : []);
  const entries = createMemo(() => {
    if (!specific() || !route()) return [];
    return catalogue({ episode: episode(), route: route(), way: showWay() ? way() : 'engineer',
      project: engineering() ? project() : 'flight', ambition: goals().length ? ambition() : 0 });
  });
  const choices = createMemo(() => entries().filter(item => item.moment.kind === mode()));
  const unavailable = () => !route() || (final() && !options()[ending()]) || (specific() && !choices()[selected()]);
  const back = () => { setActive(undefined); window.scrollTo(0, 0); };

  function launch() {
    if (unavailable()) return;
    if (specific()) {
      const entry = choices()[selected()];
      setActive({ preview: initialPreview(entry.scenario), entry });
      return;
    }
    const chosen = stage() >= 3 ? route() : forms()[0];
    if (!chosen || (final() && !options()[ending()])) return;
    const goal = final() ? options()[ending()].preview : end() ? { result: 'complete' as const } : {};
    const path = way();
    setActive({ preview: { episode: episode(), route: chosen, ...goal,
      way: stage() >= 7 && path !== 'engineer' ? path : undefined } });
  }

  return <Show when={active()} keyed fallback={
    <main class="test-menu">
      <header><span>{msg.brand.title}</span><small>Локальный тест</small></header>
      <h1>Проверка прохождения</h1>
      <p>Игра воспроизведёт решения до выбранного момента. Прогресс и открытия теста не сохраняются.</p>
      <form onSubmit={event => { event.preventDefault(); launch(); }}>
        <label>Планета
          <select onChange={event => {
            setPlanet(planets[event.currentTarget.selectedIndex]);
            setForm(''); setEnding(0); setSelected(0);
          }}>
            <For each={planets}>{(home, index) =>
              <option selected={planet() === home}>{index()+1}. {worldNames(home, []).planet} · {planetNames[home.kind]}</option>
            }</For>
          </select>
        </label>
        <label>Сложность
          <select onChange={event => setDifficulty(event.currentTarget.value === 'hard' ? 'hard' : 'normal')}>
            <option value="normal" selected={difficulty() === 'normal'}>Лёгкая · с подсказками</option>
            <option value="hard" selected={difficulty() === 'hard'}>Сложная</option>
          </select>
        </label>
        <label>Эпизод
          <select onChange={event => { setEpisode(episodeNumbers[event.currentTarget.selectedIndex]); setEnding(0); setSelected(0); }}>
            <For each={episodeNumbers}>{n => <option selected={episode() === n}>{n}. {missions[n].title}</option>}</For>
          </select>
        </label>
        <label>Момент
          <select onChange={event => { setMode(event.currentTarget.value); setSelected(0); }}>
            <option value="start" selected={mode() === 'start'}>Начало эпизода</option>
            <option value="event" selected={mode() === 'event'}>Событие</option>
            <option value="mini" selected={mode() === 'mini'}>Мини-игра</option>
            <option value="end" selected={end()}>{episode() === 7 ? 'Концовка' : 'Итоги эпизода'}</option>
          </select>
        </label>
        <Show when={stage() >= 3}>
          <label>{stage() === 3 ? 'Предок будущей формы' : 'Существо'} · {forms().length}
            <select onChange={event => { setForm(event.currentTarget.value); setEnding(0); setSelected(0); }}>
              <For each={forms()}>{item =>
                <option value={item.form} selected={route() === item}>{msg.forms[item.form]}</option>
              }</For>
            </select>
          </label>
        </Show>
        <Show when={showWay()}>
          <label>Путь цивилизации
            <select onChange={event => { setWay(ways[event.currentTarget.selectedIndex]); setAmbition(0); setEnding(0); setSelected(0); }}>
              <For each={ways}>{id => <option selected={way() === id}>{msg.culture.ways[id].name}</option>}</For>
            </select>
          </label>
        </Show>
        <Show when={specific() && engineering()}>
          <label class="test-wide">Проект
            <select onChange={event => { setProject(routes.flat()[event.currentTarget.selectedIndex]); setSelected(0); }}>
              <For each={routes.flat()}>{id => <option selected={project() === id}>{projects[id].title}</option>}</For>
            </select>
          </label>
        </Show>
        <Show when={specific() && goals().length}>
          <label class="test-wide">Цель цивилизации
            <select onChange={event => { setAmbition(event.currentTarget.selectedIndex); setSelected(0); }}>
              <For each={goals()}>{(goal,i) => <option selected={ambition() === i()}>{goal.label}</option>}</For>
            </select>
          </label>
        </Show>
        <Show when={specific() && choices().length}>
          <label class="test-wide">{mode() === 'mini' ? 'Мини-игра' : 'Событие'} · {choices().length}
            <select onChange={event => setSelected(event.currentTarget.selectedIndex)}>
              <For each={choices()}>{({ moment }, i) =>
                <option selected={selected() === i()}>Ход {moment.turn + 1} · {moment.id.startsWith('rare-') ? 'Встреча · ' : ''}{moment.label}</option>
              }</For>
            </select>
          </label>
        </Show>
        <Show when={final()}>
          <label class="test-wide">Концовка
            <select onChange={event => setEnding(event.currentTarget.selectedIndex)}>
              <For each={options()}>{(item,i) => <option selected={ending() === i()}>{item.label}</option>}</For>
            </select>
          </label>
        </Show>
        <p class="test-wide" role="status">{specific() && !choices().length
          ? 'На этом маршруте нет доступных вариантов. Попробуйте другую форму или планету.'
          : specific() ? 'Показаны события выбранного маршрута. Игра остановится перед вашим решением.'
          : stage() === 3
          ? 'Форма ещё не закреплена. Решения в третьем эпизоде могут изменить её.'
          : final() ? 'Показаны финалы, доступные на этом маршруте без дополнительных редких событий.'
          : 'Вернуться к выбору можно через меню игры → Тестирование.'}</p>
        <button class="primary-action test-wide" disabled={unavailable()}>Запустить сценарий →</button>
      </form>
    </main>
  }>{({ preview, entry }) =>
    <ErrorBoundary fallback={error => <main class="test-menu">
      <h1>Маршрут не пройден</h1>
      <p role="alert">{String(error)}</p>
      <button class="primary-action" onClick={back}>К выбору сценария</button>
    </main>}>
      <GameScreen scenario={preview} prepare={entry ? game => walk(game, entry.scenario, entry.moment) : undefined} difficulty={difficulty()} searching={false} search={back} backToTests={back} />
    </ErrorBoundary>
  }</Show>;
}
