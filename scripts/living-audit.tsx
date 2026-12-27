import { createRoot } from 'solid-js';
import { playableSystem } from '../src/game/lifeChance';
import { generateWorld } from '../src/world';
import { examples, formPath } from '../src/testing/formPaths';
import { walk, initialPreview, type Scenario } from '../src/testing/moments';
import { createGame } from '../src/game/createGame';
import { ambitions, type Way } from '../src/game/civilizations';
import { projects, outcome } from '../src/game/horizons';
import { readiness, repair, campaign } from '../src/society';
import { cityPlan } from '../src/game/settlements';
import { projectForecast } from '../src/game/projectRecovery';
import { resolveCityTurn } from '../src/game/cityTurn';
import { cityDuration } from '../src/game/civilizationLegacy';
import '../src/base.css';
import '../src/style.css';
import { render } from 'solid-js/web';
import WorldArchive from '../src/ui/WorldArchive';
import PlanetSelection from '../src/ui/PlanetSelection';
import TopBar from '../src/ui/TopBar';
import { AudioMood, createAudioMood } from '../src/ui/audioMood';
import { saveVisit, visit } from '../src/game/worldArchive';

const system = playableSystem(0, () => generateWorld(() => .5));
const results: Array<{form: string; way: Way; events?: number; ending?: string; error?: string}> = [];
const saved = new Set<Way>();
for (const form of Object.keys(examples) as Array<keyof typeof examples>) {
  const [slot, code] = examples[form];
  const route = { form, home: { ...system, ...system.candidates.find(c => c.slot === slot)! }, path: formPath(code) };
  for (const way of ['engineer', ...Object.keys(ambitions)] as Way[]) {
    createRoot(dispose => {
      try {
        const scenario: Scenario = { episode: 7, route, way, project: 'flight', branch: 0 };
        const g = createGame(initialPreview(scenario), undefined, 'normal', true);
        walk(g, scenario);
        if (g.finalCouncil()) g.resolveFate();
        if (way === 'engineer' && g.screen() === 'civilization') {
          const town = g.foundation()!;
          const site = cityPlan(g.planet(), g.biology()).site;
          for (let i = 0; i <= 2; i++) {
            const city = g.city()!;
            const s = city.society;
            if (s.horizon !== 'flight') throw Error('Wrong project');
            const [domain] = readiness(s.levels, projects.flight.goals);
            if (domain === undefined) {
              g.finishCivilization({ success: true, reason: outcome(s), society: s });
              break;
            }
            if (!city.reserves) break;
            const forecast = projectForecast(g.planet(), campaign(g.planet(), g.heritage(), s.course, site, town),
              repair(s, domain), city.reserves - 1);
            const action = { kind: 'repair' as const, domain, label: 'repair', forecast };
            if (!g.applyCityTurn(action.label, resolveCityTurn(city, action, cityDuration(town), ''))) break;
          }
        }
        const record = visit(g);
        if (!record?.ending || record.way !== way || record.form !== form)
          throw Error([g.screen(), record?.form, record?.way, g.deathCause()].join('/'));
        if (!saved.has(way)) {
          saveVisit(record);
          saved.add(way);
        }
        results.push({ form, way, events: record.events.length, ending: record.ending });
      } catch (e) { results.push({ form, way, error: String(e) }); }
      finally { dispose(); }
    });
  }
}
const root = document.getElementById('root')!;
const dispose = render(() => {
  const g = createGame({ episode: 1 }, undefined, 'normal', true);
  g.setSelection('planet');
  return <AudioMood.Provider value={createAudioMood()}><main class="game-shell"><div>
    <TopBar game={g} previewEpisode={1}/><PlanetSelection game={g} onSearch={() => {}}/>
  </div></main></AudioMood.Provider>;
}, root);
Object.assign(window, { results, gallery() {
  dispose();
  render(() => <WorldArchive/>, root);
} });
