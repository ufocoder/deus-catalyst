import { episodeNumbers, type EpisodeNumber } from '../game/types';
import InstallGame from './InstallGame';
import { itchReturnLabel, returnToItch } from './itch';
import ResultIcon from './ResultIcon';
import { UpdateNotice, UpdateButton } from './GameUpdate';
import { updateReady } from './updateService';
import { futures, type Future } from '../game/heritage';
import { formatText, msg } from '../locales/index.ts';
import type { Game } from '../game/createGame';
import { currentSave, saveProgress } from '../game/progress';
import { alternates, type Alternate } from '../game/alternateEndings';
import { projects, routes } from '../game/horizons';
import { destinies, livingPaths, type Preview, type PreviewResult } from '../game/preview';
import Journal from './Journal';
import WorldNames from './WorldNames';
import { AudioMood } from './audioMood';
import { musicProfile } from '../musicProfile';
import CollectionIcon from './CollectionIcon';
import DiscoveryToasts from './DiscoveryToasts';
import { createAudioControls } from '../Music';
import DataSettings from './DataSettings';
import { missions } from './EpisodeGoal';
import { type DiscoveryNotice, newDiscoveries, groups, markDiscovery, previewCollection, readCollection, recordCollection, unreadDiscovery, visibleCatalogue } from '../game/collection';
import { createEffect, createMemo, createSignal, For, lazy, Show, untrack, useContext } from 'solid-js';

const Collection = lazy(() => import('./Collection'));
const previewGroups = [msg.topBar.start, msg.topBar.completion, msg.topBar.victories] as const;
const bugReport = msg.topBar.bugReport;

