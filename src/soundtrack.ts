import { synthesize, type SoundEffect } from './soundEffects.ts';
import type { MusicProfile } from './musicProfile.ts';
import { msg } from './locales/index.ts';
export const themes = {
  void: {
    title: msg.soundtrack.planet,
    bpm: 42,
    chords: [
      [33, 45, 52, 59],
      [33, 48, 55, 62],
      [29, 48, 52, 60],
      [28, 47, 54, 59],
      [33, 52, 57, 64],
      [36, 48, 55, 62],
      [31, 50, 57, 62],
      [28, 47, 52, 59],
    ],
  },
  stars: {
    title: msg.soundtrack.stars,
    bpm: 54,
    chords: [
      [36, 52, 55, 62],
      [31, 50, 57, 59],
      [33, 48, 55, 64],
      [29, 48, 57, 64],
      [36, 52, 59, 67],
      [38, 53, 57, 64],
      [29, 48, 55, 60],
      [31, 50, 57, 62],
    ],
  },
  cell: {
    title: msg.soundtrack.life,
    bpm: 60,
    chords: [
      [38, 50, 57, 64],
      [31, 50, 59, 64],
      [36, 52, 55, 62],
      [33, 52, 55, 60],
      [38, 53, 60, 65],
      [40, 55, 59, 62],
      [36, 52, 59, 64],
      [31, 50, 57, 62],
    ],
  },
  mind: {
    title: msg.soundtrack.mind,
    bpm: 49,
    chords: [
      [38, 53, 57, 60],
      [34, 50, 57, 65],
      [36, 52, 55, 62],
      [33, 52, 57, 60],
      [31, 50, 58, 65],
      [34, 53, 57, 62],
      [36, 52, 55, 64],
      [38, 50, 57, 64],
    ],
  },
  society: {
    title: msg.soundtrack.society,
    bpm: 58,
    chords: [[36, 52, 55, 62], [33, 48, 55, 64], [29, 48, 57, 60], [31, 50, 59, 62]],
  },
  cities: {
    title: msg.soundtrack.cities,
    bpm: 68,
    chords: [[38, 50, 57, 64], [34, 50, 57, 65], [36, 52, 55, 62], [41, 53, 60, 67]],
  },
  depths: {
    title: msg.soundtrack.depths, bpm: 44,
    chords: [[26,45,52,53], [29,48,55,57], [24,43,50,52], [31,46,53,57], [26,45,48,52], [34,48,53,57]],
  },
  clouds: {
    title: msg.soundtrack.clouds, bpm: 48,
    chords: [[33,52,59,64], [31,50,57,62], [29,52,57,60], [36,55,62,64], [38,53,60,65], [31,50,59,64]],
  },
  shore: {
    title: msg.soundtrack.shore, bpm: 72,
    chords: [[36,48,55,64], [31,50,55,59], [33,52,57,60], [29,48,55,57], [38,50,57,65], [31,50,57,62]],
  },
  swarm: {
    title: msg.soundtrack.swarm, bpm: 76,
    chords: [[33,48,52,59], [36,48,55,62], [38,53,57,64], [28,47,55,62], [29,48,52,57], [31,50,59,62]],
  },
  living: {
    title: msg.soundtrack.living, bpm: 52,
    chords: [[29,48,57,64], [36,52,55,62], [38,53,57,60], [34,50,53,60], [29,48,55,57], [36,52,55,60]],
  },
  machines: {
    title: msg.soundtrack.machines, bpm: 80,
    chords: [[28,47,54,59], [36,48,55,59], [31,50,55,62], [26,45,52,57]],
  },
  contact: {
    title: msg.soundtrack.contact, bpm: 50,
    chords: [[33,52,59,64], [28,47,54,62], [31,50,57,64], [26,45,52,60], [29,48,55,64], [28,47,55,59]],
  },
  legacy: {
    title: msg.soundtrack.legacy, bpm: 56,
    chords: [[36,52,55,60], [31,50,59,62], [33,52,57,64], [29,48,57,60],
      [38,53,57,64], [33,48,55,60], [29,48,55,64], [31,50,57,59]],
  },
  loss: {
    title: msg.soundtrack.space,
    bpm: 46,
    chords: [
      [33, 48, 52, 59],
      [29, 48, 57, 64],
      [36, 52, 55, 60],
      [28, 47, 55, 62],
      [38, 53, 57, 64],
      [33, 52, 55, 60],
      [29, 48, 55, 64],
      [28, 47, 52, 59],
    ],
  },
};
export type Theme = keyof typeof themes;

