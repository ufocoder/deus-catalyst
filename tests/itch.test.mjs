import assert from 'node:assert/strict';
import test from 'node:test';
import { itchReturnLabel } from '../src/ui/itch.ts';

const project = 'https://ufocoder.itch.io';
const launcher = 'https://html-classic.itch.zone';

test('itch.io return controls follow the current language inside the project', () => {
  const origins = [launcher, project];
  assert.equal(itchReturnLabel(origins, 'ru'), 'Вернуться на itch.io');
  assert.equal(itchReturnLabel(origins, 'en'), 'Return to itch.io');
  assert.equal(itchReturnLabel(origins, 'zh'), '返回 itch.io');
  assert.equal(itchReturnLabel(['null', project], 'ru'), 'Вернуться на itch.io');
});

test('standalone launches, unverified origins and other embedding sites have no return control', () => {
  for (const origins of [
    [], undefined, [launcher], [launcher, 'null'], [launcher, 'https://example.com'],
    [launcher, project, 'https://example.com'], [launcher, project + '.example.com'],
    [launcher, 'https://another.itch.io'],
  ]) {
    assert.equal(itchReturnLabel(origins, 'ru'), undefined);
  }
});
