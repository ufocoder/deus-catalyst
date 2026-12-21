import type ru from './ru.json';

// The URL determines the page language. Node-based game simulations use Russian.
const defaultFile = './ru.json';
const dictionary = typeof document === 'undefined'
  ? import(/* @vite-ignore */ defaultFile, { with: { type: 'json' } })
  : import.meta.glob<{ default: typeof ru }>('./*.json')[`./${document.documentElement.lang}.json`]();
export const msg: typeof ru = (await dictionary).default;
export type ChoiceText = { label: string; why?: string; outcome: string };

// Replace named slots in a single pass so inserted text is never interpreted as a template.
export function formatText(template: string, values: Record<string, string | number>) {
  return template.replace(/\{(\w+)\}/g, (slot, key: string) =>
    Object.hasOwn(values, key) ? String(values[key]) : slot);
}

export function eventName(title: string, capitalize = false) {
  const prefix = msg.journal.eventPrefix;
  if (!title.startsWith(prefix)) return title;
  const name = title.slice(prefix.length).trimStart();
  return capitalize ? name.charAt(0).toUpperCase() + name.slice(1) : name;
}
