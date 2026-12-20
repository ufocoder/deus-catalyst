export type SoundEffect = 'tap' | 'choice' | 'system' | 'planet' | 'local'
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

  switch (kind) {
    case 'tap':
    case 'choice':
      tone(kind === 'tap' ? 523 : 392, 0, .15, .05);
      if (kind === 'choice') tone(587, .07, .15, .05);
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
