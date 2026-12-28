import '../src/base.css';
import { render } from 'solid-js/web';
import { GameScreen } from '../src/GameScreen';
import { catalogue, walk, initialPreview } from '../src/testing/moments';
import { testPlanets, planetForms } from '../src/testing/routes';
import { installRemote } from '../src/ui/remote';

installRemote();
const route = testPlanets()
  .flatMap(planetForms)
  .find((r) => r.form === 'spiral');
let dispose;
const cases = new Map();
window.start = (episode, id) => {
  dispose?.();
  if (!cases.has(episode))
    cases.set(episode, catalogue({ episode, route, way: 'engineer', project: 'flight', ambition: 0 }));
  const events = cases.get(episode);
  const entry =
    events.find((x) => x.moment.id === id) ?? (id === 'step' && events.find((x) => x.moment.kind === 'event'));
  if (!entry) throw Error(events.map((x) => x.moment.id).join('/'));
  const { scenario, moment } = entry;
  dispose = render(
    () => (
      <GameScreen
        scenario={initialPreview(scenario)}
        prepare={(g) => walk(g, scenario, moment)}
        searching={false}
        search={() => {}}
      />
    ),
    document.getElementById('root'),
  );
};
