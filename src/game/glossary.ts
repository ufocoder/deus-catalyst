export type Definition = { chapter: number; name: string; aliases: string[]; brief: string; more: string };
export type GlossaryPart = { text: string; id?: string };

const normalize = (value: string) => value.toLowerCase().replaceAll('ё', 'е').replace(/\s+/gu, ' ');
const escape = (word: string) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replaceAll(' ', '\\s+').replaceAll('е', '[её]');

export function glossaryIndex(entries: Record<string, Definition>, lang: string) {
  const names = new Map<string,string>();
  const sorted = Object.keys(entries).sort((a,b) => entries[a].name.localeCompare(entries[b].name,lang));
  for (const id of sorted) {
    for (const name of [entries[id].name,...entries[id].aliases]) names.set(normalize(name),id);
  }
  // Prefer whole phrases. Latin abbreviations can adjoin Han characters.
  const boundary = lang === 'zh' ? '[a-z0-9]' : '[\\p{L}\\p{N}]';
  const words = [...names.keys()].sort((a,b) => b.length-a.length);
  const han = (word: string) => lang === 'zh' && /\p{Script=Han}/u.test(word);
  const anywhere = words.filter(han).map(escape);
  const whole = words.filter(word => !han(word)).map(escape);
  const patterns = [...anywhere];
  if (whole.length) patterns.push('(?<!'+boundary+')(?:'+whole.join('|')+')(?!'+boundary+')');
  const matcher = new RegExp(patterns.join('|'),'giu');
  function split(text: string, episode = Infinity): GlossaryPart[] {
    const result: GlossaryPart[] = [], seen = new Set<string>();
    let start = 0;
    for (const match of text.matchAll(matcher)) {
      const id = names.get(normalize(match[0]));
      if (!id || entries[id].chapter > episode || seen.has(id)) continue;
      if (match.index > start) result.push({ text:text.slice(start,match.index) });
      result.push({ text:match[0], id });
      start = match.index + match[0].length;
      seen.add(id);
      if (seen.size === 2) break;
    }
    if (start < text.length) result.push({ text:text.slice(start) });
    return result;
  }
  function search(query: string, episode = Infinity) {
    const q = normalize(query.trim());
    return sorted.filter(id => entries[id].chapter <= episode && [entries[id].name,...entries[id].aliases].some(word => normalize(word).includes(q)));
  }
  return { split, search };
}
