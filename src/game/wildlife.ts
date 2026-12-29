import { evolvedForm, type FormId } from './formTraits.ts';
import { creatureHabitat, type Habitat } from '../morphology.ts';
import { orbitalClimate } from './orbitalClimate.ts';
import type { System } from '../world.ts';
import type { Population } from './types.ts';
import { hash } from '../render/noise.ts';

type Hunt = 'pursuit' | 'ambush' | 'filter' | 'lure' | 'dig' | 'sweep' | 'sonar';
type Social = 'share' | 'signal' | 'contest';
type Brood = 'egg' | 'bud' | 'live';
type Traits = [hunt: Hunt, social: Social, brood: Brood, speed: number, reach: number, incubation: number];
// Travel in habitat pixels per second, feeding radius and time until hatching.
export const instincts: Record<FormId, Traits> = {
  leaf: ['filter','share','bud',12,16,2.4],
  segmented: ['dig','contest','egg',18,12,2.2],
  ribbon: ['sweep','signal','bud',23,14,2],
  wing: ['sweep','share','egg',26,13,2.6],
  spindle: ['pursuit','contest','egg',32,9,2.3],
  octopus: ['ambush','contest','egg',22,19,3],
  webbedOctopus: ['sweep','share','egg',18,22,2.8],
  star: ['ambush','share','bud',10,20,2.8],
  jellyfish: ['lure','signal','bud',12,17,1.8],
  polyp: ['filter','share','bud',4,23,1.9],
  rosette: ['filter','signal','bud',9,20,2],
  rayDisc: ['sonar','signal','egg',20,16,2.4],
  crown: ['lure','contest','egg',11,19,2.1],
  amoeba: ['ambush','contest','bud',12,16,1.6],
  bubbles: ['filter','signal','bud',13,14,1.7],
  spiral: ['dig','share','egg',11,15,2.5],
  fan: ['filter','share','egg',10,22,2],
  network: ['lure','share','bud',7,23,1.7],
  braid: ['sweep','signal','bud',16,19,2.1],
  glider: ['sweep','contest','egg',29,12,2.8],
  flapper: ['pursuit','signal','egg',31,10,2.7],
  sixLegged: ['dig','share','egg',23,12,2.4],
  armoured: ['ambush','contest','egg',15,15,3.2],
  fourWinged: ['sweep','signal','egg',33,11,2.6],
  flipper: ['pursuit','share','egg',30,12,2.4],
  upright: ['pursuit','share','live',20,13,3.5],
  climber: ['ambush','signal','live',23,14,3],
  sail: ['filter','signal','egg',19,17,2.7],
  lightTrap: ['filter','contest','bud',8,20,2.2],
  balloon: ['filter','share','bud',9,19,3.2],
  spider: ['ambush','contest','egg',27,18,2],
  combTail: ['dig','contest','live',21,10,2.9],
  fanWing: ['sweep','share','egg',28,14,2.5],
  cloudWhale: ['filter','share','live',14,25,4],
  thunder: ['sonar','contest','egg',29,16,2.3],
  skyReef: ['filter','share','bud',3,25,2.8],
  vortex: ['sweep','contest','bud',26,19,1.8],
  lightSail: ['lure','signal','bud',13,18,2],
  yeti: ['dig','share','live',18,14,3.4],
  iceSeal: ['pursuit','share','live',28,12,3.2],
  deepSinger: ['lure','signal','live',22,20,4],
  iceWalker: ['pursuit','signal','live',23,10,3],
  iceBorer: ['dig','contest','egg',13,17,2.8],
  crystalCrab: ['ambush','contest','egg',17,17,3.1],
  halo: ['filter','signal','bud',11,23,3.1],
  lightWeaver: ['lure','share','egg',12,21,2.5],
  kamnezvon: ['dig','share','egg',18,14,2.7],
  echolov: ['sonar','signal','bud',20,18,2.9],
};

