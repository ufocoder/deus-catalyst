import { For, Match, Show, Switch, createMemo, createSignal, onMount } from 'solid-js';
import { formatText, msg } from '../locales/index.ts';
import { signalOf } from '../game/culture';
import type { Game } from '../game/createGame';
import { distributeReserve, familyMemory, reserveIndices, rhythmText, traditionEffect, type Tradition } from '../game/tradition';
import { noise } from '../render/noise';
import { playEffect } from '../soundEffects';
import Community from './Community';
import ResultIcon from './ResultIcon';
import Settlement from './Settlement';
import StableText from './StableText';
import './tradition.css';

const t = msg.tradition;
const reserveSize = 3;
const sites = [[25, 55], [51, 30], [73, 62]];
const siteTitles = t.sites.map((place, i) => `${i + 1} · ${place.name}`);
const siteNotes = t.sites.map(place => place.note);
const siteBonuses = t.sites.map(place => `${t.next} · ${place.bonus} +4`);
function MeetingMap(props: { game: Game; site: number; select: (i: number) => void }) {
  let canvas!: HTMLCanvasElement;
  onMount(() => {
    const ctx = canvas.getContext('2d')!;
    const seed = props.game.origin().terrainSeed % 491;
    const hue = { water: 192, air: 260, land: 153 }[props.game.heritage()!.habitat ?? 'land'];
    for (let y = 0; y < 130; y++) for (let x = 0; x < 240; x++) {
      const height = noise(x/43 + seed, y/32) + .27*noise(x/17, y/13 + seed) + .08*noise(x/6, y/6);
      const ridge = height * 8 % 1 < .12 ? 7 : 0;
      ctx.fillStyle = 'hsl(' + (hue + 29 - 30*height) + ' 44% ' + (5 + 18*height + ridge) + '%)';
      ctx.fillRect(x, y, 1, 1);
    }
    ctx.lineWidth = 1.4;
    ctx.setLineDash([2, 3]);
    ctx.strokeStyle = '#bce9dfb0';
    ctx.beginPath();
    ctx.moveTo(20, 42);
    ctx.bezierCurveTo(54, 53, 38, 84, 60, 72);
    ctx.bezierCurveTo(87, 67, 87, 23, 122, 39);
    ctx.bezierCurveTo(163, 62, 142, 91, 175, 81);
    ctx.quadraticCurveTo(198, 76, 222, 41);
    ctx.moveTo(77, 117);
    ctx.bezierCurveTo(144, 90, 92, 40, 154, 12);
    ctx.stroke();
  });
  return <div class="meeting-map">
    <canvas ref={canvas} width="240" height="130" aria-hidden="true" />
    <For each={sites}>{([x,y], i) =>
      <button style={{left:x+'%',top:y+'%'}} aria-label={t.sites[i()].name}
        aria-pressed={props.site === i()} onClick={() => props.select(i())}>{i()+1}</button>
    }</For>
  </div>;
}