export default function TopBar(props: { game: Game; debug: boolean; previewEpisode?: EpisodeNumber }) {
  const { previewEpisode } = props;
  const testing = previewEpisode !== undefined;
  const itchLabel = itchReturnLabel(location.ancestorOrigins, document.documentElement.lang);
  const { panel, setPanel } = props.game;
  const sound = useContext(AudioMood)!;
  const musicTheme = createMemo(() => musicProfile(props.game, sound.mood()));
  const { QuickSound, Settings: AudioSettings } = createAudioControls(musicTheme);
  const [revealPreviews, setRevealPreviews] = createSignal(false);
  const [languageError, setLanguageError] = createSignal(false);
  function switchLanguage(select: HTMLSelectElement) {
    const language = select.value;
    select.value = document.documentElement.lang;
    if (language === select.value) return;
    const url = new URL('../' + language + '/', location.href);
    url.search = location.search;
    url.hash = location.hash;
    if (!testing && !props.game.selecting() && props.game.screen() !== 'flight') {
      if (props.game.saveError() || !currentSave()) {
        setLanguageError(true);
        return;
      }
      url.searchParams.set('resume', '1');
    }
    location.replace(url);
  }
  const [resetFailed, setResetFailed] = createSignal(false);
  let dialog!: HTMLDialogElement;
  let title!: HTMLHeadingElement;
  const [collection, setCollection] = createSignal(testing ? previewCollection(props.game, previewEpisode) : readCollection());
  const [glow, setGlow] = createSignal<'first' | 'new'>();
  const [unread, setUnread] = createSignal(testing ? [...collection()].at(-1) : unreadDiscovery(collection()));
  const available = createMemo(() => visibleCatalogue(collection()));
  const hasDiscoveries = createMemo(() => groups.some(group => available()[group].length));
  let introduceCollection = !testing && !hasDiscoveries();
  const intro = msg.collection.intro;
  const discoveryName = () => {
    const group = groups.find(key => unread()?.startsWith(key + '.'));
    return group && available()[group].find(([id]) => group + '.' + id === unread())?.[1];
  };
  const [failed, setFailed] = createSignal(false);
  const [notices, setNotices] = createSignal<DiscoveryNotice[]>([]);
  let target: string | undefined;
  let initial = true;
  createEffect(() => {
    const previous = untrack(collection);
    const found = newDiscoveries(props.game, previous);
    // Hydrating a saved game or preview can reveal a whole history at once.
    if (!initial && found.length) setNotices(queue => [...queue, ...found]);
    initial = false;
    const latest = found.at(-1)?.key;
    if (!latest) return;
    const updated = new Set([...previous, ...found.map(item => item.key)]);
    setGlow(previous.size ? 'new' : 'first');
    setCollection(updated);
    setUnread(latest);
    if (!testing) {
      setFailed(!recordCollection(updated));
      markDiscovery(latest);
    }
  });
  function acknowledgeDiscovery() {
    const id = unread();
    const seen = target ?? id;
    setNotices(queue => queue.filter(item => item.key !== seen));
    if (seen !== id) return;
    if (id && !testing) markDiscovery(id, true);
    setGlow(undefined);
    setUnread(undefined);
  }
  const titles = {
    names: msg.naming.title, privacy: msg.prologue.storage.title,
    collection: msg.collection.title, collectionIntro: intro.title, settings: msg.topBar.menu,
    restart: msg.topBar.restart, bugReport: bugReport.title, about: msg.topBar.about, testing: msg.topBar.testing,
  };
  const [group, setGroup] = createSignal<typeof previewGroups[number]>(msg.topBar.start);
  function navigate(episode?: EpisodeNumber, result?: PreviewResult | Future | Alternate | `nature-${typeof destinies[number]}`, way?: Preview['way']) {
    const url = new URL(location.href);
    if (way) url.searchParams.set('way', way);
    else url.searchParams.delete('way');
    if (episode) url.searchParams.set('episode', String(episode));
    else url.searchParams.delete('episode');
    if (result) url.searchParams.set('result', result);
    else url.searchParams.delete('result');
    if (itchLabel) location.replace(url.href);
    else location.assign(url.href);
  }
  function show(page: keyof typeof titles, entry?: string) {
    target = entry;
    setResetFailed(false);
    if (page === 'testing') setRevealPreviews(testing);
    setPanel(page);
    dialog.scrollTop = 0;
    if (!dialog.open) dialog.showModal();
    title.focus({ preventScroll: true });
  }
  createEffect(() => {
    if (!introduceCollection || !hasDiscoveries() || props.game.scene() || props.game.motion.pending() || panel()) return;
    introduceCollection = false;
    show('collectionIntro');
  });
  function restart() {
    if (testing) return navigate();
    if (!saveProgress()) {
      setResetFailed(true);
      return;
    }
    location.reload();
  }
  return (
    <header class="topbar">
      <div class="wordmark">{msg.brand.title}</div>
      <div class="topbar-actions">
        <Show when={hasDiscoveries()}>
          <button class="collection-trigger" aria-haspopup="dialog" aria-expanded={panel() === 'collection'}
            aria-label={msg.collection.title} aria-description={unread() ? msg.collection.unread : undefined}
            classList={{ 'has-unread': !!unread(), 'first-find': glow() === 'first', 'new-find': glow() === 'new' }}
            onAnimationEnd={() => setGlow(undefined)}
            onClick={() => show('collection')}>
            <CollectionIcon />
            <span>{msg.collection.title}</span>
          </button>
        </Show>
        <QuickSound />
        <button class="tool" classList={{ 'has-update': !!updateReady() }} aria-label={msg.topBar.menu} aria-haspopup="dialog"
          aria-expanded={!!panel() && panel() !== 'collection' && panel() !== 'collectionIntro'}
          onClick={() => show('settings')}>
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M1 4h18M1 10h18M1 16h18" stroke="currentColor" stroke-width="2" />
          </svg>
        </button>
      </div>
      <Show when={notices().length > 0}>
        <DiscoveryToasts game={props.game} item={notices()[0]} open={key => show('collection', key)}
          next={() => setNotices(queue => queue.slice(1))} />
      </Show>
      <UpdateNotice text={msg.prologue.update} menu={() => show('settings')}
        paused={!!panel() || !!props.game.scene() || !!props.game.motion.pending()} />
      <dialog ref={dialog} class="game-menu" data-panel={panel()} aria-labelledby="menu-title"
        aria-describedby={panel() === 'collectionIntro' ? 'collection-intro' : undefined}
        onClose={() => setPanel(undefined)}
        onClick={e => { if (e.target === dialog) dialog.close(); }}>
        <div>
          <header>
            <h2 ref={title} id="menu-title" tabIndex={-1} autofocus>{titles[panel() ?? 'settings']}</h2>
            <button aria-label={msg.actions.close} onClick={() => dialog.close()}>×</button>
          </header>
          <div hidden={panel() !== 'settings'}>
            <Show when={panel() === 'settings'}>
              <UpdateButton text={msg.prologue.update} blocked={props.game.saveError()} preview={testing}
                resume={!testing && !props.game.selecting() && props.game.screen() !== 'flight'} />
            </Show>
            <div class="menu-group">
              <button onClick={() => show('restart')}>{msg.actions.restart}</button>
              <Show when={props.game.history().length}><Journal game={props.game} menu /></Show>
              <Show when={!props.game.selecting()}>
                <button onClick={() => show('names')}>{msg.naming.title}</button>
              </Show>
            </div>
            <div class="menu-group">
              <AudioSettings />
              <label class="language-choice">
                {msg.topBar.language}
                <select value={document.documentElement.lang} onChange={event => switchLanguage(event.currentTarget)}>
                  <option lang="ru" value="ru">🇷🇺  Русский</option>
                  <option lang="en" value="en">🇺🇸  English</option>
                  <option lang="zh" value="zh">🇨🇳  简体中文</option>
                </select>
              </label>
              <Show when={languageError()}><p role="alert">{msg.prologue.storage.error}</p></Show>
            </div>
            <div class="menu-group">
              <InstallGame text={msg.install} />
              <button onClick={() => show('privacy')}>{msg.prologue.storage.details}</button>
              <button onClick={() => show('bugReport')}>{bugReport.title}</button>
              <button onClick={() => show('about')}>{msg.topBar.about}</button>
            </div>
            <Show when={props.debug}>
              <div class="menu-group">
                <button onClick={() => show('testing')}>{msg.topBar.testing}</button>
                <Show when={testing}>
                  <button onClick={() => navigate()}>{msg.topBar.exit}</button>
                </Show>
              </div>
            </Show>
            <Show when={itchLabel}>
              <button type="button" class="itch-return" onClick={() => {
                dialog.close();
                returnToItch();
              }}>
                <ResultIcon name="back" />{itchLabel}
              </button>
            </Show>
          </div>
          <Show when={panel() === 'collectionIntro'}>
            <div class="collection-intro">
              <p id="collection-intro">
                <strong><CollectionIcon />{discoveryName()}</strong>
                {failed() ? msg.collection.error : intro.description}
                <span>{intro.hint}</span>
              </p>
              <button onClick={() => show('collection')}>{intro.open}</button>
              <button onClick={() => dialog.close()}>{intro.resume}</button>
            </div>
          </Show>
          <Show when={panel() === 'collection'}>
            <Collection catalogue={available()} items={collection()} testing={testing} failed={failed()}
              unread={unread()} target={target} onViewed={acknowledgeDiscovery} />
          </Show>
          <Show when={props.debug && panel() === 'testing'}>
            <p>{msg.topBar.notice}</p>
            <Show when={revealPreviews()} fallback={
              <button onClick={() => setRevealPreviews(true)}>{msg.topBar.reveal}</button>
            }>
              <div class="preview-groups" role="group" aria-label={msg.topBar.screens}>
                <For each={previewGroups}>{name =>
                  <button aria-pressed={group() === name} onClick={() => setGroup(name)}>{name}</button>
                }</For>
              </div>
              <Show when={group() !== msg.topBar.victories} fallback={
                <>
                  <For each={routes.flat()}>{route =>
                    <button onClick={() => navigate(7, route)}>{projects[route].title}</button>
                  }</For>
                  <For each={alternates}>{id =>
                    <button onClick={() => navigate(7, id)}>{msg.alternate[id].title}</button>
                  }</For>
                  <For each={futures}>{id =>
                    <button onClick={() => navigate(7, id)}>{msg.futures[id].title}</button>
                  }</For>
                  <For each={destinies}>{id =>
                    <button onClick={() => navigate(7, `nature-${id}`)}>{msg.culture.destinies[id].title} · {msg.tabs.settlements}</button>
                  }</For>
                </>
              }>
                <Show when={group() === msg.topBar.start}>
                  <For each={livingPaths}>{id =>
                    <button onClick={() => navigate(7, undefined, id)}>7. {msg.culture.ways[id].name}</button>
                  }</For>
                </Show>
                <For each={episodeNumbers}>{n =>
                  <Show when={n !== 7 || group() === msg.topBar.start} fallback={
                    <button onClick={() => setGroup(msg.topBar.victories)}>{msg.topBar.chooseVictory}</button>
                  }>
                    <button onClick={() => navigate(n, group() === msg.topBar.start ? undefined : 'complete')}>
                      {n}. {missions[n].title}
                    </button>
                  </Show>
                }</For>
              </Show>
            </Show>
            <button onClick={() => show('settings')}>{msg.topBar.back}</button>
          </Show>
          <Show when={panel() === 'names'}>
            <WorldNames game={props.game} back={() => show('settings')} />
          </Show>
          <Show when={panel() === 'privacy'}>
            <DataSettings text={msg.prologue.storage} back={() => show('settings')} />
          </Show>
          <Show when={panel() === 'bugReport'}>
            <p>{formatText(bugReport.message, { subject: bugReport.subject })}</p>
            <p>{bugReport.privacy}</p>
            <a href={`../privacy/${msg.prologue.storage.language}.html`} target="_blank" rel="noopener noreferrer">{msg.prologue.storage.policy} ↗</a>
            <a href={`mailto:${bugReport.email}?subject=${encodeURIComponent(bugReport.subject)}`}>{bugReport.email}</a>
            <button onClick={() => show('settings')}>{msg.topBar.back}</button>
          </Show>
          <Show when={panel() === 'about'}>
            <p>{msg.topBar.description}</p>
            <a href="https://github.com/ufocoder/deus-catalyst" target="_blank" rel="noopener noreferrer">{msg.topBar.source}</a>
            <a href="../LICENSE.txt" target="_blank" rel="noopener noreferrer">{msg.topBar.license}</a>
            <button onClick={() => show('settings')}>{msg.topBar.back}</button>
          </Show>
          <Show when={panel() === 'restart'}>
            <p>{testing
              ? msg.topBar.leaveTest
              : msg.topBar.confirm}</p>
            <Show when={resetFailed()}><p role="alert">{msg.topBar.failed}</p></Show>
            <button onClick={() => dialog.close()}>{msg.topBar.cancel}</button>
            <button class="restart-game" onClick={restart}>{msg.actions.restart}</button>
          </Show>
        </div>
      </dialog>
    </header>
  );
}
