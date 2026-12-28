export type SoundEffect = 'orbitSwitch' | 'tap' | 'choice' | 'system' | 'planet' | 'local'
  | 'life' | 'mutation' | 'singers' | 'weavers' | 'guides' | 'contact' | 'collection'
  | 'collision' | 'eruption' | 'flood' | 'flare' | 'extinction' | 'critical'
  | 'ocean' | 'organic' | 'shell' | 'colony'
  | 'light' | 'chemical' | 'wave' | 'retry'
  | 'division' | 'species' | 'discovery' | 'complete' | 'launch';

export function playEffect(kind: SoundEffect) {
  document.dispatchEvent(new CustomEvent('deus-sound', { detail: kind }));
}

// Short one-shot voices. All timings use the audio clock, independent of frame rate.
export function synthesize(ctx: BaseAudioContext, output: AudioNode, kind: SoundEffect) {
  const now = ctx.currentTime;
  function tone(hz: number, offset: number, duration: number, level: number,
                endHz = hz, type: OscillatorType = 'sine', attack = .012) {
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    const t = now + offset;
    osc.type = type;
    osc.frequency.setValueAtTime(hz, t);
    if (hz !== endHz) osc.frequency.exponentialRampToValueAtTime(endHz, t + duration * .7);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(level, t + attack);
    gain.gain.exponentialRampToValueAtTime(.0001, t + duration);
    osc.connect(gain).connect(output);
    osc.start(t);
    osc.stop(t + duration + .02);
  }

  function wash(duration: number, attack: number, level: number, low: number, peak: number) {
    const noise = ctx.createBuffer(1, ctx.sampleRate * duration, ctx.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
    source.buffer = noise;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(low, now);
    filter.frequency.exponentialRampToValueAtTime(peak, now + attack);
    filter.frequency.exponentialRampToValueAtTime(low, now + duration);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(level, now + attack);
    gain.gain.exponentialRampToValueAtTime(.0001, now + duration);
    source.connect(filter).connect(gain).connect(output);
    source.start(now);
  }

  switch (kind) {
    case 'life':
    case 'critical':
    case 'extinction': {
      const born = kind === 'life', fading = kind === 'extinction';
      const beats = born ? [0, .74, 1.24] : fading ? [0, .52, 1.45] : [0, .78];
      beats.forEach((at, i) => {
        const level = born ? .06 + .036 * i : fading ? .14 - .042 * i : .065;
        tone(148, at, .36, level, 61, 'sine', .025);
        tone(110, at + .13, .25, level * .61, 58, 'triangle', .016);
      });
      if (born) [330, 494, 659].forEach((hz, i) => tone(hz, .74 + i * .25, 1.7, .07, hz, 'sine', .13));
      break;
    }
    case 'mutation':
      [440, 554, 659, 831].forEach((hz, i) => tone(hz, i * .08, .68, .055, hz * 1.045));
      break;
    case 'singers':
      tone(660, 0, .45, .075, 990, 'sine', .08);
      tone(990, .28, .52, .065, 740, 'sine', .08);
      break;
    case 'weavers':
      [330, 494, 330, 659].forEach((hz, i) => tone(hz, [0,.08,.28,.36][i], .33, .075, hz, 'triangle'));
      break;
    case 'guides':
      tone(392, 0, .75, .075, 587, 'triangle', .16);
      tone(784, .34, .84, .05, 880, 'sine', .16);
      break;
    case 'contact':
      [392, 587, 659, 330, 494, 587].forEach((hz, i) =>
        tone(hz, (i % 3) * .17 + (i >= 3 ? .95 : 0), .54, .073, hz, i < 3 ? 'sine' : 'triangle'));
      break;
    case 'collision':
      wash(2.6, .07, .42, 110, 1250);
      tone(165, 0, 2.45, .19, 37, 'triangle', .04);
      tone(87, .14, 1.95, .12, 48, 'sine', .1);
      break;
    case 'eruption':
      wash(3.1, .52, .47, 90, 490);
      tone(53, 0, 2.9, .13, 80, 'triangle', .58);
      tone(89, .28, 2.25, .075, 46, 'sine', .4);
      break;
    case 'flood':
      wash(3.2, 1.1, .21, 230, 1650);
      [240, 320, 190, 450].forEach((hz, i) => tone(hz, .63 + i * .15, .29, .032, hz * 1.7));
      break;
    case 'flare':
      wash(1.38, .11, .13, 380, 3600);
      [0, .06, .17, .36].forEach((at, i) => tone(990 - i * 95, at, .085, .036, 240, 'triangle', .004));
      break;
    case 'orbitSwitch':
      tone(330, 0, .18, .032, 392, 'sine', .018);
      tone(587, .024, .17, .013, 659, 'sine', .022);
      break;
    case 'tap':
    case 'choice':
      tone(kind === 'tap' ? 523 : 392, 0, .15, .05);
      if (kind === 'choice') tone(587, .07, .15, .05);
      break;
    case 'ocean':
      // A low swell with a few bright droplets as the surface settles.
      wash(2.2, .55, .095, 180, 1250);
      [523, 392, 659].forEach((hz, i) => tone(hz, .48 + i * .24, .38, .042, hz * .8));
      break;
    case 'organic':
      [330, 494, 659].forEach((hz, i) => tone(hz, .18 + i * .31, .56, .055, hz * 1.02, 'triangle', .025));
      tone(330, .8, 1.1, .05, 330, 'sine', .15);
      break;
    case 'shell':
      tone(165, .1, 1.25, .085, 330, 'sine', .26);
      tone(494, .88, .6, .055, 440);
      break;
    case 'colony':
      // Separate pulses settle on the same note.
      [262, 523, 330, 494].forEach((hz, i) => tone(hz, .12 + i * .24, .92, .045, 392, 'sine', .08));
      tone(784, 1.13, .82, .036, 784, 'sine', .1);
      break;
    case 'light':
      tone(880, 0, .22, .039);
      tone(1319, .05, .2, .022);
      break;
    case 'chemical':
      wash(.31, .08, .07, 380, 2100);
      tone(392, .02, .25, .035, 587, 'sine', .05);
      break;
    case 'wave':
      for (const at of [0, .1]) tone(220, at, .14, .055, 165, 'triangle');
      break;
    case 'retry':
      tone(330, 0, .21, .044, 220, 'triangle');
      break;
    case 'division':
      // One soft bubble splits into two rising pops.
      tone(185, 0, .65, .12, 340, 'sine', .15);
      tone(360, .43, .32, .14, 760);
      tone(465, .56, .32, .11, 930);
      break;
    case 'species':
      tone(220, 0, 1.65, .1, 330, 'triangle', .33);
      tone(440, .2, 1.4, .11, 660, 'sine', .3);
      tone(880, .57, 1.2, .07, 988, 'sine', .16);
      break;
    case 'system':
    case 'planet':
    case 'local': {
      const notes = { system: [392, 294, 196], planet: [392, 294], local: [330, 262] };
      notes[kind].forEach((hz, i) => tone(hz, i * .2, .58, .14, hz * .92, 'triangle'));
      tone(110, 0, 1, .1, 73, 'sine', .1);
      break;
    }
    case 'discovery':
      [659, 988, 1319, 1976].forEach((hz, i) => tone(hz, i * .09, .85, .09 - i * .015));
      break;
    case 'complete':
      [262, 330, 392, 523].forEach((hz, i) => tone(hz, i * .16, 1.25, .12, hz, 'triangle', .045));
      tone(784, .48, 1.45, .065);
      break;
    case 'launch': {
      // Engine ignition, liftoff and receding exhaust follow the shipyard animation.
      const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      const jet = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
      jet.buffer = noise;
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(160, now);
      filter.frequency.exponentialRampToValueAtTime(1500, now + 1.3);
      filter.frequency.exponentialRampToValueAtTime(380, now + 3);
      gain.gain.setValueAtTime(0, now + .18);
      gain.gain.linearRampToValueAtTime(.34, now + .7);
      gain.gain.linearRampToValueAtTime(.2, now + 1.6);
      gain.gain.exponentialRampToValueAtTime(.0001, now + 3);
      jet.connect(filter).connect(gain).connect(output);
      jet.start(now);
      tone(50, .18, 2.8, .15, 135, 'triangle', .48);
      tone(130, .65, 2.3, .06, 520, 'sine', .45);
      break;
    }
  }
}