export default function TraditionScene({ game: g, kind }: { game: Game; kind: Tradition['kind'] }) {
  const memory = familyMemory(g.history());
  const mind = (g.mind() ?? g.heritage())!;
  const channel = signalOf(mind);
  const [rhythm, setRhythm] = createSignal(kind === 'answer' && memory.rhythm === '010' ? '101' : '010');
  const [hint, setHint] = createSignal(false);
  const [missed, setMissed] = createSignal(false);
  const [reply, setReply] = createSignal('');
  const [site, setSite] = createSignal(1);
  const [shares, setShares] = createSignal([0, 0, 0]);
  const remaining = () => reserveSize - shares().reduce((n, k) => n + k, 0);
  const instructions = { meeting: t.map, call: t.meaning, answer: t.lost, reserve: t.allocate };
  const submit = { meeting: t.meet, call: t.send, answer: t.listen, reserve: t.assign };
  const living = !!g.fate();
  const areas = living ? t.living : t.cities;
  const indices = reserveIndices(living);
  const scores = g.fate()?.scores ?? g.city()?.society.levels;
  const preview = createMemo(() => scores && distributeReserve(scores, shares(), living));
  const risk = createMemo(() => kind === 'reserve' && remaining() === 0 && g.reserveAtRisk(shares()));
  const skipRisk = kind === 'reserve' && g.reserveAtRisk([0,0,0]);
  function adjust(area: number, delta: 1 | -1) {
    if (delta > 0 ? !remaining() : !shares()[area]) return;
    setShares(current => current.map((count, i) => i === area ? count + delta : count));
    playEffect('tap');
  }
  function finish() {
    if (kind === 'answer' && rhythm() !== memory.rhythm) {
      setMissed(true);
      return;
    }
    if ((kind === 'call' || kind === 'answer') && !reply()) {
      playEffect('contact');
      setReply(traditionEffect({ kind, rhythm: rhythm() }, g.history(), false)!.text);
      return;
    }
    playEffect('choice');
    g.finishTradition(kind === 'reserve' ? { kind, shares: shares() } :
      kind === 'meeting' ? { kind, site: site() } : { kind, rhythm: rhythm() });
  }
  onMount(() => window.scrollTo(0, 0));
  return <section class="legacy-screen first-cell discovery tradition">
    <header class="cell-intro">
      <div class="eyebrow">{g.names().species} · {channel ? msg.culture.signals[channel].name : g.names().planet}</div>
      <h1>{t[kind]}</h1>
      <p>{instructions[kind]}</p>
    </header>
    <figure class="cell-portrait">
      <Switch fallback={<Community game={g} mind={mind} social={g.community()?.choices}
        development={g.fate()?.choices.length} path={g.fate()?.path} final />}>
        <Match when={kind === 'meeting'}>
          <MeetingMap game={g} site={site()} select={i => { setSite(i); playEffect('tap'); }} />
        </Match>
        <Match when={kind === 'call' || kind === 'answer'}>
          <Community game={g} mind={mind} call={{ rhythm: rhythm(), answered: !!reply(), family: kind === 'call' }} />
        </Match>
        <Match when={!g.fate()}><Settlement game={g} turns={g.civilTurns()} /></Match>
      </Switch>
    </figure>
    <div class="cell-summary episode-actions">
      <Show when={reply()} fallback={<>
      <Switch>
        <Match when={kind === 'meeting'}>
          <div aria-live="polite">
            <h2><StableText variants={siteTitles}>{siteTitles[site()]}</StableText></h2>
            <p><StableText variants={siteNotes}>{siteNotes[site()]}</StableText></p>
            <small><StableText variants={siteBonuses}>{siteBonuses[site()]}</StableText></small>
          </div>
        </Match>
        <Match when={kind === 'call' || kind === 'answer'}>
          <div class="signal-parts">
            <For each={[0,1,2]}>{i =>
              <button aria-pressed={rhythm()[i] === '1'} onClick={() => {
                setRhythm(s => s.slice(0,i) + (s[i] === '1' ? '0' : '1') + s.slice(i+1));
                setMissed(false);
                playEffect(rhythm()[i] === '1' ? 'choice' : 'tap');
              }}>
                <span aria-hidden="true" style={{'animation-delay':i*.5+'s'}} />
                {rhythm()[i] === '1' ? t.long : t.short}
              </button>
            }</For>
          </div>
          <Show when={kind === 'answer'}>
            <button class="recall" aria-expanded={hint()} onClick={() => setHint(!hint())}>{t.hint}</button>
            <p aria-live="polite">{hint() && rhythmText(memory.rhythm!)}</p>
            <Show when={missed()}><p role="status">{t.again}</p></Show>
          </Show>
        </Match>
        <Match when={kind === 'reserve'}>
          <div class="dispatch">
            <div class="dispatch-header">
              <span aria-live="polite" aria-atomic="true">{t.available} <strong>{remaining()} / {reserveSize}</strong></span>
              <button type="button" class="dispatch-reset" disabled={remaining() === reserveSize} onClick={() => {
                setShares([0, 0, 0]);
                playEffect('tap');
              }}><ResultIcon name="replay" />{t.reset}</button>
            </div>
            <For each={areas}>{(label, i) => {
              const index = indices[i()];
              const score = scores![index];
              const count = () => shares()[i()];
              return (
                <div class="dispatch-row" role="group" aria-label={label}>
                  <div class="dispatch-area">
                    {label}
                    <span class="dispatch-score">{score} <strong>+{preview()![index] - score}</strong></span>
                  </div>
                  <button type="button" aria-label={formatText(t.removeGroup, { area: label })}
                    disabled={count() === 0} onClick={() => adjust(i(), -1)}>−</button>
                  <strong class="dispatch-count">{count()}</strong>
                  <button type="button" aria-label={formatText(t.addGroup, { area: label })}
                    disabled={remaining() === 0} onClick={() => adjust(i(), 1)}>+</button>
                </div>
              );
            }}</For>
          </div>
          <Show when={risk()}><p role="status">{t.redistribute}</p></Show>
        </Match>
      </Switch>
      <button class="primary-action" disabled={kind === 'reserve' && (remaining() > 0 || risk())} onClick={finish}>{submit[kind]}<span>→</span></button>
      <Show when={!skipRisk} fallback={<small>{t.needed}</small>}>
        <button class="recall" onClick={() => g.finishTradition()}>{t.skip}</button>
      </Show>
      </>}>
        <p role="status">{reply()}</p>
        <button class="primary-action" onClick={finish}>{msg.rare.continue}<span>→</span></button>
      </Show>
    </div>
  </section>;
}