export type Weather = 'calm' | 'cold' | 'heat' | 'storm' | 'flare' | 'hunger';
export type HabitatState = {
  id: FormId; habitat: Habitat; weather: Weather; seed: number; food: number;
  migration?: number;
  competitors?: number;
  visitor?: { biology: readonly number[]; name: string; trust: number };
  resilience: number; social: Social; vitality: number;
};
export function habitatState(world: System, biology: readonly number[], chemistry: readonly number[],
  stats: Population, stage: number, event?: string): HabitatState | undefined {
  const id = evolvedForm(world, biology);
  if (!id) return;
  const climate = orbitalClimate(world, chemistry).risk;
  const weather = event === 'freeze' || event === 'ice' ? 'cold'
    : event === 'eruption' || event === 'meteor' || event === 'flood' || event === 'current' || event === 'vortex' ? 'storm'
    : event === 'radiation' || (world.flares === 2 && world.star.uv > 1 && world.kind !== 'icy') ? 'flare'
    : event === 'hunger' || stats.ecosystem < 32 ? 'hunger'
    : climate === 'freeze' ? 'cold' : climate === 'heat' || world.late ? 'heat' : 'calm';
  return { id, weather, habitat: creatureHabitat(world, biology, stage),
    seed: world.terrainSeed + world.age * 31 + world.slot * 17,
    food: stats.ecosystem, vitality: stats.vitality,
    resilience: Math.min(1, stats.mutability / 100 + (world.kind === 'icy' && weather === 'cold' ? .24 : 0)),
    social: biology[17] === 2 ? 'contest' : biology[17] === 0 && instincts[id][1] === 'contest' ? 'share' : instincts[id][1] };
}

type Action = Hunt | Social | 'shelter' | 'nest' | 'feed' | 'rest' | 'grow' | 'migrate' | 'search';
type Point = { x: number; y: number };
export const wildlifeFPS = 20;
const dt = 1 / wildlifeFPS;
const limit = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
function approach(p: Point, x: number, y: number, speed: number) {
  const d = Math.hypot(x - p.x, y - p.y);
  const fraction = Math.min(1, dt * speed / Math.max(d, .001));
  p.x += (x - p.x) * fraction;
  p.y += (y - p.y) * fraction;
  return d;
}

