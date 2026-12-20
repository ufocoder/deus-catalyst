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
    source.connect(gain).connect(stereo).connect(bus);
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

  let step = 0;
  let next = ctx.currentTime;
  bus.gain.setTargetAtTime(1, next, 0.58);
  function schedule() {
    next = Math.max(next, ctx.currentTime);
    while (next < ctx.currentTime + 0.2) {
      const phrase = Math.floor(step / 8) % chords.length;
      const chord = chords[phrase];
      const i = step % 8;
      if (i === 0) {
        const length = beat * 12;
        voice(chord[0], next, length, 1.6, theme === 'void' ? 0.14 : 0.095, 0, 0, true);
        chord.slice(1).forEach((note, n) => {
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
      switch (theme) {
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

export function score(theme: () => Theme) {
  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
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
  function schedule() {
    const target = theme();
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
    current.schedule();
  }
  let level = 0.46;
  return {
    effect(kind: 'tap' | 'choice' | 'system' | 'planet' | 'local') {
      if (timer === undefined || !level) return;
      const notes = { tap: [523], choice: [392, 587], system: [392, 294, 196], planet: [392, 294], local: [330, 262] };
      const soft = kind === 'tap' || kind === 'choice';
      const duration = soft ? .15 : .48;
      for (const [i, hz] of notes[kind].entries()) {
        const osc = ctx.createOscillator(), gain = ctx.createGain();
        const t = ctx.currentTime + i * (soft ? .07 : .19);
        osc.type = soft ? 'sine' : 'triangle';
        osc.frequency.value = hz;
        gain.gain.setValueAtTime(0,t);
        gain.gain.linearRampToValueAtTime(soft ? .07 : .16, t + .012);
        gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
        osc.connect(gain).connect(master);
        osc.start(t);
        osc.stop(t + duration + .02);
      }
    },
    volume(value: number) {
      level = 0.7 * value;
      if (timer !== undefined) master.gain.setTargetAtTime(level, ctx.currentTime, 0.05);
    },
    async play() {
      const request = ++revision;
      clearTimeout(suspendTimer);
      await ctx.resume();
      if (revision !== request || timer !== undefined) return;
      master.gain.setTargetAtTime(level, ctx.currentTime, 0.25);
      schedule();
      timer = window.setInterval(schedule, 90);
    },
    pause() {
      revision++;
      clearInterval(timer);
      clearTimeout(suspendTimer);
      timer = undefined;
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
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
