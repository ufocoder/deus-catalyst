import test from 'node:test';
import assert from 'node:assert/strict';
import { generateWorld, systemAt } from '../src/world.ts';
import { advance, founding, campaign, readiness, repair } from '../src/society.ts';
import { chooseCourse, courses, technology } from '../src/game/paths.ts';
import { crisis } from '../src/crises.ts';
import { projects, routes, proposals, direction, outcome, projectStory } from '../src/game/horizons.ts';

const world = systemAt(
  generateWorld(() => 0.5),
  0,
);
for (const [field, pair] of routes.entries())
  for (const [option, route] of pair.entries()) {
    const project = projects[route];
    test(project.title + ' — шесть этапов и достижимый финал при каждом политическом курсе', () => {
      for (const [i, course] of courses.entries()) {
        let s = advance(founding(80, 65, true), chooseCourse(), i);
        const base = campaign(world, undefined, course);
        while (s.path.length < 10) {
          const d =
            s.path.length === 4 && s.technology === undefined
              ? technology
              : crisis(world, s) ?? base[s.path.length];
          s = advance(s, d, 0);
          assert.equal(s.failure, undefined);
        }
        s = advance(s, direction, field);
        s = advance(s, proposals[s.direction], option);
        assert.equal(s.horizon, route);
        const plan = projectStory(base, s.horizon);
        assert.equal(plan.length, 16);
        const stages = plan.slice(10);
        assert.equal(new Set(stages.map((d) => d.question)).size, 6);
        for (const d of stages) assert.equal(new Set(d.options.map((o) => o[0])).size, d.options.length);
        function reachable(state) {
          if (state.failure) return false;
          const event = crisis(world, state);
          if (event) return reachable(advance(state, event, 0));
          const step = plan[state.path.length];
          if (step) return step.options.some((_, j) => reachable(advance(state, step, j)));
          for (let n = 0; n < 2; n++) {
            const [k] = readiness(state.levels, project.goals);
            if (k === undefined) break;
            state = repair(state, k);
          }
          return !readiness(state.levels, project.goals).length && outcome(state).length > 40;
        }
        assert.ok(reachable(s), course);
      }
    });
  }