// Fixed steps keep encounters independent of frame rate. A patch has room for
// two adults and a single brood. Grown young leave to establish another patch.
export class Wildlife {
  env: HabitatState;
  time = 0;
  action: Action;
  adult = { x: 69, y: 83 };
  kin = { x: 36, y: 119 };
  prey = { x: 139, y: 77 };
  nest = { x: 91, y: 129 };
  young = { ...this.nest };
  energy = 40;
  partnerEnergy = 35;
  catchCount = 0;
  births = 0;
  encounters = 0;
  visits = 0;
  visitorX = 186;
  visiting = false;
  get contact(): Social {
    const trust = this.env.visitor?.trust ?? 0;
    return trust < 0 ? 'contest' : trust >= 8 ? 'share' : 'signal';
  }
  departures = 0;
  adaptation = 0;
  broodAge = -1;
  bite = 0;
  cooldown = 0;
  private socialTime = 0;
  private fatigue = 0;
  private supply = 0;
  private sheltered = false;
  private searchTime = 0;
  constructor(env: HabitatState) {
    this.env = env;
    this.action = instincts[env.id][0];
    this.prey.y += hash(env.seed, 7) * 20 - 10;
    this.supply = env.food;
  }
  get availableFood() { return this.supply; }
  get hunt() { return instincts[this.env.id][0]; }
  get brood() { return instincts[this.env.id][2]; }
  get growth() { return this.broodAge - instincts[this.env.id][5]; }
  get feeding() { return this.action === this.hunt; }
  get mouth() { return { x: this.adult.x + 27, y: this.adult.y + 2 }; }
  step() {
    const { env, adult, kin, prey } = this;
    const [hunt, , , speed, reach] = instincts[env.id];
    const land = env.habitat === 'land';
    const stress = env.weather !== 'calm' && env.weather !== 'hunger';
    this.time += dt;
    const t = this.time;
    const pulse = Math.sin(t * 1.7);
    this.adaptation = Math.min(1, this.adaptation + dt * (.15 + env.resilience * .32));
    this.energy = Math.max(0, this.energy - dt * (this.feeding ? 3 : 1.4));
    // A companion grazes independently when food is abundant.
    this.partnerEnergy = limit(this.partnerEnergy + dt * (env.food / 60 - 1.6), 0, 85);
    this.bite = Math.max(0, this.bite - dt * 2);
    this.supply = Math.min(env.food, this.supply + dt * (env.weather === 'hunger' ? .5 : 2) / (1 + .12 * Math.min(4, env.competitors ?? 0)));
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.fatigue = Math.max(0, this.fatigue - dt);
    const visitor = env.visitor;
    this.visiting = !!visitor && this.socialTime > 0 && this.catchCount % 2 === 1;
    this.visitorX = limit(this.visitorX + dt * (this.visiting ? -45 : 38), 137, 186);
    const nearby = this.socialTime > 0 && !this.visiting;
    const scout = this.partnerEnergy < 28;
    const kinX = nearby ? Math.max(27, adult.x - 48) : 39 + 8 * Math.sin(t * .8);
    approach(kin, kinX, nearby ? adult.y + 27 : scout ? 62 : 119 + pulse * 7, 24);
    if (this.broodAge >= 0) {
      const wasEgg = this.growth < 0;
      this.broodAge += dt * (stress ? .65 + .35 * this.adaptation : 1);
      if (wasEgg && this.growth >= 0) this.births++;
      if (this.growth >= 0) {
        const leaving = this.growth > 6;
        approach(this.young, leaving ? 190 : adult.x + 22 + 7 * pulse, leaving ? 84 : adult.y + 39, 19);
        if (this.young.x > 175) {
          this.broodAge = -1;
          this.departures++;
        }
      }
    }
    if (stress && this.adaptation < .65) {
      this.action = 'shelter';
      this.sheltered = true;
      const cover = env.weather === 'storm' ? 53 : env.weather === 'cold' ? 82 : 69;
      approach(adult, cover, env.weather === 'cold' ? 96 : 108, speed);
      return;
    }
    if (this.sheltered) {
      this.sheltered = false;
      this.energy = Math.max(0, this.energy - (1 - env.resilience) * 7);
    }
    if (this.cooldown === 0 && prey.x < 0) {
      prey.x = 143 + hash(env.seed, this.catchCount) * 14;
      prey.y = 63 + hash(env.seed + 8, this.catchCount) * 36;
    }
    if (this.socialTime > 0) {
      this.socialTime -= dt;
      const response = this.visiting ? this.contact : env.social;
      this.action = this.action === 'feed' && this.socialTime > 1.25 ? 'feed' : response;
      approach(adult, 79, 84, 16);
      if (this.socialTime <= 0) {
        this.encounters++;
        if (this.visiting) {
          this.visits++;
          if (response === 'share') this.supply = Math.min(env.food, this.supply + 12);
          else if (response === 'contest') this.supply = Math.max(0, this.supply - 10);
          else this.cooldown *= .5;
        } else if (response === 'share') {
          const gift = Math.min(8, Math.max(0, (this.energy - this.partnerEnergy) / 3));
          this.energy -= gift;
          this.partnerEnergy += gift;
        } else if (env.social === 'contest') {
          this.energy = Math.max(0, this.energy - 5);
          this.partnerEnergy += 3;
        } else this.cooldown = 0;
      }
      return;
    }
    if (this.energy >= 54 && this.partnerEnergy >= 12 && this.broodAge < 0 && env.vitality >= 24 && env.food >= 25) {
      this.energy -= 20;
      this.broodAge = 0;
      this.nest = { x: adult.x + 5, y: adult.y + 39 };
      this.young = this.brood === 'bud' ? { x: adult.x - 16, y: adult.y + 21 }
        : this.brood === 'live' ? { x: adult.x + 19, y: adult.y + 29 } : { ...this.nest };
      this.fatigue = 1.2;
    }
    if (this.supply < 6 && this.cooldown === 0) {
      this.action = 'search';
      approach(adult, 60 + 15 * pulse, 64, speed * .7);
      return;
    }
    if (this.fatigue > 0 || this.cooldown > 0 || this.energy > 85) {
      this.action = this.growth >= 6 ? 'migrate' : this.growth >= 0 ? 'grow' : this.broodAge >= 0 ? 'nest' : 'rest';
      approach(adult, 77, 80 + pulse * 3, 10);
      return;
    }
    this.action = hunt;
    this.searchTime += dt;
    const anchored = hunt === 'filter' || hunt === 'lure' || hunt === 'ambush';
    const mouth = this.mouth;
    const distance = Math.hypot(prey.x - mouth.x, prey.y - mouth.y);
    const flee = !anchored && hunt !== 'dig' && distance < 35 && prey.x < 148;
    const drift = hunt === 'dig' ? 0 : hunt === 'lure' ? -9 - 18 * Math.max(0, pulse)
      : anchored ? -13 : hunt === 'sonar' ? -6 : flee ? 10 : -4;
    prey.x = limit(prey.x + dt * drift, 62, 153);
    const depth = land ? 91 : hunt === 'dig' ? 103 : env.weather === 'flare' || env.weather === 'heat' ? 98
      : env.weather === 'cold' ? 90 : env.weather === 'hunger' ? 60 : 78;
    const wave = land || hunt === 'dig' ? 0 : 10 * Math.sin(t * 1.9 + env.seed);
    prey.y += (depth + wave - prey.y) * dt * 2;
    const lunge = hunt === 'ambush' && distance < reach + 9;
    const pace = speed * (hunt === 'pursuit' && flee ? 1.5 : 1) * (stress ? .75 + .25 * this.adaptation : 1) * (lunge ? 2 : 1);
    const arc = hunt === 'sweep' ? Math.sin(this.searchTime * 3) * 9 : 0;
    approach(adult, anchored && !lunge ? 73 : limit(prey.x - 27, 55, 121),
      limit(prey.y + arc - 2, 60, 101), pace);
    if (distance > reach) {
      // A missed current must leave the patch, even for a rooted filter feeder.
      if (prey.x < 73 || this.searchTime > 8) {
        this.searchTime = 0;
        prey.x = -1;
        this.cooldown = 1.2;
        this.action = 'search';
      }
      return;
    }
    this.searchTime = 0;
    this.catchCount++;
    this.bite = 1;
    this.energy = Math.min(100, this.energy + Math.min(this.supply, 36));
    this.supply = Math.max(0, this.supply - 15);
    this.partnerEnergy = Math.min(85, this.partnerEnergy + 9);
    this.cooldown = 2.4 + (100 - env.food) * .029;
    this.socialTime = 1.9;
    prey.x = -1;
    if (this.growth >= 0 && this.growth < 6 && this.energy >= 15) {
      this.action = 'feed';
      this.energy = Math.max(0, this.energy - 5);
      this.broodAge += .65;
    }
  }
}

// Resolve one breeding season on the care decision. No wall clock, canvas or
// observation state participates in a saved turn, a forecast or a replay.
export function breedingSeason(env: HabitatState) {
  const patch = new Wildlife(env);
  for (let i = 0; i < 10 * wildlifeFPS && !patch.births; i++) patch.step();
  if (patch.births) return 1;
  return env.food < 25 ? -1 : 0;
}