// Each cue owns its voices. Echoes continue across the handover.
function cue(ctx: AudioContext, master: GainNode, echo: DelayNode, theme: Theme) {
  const { bpm, chords } = themes[theme];
  const beat = 60 / bpm;
  const bus = ctx.createGain();
  bus.gain.value = 0;
  bus.connect(master);
  const wet = ctx.createGain();
  wet.gain.value = theme === 'loss' ? 0.48 : theme === 'cell' ? 0.32 : 0.18;
  bus.connect(wet).connect(echo);
  const melody = ctx.createGain(), bass = ctx.createGain();
  melody.connect(bus);
  bass.connect(bus);
  const voices = new Set<OscillatorNode>();

  function voice(
    note: number,
    start: number,
    duration: number,
    attack: number,
    volume: number,
    pan = 0,
    cents = 0,
    sustain = false,
    type: OscillatorType = 'sine',
    layer = melody,
  ) {
    const source = ctx.createOscillator();
    source.type = type;
    source.frequency.value = 440 * 2 ** ((note - 69) / 12);
    source.detune.value = cents;
    const gain = ctx.createGain();
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = pan;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + attack);
    if (sustain) gain.gain.linearRampToValueAtTime(volume * 0.76, start + duration * 0.61);
    gain.gain.exponentialRampToValueAtTime(0.00001, start + duration);
    source.connect(gain).connect(stereo).connect(layer);
    voices.add(source);
    source.onended = () => voices.delete(source);
    source.start(start);
    source.stop(start + duration + 0.01);
  }

  function piano(note: number, at: number, volume: number, pan: number) {
    voice(note, at, 7, 0.032, volume, pan);
    voice(note + 12, at, 3.2, 0.02, volume * 0.28, pan, 3);
    voice(note + 19, at, 1.6, 0.015, volume * 0.1, pan, 6);
  }

  // Short, quiet notes between sustained chords. Leave space for the main melody.
  function pluck(note: number, at: number, level: number, pan: number) {
    voice(note, at, beat * 1.45, 0.035, level, pan);
    voice(note + 12, at, beat * 0.6, 0.018, level * 0.22, pan, 3);
  }

  // One four-note call per body plan. Later stages add an answer, then a harmony.
  function call(profile: MusicProfile, chord: number[], i: number, at: number) {
    const { timbre, motif, stage } = profile;
    if (!timbre || theme === 'loss') return;
    const slot = [0, 1, 3, 5].indexOf(i);
    if (slot < 0 || slot > stage + 2) return;
    const degree = [1, 2 + motif % 2, 1 + Math.floor(motif / 2) % 3, 1 + Math.floor(motif / 6) % 2][slot];
    const note = chord[degree] + 12;
    const pan = slot % 2 ? .26 : -.26;
    const level = stage === 3 ? .073 : .049;
    switch (timbre) {
      case 'water':
        voice(note - 12, at, 2.4, .14, level * 1.2, pan);
        voice(note, at + .07, 1.6, .18, level * .55, -pan, -6);
        break;
      case 'click':
        voice(note, at, .23, .008, level, pan, 0, false, 'triangle');
        voice(note + 19, at + .09, .12, .005, level * .55, -pan);
        break;
      case 'flute':
        voice(note + 12, at, 1.9, .18, level * .78, pan);
        voice(note + 24, at, 1.1, .2, level * .12, pan, 5);
        break;
      case 'piano':
        piano(note, at, level, pan);
        break;
      case 'choir':
        voice(note, at, 3, .32, level * .76, pan, 4, true);
        voice(note, at, 3.2, .4, level * .61, -pan, -4, true);
        voice(note - 12, at + .24, 2.8, .45, level * .6, 0);
        break;
      case 'wood':
        voice(note, at, .73, .014, level, pan, 0, false, 'triangle');
        voice(note + 19, at, .19, .01, level * .22, pan);
    }
    if (stage >= 2) pluck(note - 12, at + beat * .5, .026, -pan);
    if (stage === 3) voice(chord[1 + (degree + profile.ending) % 3], at, 3, .25, .048, -pan, 3, true);
  }

  let step = 0;
  let next = ctx.currentTime;
  bus.gain.setTargetAtTime(1, next, 0.58);
  let mood: MusicProfile['mood'] | undefined;
  function schedule(profile: MusicProfile) {
    if (mood !== profile.mood) {
      mood = profile.mood;
      const tense = mood === 'critical' || mood === 'danger';
      melody.gain.setTargetAtTime(tense ? .48 : 1, ctx.currentTime, tense ? .28 : .95);
      bass.gain.setTargetAtTime(tense ? 1.52 : 1, ctx.currentTime, .55);
    }
    next = Math.max(next, ctx.currentTime);
    while (next < ctx.currentTime + 0.2) {
      const bar = Math.floor(step / 8);
      const phrase = bar % chords.length;
      const harmony = chords[phrase];
      // Vary the melody on each return to the progression without changing the bass or voicing.
      const variant = (profile.seed + Math.floor(bar / chords.length) + profile.ending) % 3;
      const chord = variant === 0 ? harmony : variant === 1 ?
        [harmony[0], harmony[2], harmony[3], harmony[1]] : [harmony[0], harmony[3], harmony[1], harmony[2]];
      const i = step % 8;
      if (i === 0) {
        const length = beat * 12;
        voice(harmony[0], next, length, 1.6, theme === 'void' ? 0.14 : 0.095, 0, 0, true, 'sine', bass);
        harmony.slice(1).forEach((note, n) => {
          const at = next + 0.24 * n;
          const level = theme === 'loss' ? 0.018 : 0.032;
          voice(note, at, length, 2.4, level, -0.42, -4, true);
          voice(
            note,
            at,
            length,
            2.7,
            level,
            0.42,
            4,
            true,
            theme === 'stars' || theme === 'loss' ? 'triangle' : 'sine',
          );
          if (theme === 'mind') {
            // Detuned vowel-like harmonics over sustained organ stops.
            voice(note + 12, at, length, 3.4, 0.024, 0.28, -6, true);
            voice(note + 19, at, length, 3.7, 0.012, -0.28, 5, true);
          }
        });
      }
      if (bar % 2 === 0 || theme === 'legacy') call(profile, harmony, i, next);
      if (mood === 'thriving' && (i === 2 || i === 6))
        voice(chord[i === 2 ? 3 : 2] + 12, next + beat / 2, 3.5, .35, .033, i === 2 ? .45 : -.45);
      switch (theme) {
        case 'depths':
          if (i === 0 || i === 5) voice(chord[i === 0 ? 1 : 2], next, 6, 1.1, .079, -.35, -7, true);
          if (i === 3) pluck(chord[3] + 12, next, .038, .45);
          break;
        case 'clouds':
          if (i % 3 === 0) {
            const n = chord[i / 3 + 1] + 12;
            voice(n, next, 6, 1.8, .046, -.58, 5, true);
            voice(n, next + .4, 6, 2.3, .039, .58, -5, true);
          }
          break;
        case 'shore':
          if ([0, 3, 5].includes(i)) {
            voice(chord[0] + 12, next, .39, .012, .073, 0, 0, false, 'triangle');
            voice(chord[2] + 12, next + .05, .2, .008, .029, .21);
          }
          if (i === 2 || i === 6) pluck(chord[i === 2 ? 1 : 3] + 12, next, .054, -.24);
          break;
        case 'swarm':
          if (i % 2 === 0) pluck(chord[1 + i / 2 % 3], next, .052, -.42);
          if (i % 3 === 1) pluck(chord[3 - Math.floor(i / 3)] + 12, next + beat * .5, .046, .42);
          break;
        case 'living':
          if (i === 0 || i === 4) voice(chord[i === 0 ? 1 : 3], next, 6, .84, .067, .28, 4, true, 'triangle');
          if (i === 2 || i === 5) piano(chord[2] + 12, next, .04, -.32);
          break;
        case 'machines':
          pluck(chord[0] + (i % 2 ? 24 : 12), next, i % 2 ? .023 : .058, 0);
          if (i % 4 !== 3) voice(chord[i % 4 + 1] + 12, next + beat / 2, .48, .017, .045,
            i % 2 ? -.33 : .33, 0, false, 'triangle');
          break;
        case 'contact':
          if (i % 4 < 3) {
            const n = chord[1 + i % 4];
            voice(n + (i < 4 ? 12 : 0), next, 2.1, .13, .066, i < 4 ? -.52 : .52, i < 4 ? 0 : -6,
              false, i < 4 ? 'sine' : 'triangle');
          }
          break;
        case 'legacy':
          if (i === 0 || i === 4) piano(chord[0] + 12, next, .093, -.18);
          if (i === 2 || i === 6 || (i === 7 && profile.ending % 2))
            piano(chord[1 + (i + profile.ending) % 3] + 12, next, .059, .24);
          break;
        case 'void':
          if (i === 1 || i === 4 || i === 6)
            pluck(chord[i === 1 ? 1 : i === 4 ? 2 : 3], next, 0.036, i === 4 ? 0.25 : -0.25);
          if (i === 0) voice(chord[0] + 12, next, beat * 12, 2.2, 0.052, -0.2, 2, true);
          if (i === 3 || i === 7) voice(chord[i === 3 ? 3 : 2] + 12, next, 8, 2, 0.032, i === 3 ? -0.6 : 0.6);
          break;
        case 'stars':
          if (i === 1 || i === 4 || (i === 6 && phrase % 2 === 0))
            pluck(chord[i === 4 ? 1 : 2], next + beat / 2, 0.034, i === 4 ? -0.2 : 0.2);
          if (i === 0 || i === 3 || i === 5)
            piano(
              chord[i === 0 ? 2 : i === 3 ? 3 : 1] + 12,
              next,
              i === 0 ? 0.086 : 0.061,
              i === 3 ? 0.35 : -0.26,
            );
          break;
        case 'cell': {
          if (i === 0 || i === 4) pluck(chord[0] + 12, next, 0.044, 0);
          if (i === 5 && phrase % 2 === 0) pluck(chord[1] + 12, next + beat / 2, 0.028, 0.24);
          const pattern = phrase % 2 ? [3, 2, 1, 0, 2, 3, 0, 1] : [1, 2, 3, 0, 2, 0, 3, 0];
          if (pattern[i]) {
            const note = chord[pattern[i]] + 12;
            const pan = 0.48 * Math.sin(step * 1.7);
            voice(note, next, 4, 0.065, 0.076, pan);
            voice(note + 12, next, 1.8, 0.03, 0.021, pan, 14);
            voice(note + 19, next, 0.9, 0.025, 0.008, pan, -8);
          }
          break;
        }
        case 'society':
        case 'cities':
        case 'mind': {
          if (theme !== 'mind' && i % 2 === 0)
            pluck(chord[i % 4 === 0 ? 0 : 1] + 12, next, .036, -.12);
          if (theme === 'cities') {
            const degree = [1, 2, 3, 2, 1, 3, 2, 3][i];
            pluck(chord[degree] + 12, next + beat / 2, .025, i % 2 ? .35 : -.35);
          }
          const motif = phrase % 2 ? [2, 1, 3, 2] : [1, 2, 3, 2];
          if (i % 2 === 1) pluck(chord[motif[(i - 1) / 2]] + 12, next, 0.043, i < 4 ? -0.24 : 0.24);
          if (i === 2 || i === 6) pluck(chord[1], next + beat / 2, 0.039, 0);
          if (i === 0 || i === 4) voice(chord[0] + 12, next, beat * 6, 1.1, 0.063, 0, 0, true, 'triangle');
          break;
        }
        case 'loss':
          if (i === 0) piano(chord[3] + 12, next, 0.112, -0.2);
          if (i === 2 && phrase % 2 === 0) piano(chord[2] + 12, next, 0.074, 0.25);
          if (i === 5) piano(chord[1] + 12, next, 0.062, -0.1);
      }
      next += beat;
      step++;
    }
  }
  return {
    theme,
    schedule,
    fade() {
      const now = ctx.currentTime;
      bus.gain.setTargetAtTime(0, now, 0.8);
      for (const voice of voices) voice.stop(now + 5);
      return () => {
        bus.disconnect();
        wet.disconnect();
      };
    },
  };
}

