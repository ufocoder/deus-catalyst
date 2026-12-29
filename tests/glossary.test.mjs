import test from 'node:test';
import assert from 'node:assert/strict';
import ru from '../src/locales/glossary/ru.json' with {type:'json'};
import en from '../src/locales/glossary/en.json' with {type:'json'};
import zh from '../src/locales/glossary/zh.json' with {type:'json'};
import { glossaryIndex } from '../src/game/glossary.ts';

for (const [lang,book] of Object.entries({ru,en,zh})) {
  test(lang + ' glossary covers all chapters, terms and aliases', () => {
    const {entries,ui} = book;
    assert.deepEqual(Object.keys(ui),Object.keys(ru.ui));
    assert.deepEqual(Object.keys(entries),Object.keys(ru.entries));
    const index = glossaryIndex(entries,lang);
    assert.ok(index.search('').length >= 70);
    assert.deepEqual(index.search('000missing'),[]);
    for (let chapter=1; chapter<=7; chapter++) {
      assert.ok(Object.values(entries).filter(t=>t.chapter===chapter).length>=10);
    }
    for (const [id,term] of Object.entries(entries)) {
      assert.equal(term.chapter,ru.entries[id].chapter);
      assert.ok(term.brief.trim() && term.more.trim() && term.brief!==term.more);
      for (const name of [term.name,...term.aliases]) {
        assert.ok(index.search(name).includes(id));
        assert.deepEqual(index.split(name),[{id,text:name}]);
      }
    }
  });
}
test('links preserve the original sentence, prioritize phrases and skip duplicates',()=>{
  const text='Мир РНК, мир РНК. Через мембрану проходят молекулы.';
  const parts=glossaryIndex(ru.entries,'ru').split(text);
  assert.equal(parts.map(p=>p.text).join(''),text);
  assert.deepEqual(parts.flatMap(p=>p.id??[]),['rnaWorld','membrane']);
  assert.ok(glossaryIndex(ru.entries,'ru').search('  МЕМБРАНОЙ ').includes('membrane'));
});
test('word boundaries respect Russian, English and Chinese',()=>{
  for (const [lang,book,text,expected] of [
    ['ru',ru,'бесклеточная посоветует',[]],
    ['en',en,'cellular recalled cell membrane',['membrane']],
    ['zh',zh,'细胞膜保护RNA分子。',['membrane','rna']],
  ]) assert.deepEqual(glossaryIndex(book.entries,lang).split(text).flatMap(p=>p.id??[]),expected);
});

for (const [lang, {entries}] of Object.entries({ru, en, zh})) {
  test(lang + ' glossary unlocks only started chapters in the list, search and story', () => {
    const index = glossaryIndex(entries, lang);
    for (let episode = 0; episode <= 7; episode++) {
      const expected = Object.keys(entries).filter(key => entries[key].chapter <= episode);
      assert.deepEqual(index.search('', episode).sort(), expected.sort());
      for (const [key, term] of Object.entries(entries)) {
        const visible = term.chapter <= episode;
        assert.equal(index.search(term.name, episode).includes(key), visible);
        assert.deepEqual(index.split(term.name, episode),
          [visible ? {id:key, text:term.name} : {text:term.name}]);
      }
    }
    const text = [entries.orbit.name, entries.rna.name, entries.dna.name].join(' · ');
    const parts = index.split(text, 1);
    assert.deepEqual(parts.flatMap(p => p.id ?? []), ['rna', 'dna']);
    assert.equal(parts.map(p => p.text).join(''), text);
  });
}
