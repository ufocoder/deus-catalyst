import { createContext, createEffect, createSignal, onCleanup, useContext } from 'solid-js';
import type { Mood } from '../musicProfile.ts';

type Reading = 'danger' | 'critical' | 'reached' | 'below' | 'neutral' | 'hot';
export function createAudioMood() {
  const readings = new Map<() => Reading, Reading>();
  const [mood, setMood] = createSignal<Mood>('normal');
  function update() {
    const values = [...readings.values()];
    setMood(values.includes('critical') ? 'critical' :
      values.includes('danger') || values.includes('hot') ? 'danger' :
      values.includes('reached') && !values.includes('below') ? 'thriving' : 'normal');
  }
  return { mood, register(read: () => Reading) {
    createEffect(() => { readings.set(read, read()); update(); });
    onCleanup(() => { readings.delete(read); update(); });
  } };
}

export const AudioMood = createContext<ReturnType<typeof createAudioMood>>();
export function useReading(read: () => Reading) {
  useContext(AudioMood)?.register(read);
}