export function score(profile: () => MusicProfile, discoverySound: string) {
  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.gain.value = 0;
  const pause = ctx.createGain();
  master.connect(pause).connect(ctx.destination);
  const echo = ctx.createDelay(2);
  echo.delayTime.value = 0.92;
  const feedback = ctx.createGain();
  feedback.gain.value = 0.32;
  const filter = ctx.createBiquadFilter();
  filter.frequency.value = 1800;
  echo.connect(filter).connect(feedback).connect(echo);
  filter.connect(master);

  let current: ReturnType<typeof cue> | undefined;
  let timer: number | undefined;
  let suspendTimer: number | undefined;
  let revision = 0;
  const tails = new Map<number, () => void>();
  let extinction = false;
  function schedule() {
    const state = profile();
    const target = state.theme;
    if (extinction !== state.extinction) {
      extinction = state.extinction;
      const t = ctx.currentTime;
      pause.gain.cancelScheduledValues(t);
      pause.gain.setTargetAtTime(extinction ? 0 : 1, t, extinction ? .22 : .65);
      if (extinction) pause.gain.setTargetAtTime(1, t + 4.1, 1.1);
    }
    if (current?.theme !== target) {
      if (current) {
        const release = current.fade();
        const id = window.setTimeout(() => {
          release();
          tails.delete(id);
        }, 5100);
        tails.set(id, release);
      }
      current = cue(ctx, master, echo, target);
    }
    current.schedule(state);
  }
  let level = 0.46;
  let effects: GainNode | undefined;
  let nextAccent = 0;
  let discoveryBuffer: Promise<AudioBuffer> | undefined;
  async function notifyDiscovery(channel: GainNode) {
    try {
      discoveryBuffer ??= fetch(discoverySound).then(r => r.arrayBuffer()).then(data => ctx.decodeAudioData(data));
      const buffer = await discoveryBuffer;
      if (effects !== channel || document.hidden) return;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(channel);
      source.start();
    } catch {
      discoveryBuffer = undefined;
    }
  }
  function muteEffects() {
    // Drop any scheduled notes, including the tail of a launch, before suspending.
    effects?.disconnect();
    effects = undefined;
  }
  function stopMusic() {
    clearInterval(timer);
    timer = undefined;
    master.gain.setTargetAtTime(0, ctx.currentTime, .05);
  }
  return {
    effects(value: number) {
      if (!value) return muteEffects();
      if (!effects) {
        effects = ctx.createGain();
        effects.gain.value = value;
        effects.connect(ctx.destination);
      } else effects.gain.setTargetAtTime(value, ctx.currentTime, .025);
    },
    memory(notes: number[]) {
      if (timer === undefined || !Array.isArray(notes)) return;
      notes.slice(0,3).forEach((hz,i) => {
        if (!Number.isFinite(hz) || hz < 80 || hz > 1000) return;
        const at = ctx.currentTime + i*.16;
        const tone = ctx.createOscillator(), envelope = ctx.createGain();
        tone.frequency.value = hz;
        envelope.gain.setValueAtTime(0,at);
        envelope.gain.linearRampToValueAtTime(.047,at+.05);
        envelope.gain.exponentialRampToValueAtTime(.0001,at+1.35);
        tone.connect(envelope).connect(master);
        tone.start(at);
        tone.stop(at+1.4);
      });
    },
    effect(kind: SoundEffect) {
      if (!effects) return;
      // A warning or story cue in the same turn takes priority over a small UI accent.
      if (kind === 'collection') return void notifyDiscovery(effects);
      if (kind === 'critical') {
        const channel = effects;
        queueMicrotask(() => {
          if (effects !== channel || ctx.currentTime < nextAccent) return;
          nextAccent = ctx.currentTime + 1.3;
          synthesize(ctx, channel, kind);
        });
        return;
      }
      if (!['tap', 'choice', 'orbitSwitch', 'light', 'chemical', 'wave', 'retry'].includes(kind)) {
        nextAccent = ctx.currentTime + 1.3;
      }
      synthesize(ctx, effects, kind);
    },
    suspended: () => ctx.state !== 'running',
    volume(value: number) {
      level = 0.7 * value;
      if (timer !== undefined) master.gain.setTargetAtTime(level, ctx.currentTime, 0.05);
    },
    async play(music: boolean) {
      const request = ++revision;
      clearTimeout(suspendTimer);
      if (!music && timer !== undefined) stopMusic();
      await ctx.resume();
      if (!music || revision !== request || timer !== undefined) return;
      master.gain.setTargetAtTime(level, ctx.currentTime, 0.25);
      schedule();
      timer = window.setInterval(schedule, 90);
    },
    pause() {
      revision++;
      stopMusic();
      muteEffects();
      clearTimeout(suspendTimer);
      suspendTimer = window.setTimeout(() => void ctx.suspend(), 300);
    },
    dispose() {
      revision++;
      clearInterval(timer);
      clearTimeout(suspendTimer);
      tails.forEach((release, id) => {
        clearTimeout(id);
        release();
      });
      void ctx.close();
    },
  };
}
