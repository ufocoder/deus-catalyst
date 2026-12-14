import { settlementPlan, type SettlementPlan } from '../game/settlements.ts';
import { creatureHabitat } from '../morphology.ts';
import type { SpecimenState } from './specimen';

// Same region order as settlementPlan. Outline, shaded tissue, skin, light, highlights.
type Ramp = readonly [string, string, string, string, string];
const ramps: Record<SettlementPlan['medium'], readonly Ramp[]> = {
  land: [
    ['#30162a','#763328','#c45c31','#ffad58','#ffedaa'],
    ['#162529','#315536','#70923c','#c3d865','#fff1ac'],
    ['#1a192e','#493045','#996048','#e8a464','#ffe8a6'],
    ['#281728','#6a2a27','#b5482a','#f89846','#ffe587'],
  ],
  water: [
    ['#101c48','#184885','#148fa7','#58e2cd','#cdfff2'],
    ['#102741','#165071','#12938a','#71eabc','#e6ffd0'],
    ['#070c20','#162243','#284279','#419ecb','#76fff3'],
    ['#18133d','#462678','#7755c2','#b09cff','#94fff9'],
  ],
  ice: [
    ['#1b2250','#415e9e','#749fd4','#b7edff','#f4ffff'],
    ['#262052','#584da2','#9188dc','#b5deff','#fcffff'],
    ['#132848','#33658d','#6cbaba','#c8f9ea','#fffce1'],
    ['#162151','#455ca5','#7995e0','#acdbff','#f3ffff'],
  ],
  air: [
    ['#432039','#9c3842','#e56d3a','#ffbd5b','#fff7bf'],
    ['#261337','#702958','#cd5064','#ff9d73','#fff2ab'],
    ['#27183f','#553480','#945ecf','#e3a9ff','#fff1dc'],
    ['#39183b','#882e58','#dc536b','#ffad82','#fff3ba'],
  ],
};

export type Appearance = ReturnType<typeof appearance>;
export function appearance(p: Pick<SpecimenState, 'home' | 'biology' | 'stage' | 'chemistry'>) {
  const { home, biology, stage, chemistry } = p;
  const env = stage < 6 && home.kind === 'rocky' ? 'water' : creatureHabitat(home, biology);
  const { medium, region } = settlementPlan(home, biology, env);
  const pigments = ['#ff8752', '#ffd873', '#bcf08a', '#f4a1bf', '#98e5ff'];
  // Only early decisions affect inherited markings, even after a change of habitat.
  const lineage = Math.floor(home.terrainSeed) + (biology[0] ?? 0) + 3 * (biology[1] ?? 0) + (chemistry[15] ?? 0);
  return { env, colors: ramps[medium][region], pigment: pigments[Math.abs(lineage) % pigments.length] };
}
