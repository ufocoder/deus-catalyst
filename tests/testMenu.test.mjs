import test from 'node:test';
import assert from 'node:assert/strict';
import { testPlanets, planetForms, endings } from '../src/testing/routes.ts';
import { formRules } from '../src/game/formTraits.ts';
import { ambitions } from '../src/game/civilizations.ts';
import { routes } from '../src/game/horizons.ts';
import { alternateRoutes } from '../src/game/alternateEndings.ts';

const planets = testPlanets();
const options = planets.map(planetForms);

test('Меню предлагает только доступные орбиты, все 48 форм и только подходящие среды', () => {
  assert.deepEqual(planets.map(p => p.slot), planets[0].forecast.selectable.map(p => p.slot));
  assert.deepEqual(new Set(options.flat().map(r => r.form)), new Set(Object.keys(formRules)));
  for (const [i, forms] of options.entries()) {
    assert.ok(forms.length);
    assert.equal(new Set(forms.map(r => r.form)).size, forms.length);
    assert.equal(forms.some(r => r.form === 'iceSeal'), planets[i].kind === 'icy');
    assert.equal(forms.some(r => r.form === 'halo'), planets[i].kind === 'giant');
    assert.equal(forms.some(r => r.form === 'cloudWhale'), planets[i].kind === 'giant');
    assert.ok(forms.every(r => r.home === planets[i]));
  }
});

test('Концовки соответствуют пути и не требуют выдуманных открытий', () => {
  for (const route of options.flat()) {
    for (const [way, goals] of Object.entries(ambitions)) {
      assert.deepEqual(endings(route,way).map(o => o.preview.destiny), goals);
    }
    const projects = endings(route,'engineer');
    assert.deepEqual(projects.filter(o => !o.preview.alternate).map(o => o.preview.result), routes.flat());
    for (const {preview} of projects) {
      if (preview.alternate) assert.equal(alternateRoutes[preview.alternate], preview.result);
      assert.notEqual(preview.alternate, 'network');
      assert.equal(preview.future, undefined);
    }
  }
});
