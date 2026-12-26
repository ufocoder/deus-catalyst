import test from 'node:test';
import assert from 'node:assert/strict';
import { samples } from '../scripts/form-samples.mjs';
import { checkPaths } from '../scripts/legacy-routes.mjs';
import { civilHistory } from '../src/game/civilHistory.ts';
import { anatomyPath } from '../src/scenarios/evolution.ts';
import { settlementScene } from '../src/render/civilEras.ts';
import { renderPixels } from '../src/render/pixelScene.ts';
import { msg } from '../src/locales/index.ts';

const log = [
  { chapter:'society', text:'V' },
  { text:'Flood', disaster:'Flood', loss:91 },
  { chapter:'civilization', text:'VI' },
  { text:'Cold', disaster:'Cold', loss:8 },
  { text:'Storm', disaster:'Storm', loss:15 },
  { chapter:'space', text:'VII' },
  { text:'Final' },
];
for (const sample of samples) test(sample.name+' · шесть путей и 23 исхода в хронике', () => {
  const {home, path, id} = sample;
  const body = anatomyPath([...path].map(v=> Number(v)-1));
  const results = checkPaths(sample);
  const ways = new Set();
  assert.equal(results.length,23);
  for (const {way, town, mind, goal} of results) {
    const title = way === 'engineer' ? msg.projects[goal].title : msg.culture.destinies[goal].title;
    const h = civilHistory(home,body,log,mind,town,title,goal);
    assert.equal(h.form,id);
    assert.equal(h.way,way);
    assert.deepEqual(h.eras.map(e=>e.scene),['community','settlement','trial','growth','orbit','ending']);
    assert.equal(h.eras[2].record,log[4]);
    assert.equal(h.eras.at(-1).title,title);
    assert.ok(h.eras.every(e=>e.caption && e.title));
    if (ways.has(way)) continue;
    ways.add(way);
    // Exercise the actual pixel scenery independently of browser sprite compositing.
    let frame, actors = 0;
    const ctx = {createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:f=>frame=f.data};
    const draw = renderPixels(ctx,settlementScene(h,'growth',()=>()=>actors++));
    draw(1);
    const still = frame.slice();
    draw(2);
    assert.equal(actors,4);
    assert.ok(!frame.every((v,i)=>v===still[i]));
    draw(1);
    assert.ok(frame.every((v,i)=>v===still[i]));
  }
  assert.equal(ways.size,6);
});

test('Старое сохранение не получает вымышленную катастрофу или соседей', () => {
  const sample = samples[0];
  const h = civilHistory(sample.home,anatomyPath([...sample.path].map(v=>+v-1)),[],undefined,undefined,'End','Old');
  assert.equal(h.crisis,undefined);
  assert.equal(h.neighbour,undefined);
  assert.equal(h.eras[2].title,msg.civilHistory.towns);
});

test('Кризис продовольствия и разрушение оставляют разные следы', () => {
  const {home,path} = samples[0];
  const body = anatomyPath([...path].map(v=>+v-1));
  for (const disaster of [msg.hazards.hunger,msg.hazards.catastrophe]) {
    const h = civilHistory(home,body,[log[2],{text:'Trial',disaster}],undefined,undefined,'End','Old');
    assert.equal(h.damage,disaster===msg.hazards.catastrophe);
    assert.equal(h.shortage,disaster===msg.hazards.hunger);
  }
});

test('Предпросмотр различает пути с общей концовкой', async () => {
  const { readPreview } = await import('../src/game/preview.ts');
  for (const way of ['info','eco']) {
    const preview = readPreview(new URLSearchParams('debug=1&episode=7&way='+way+'&result=nature-planetMind'));
    assert.equal(preview.way,way);
    assert.equal(preview.destiny,'planetMind');
  }
});
