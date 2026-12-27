export const episodeNumbers = [1, 2, 3, 4, 5, 6, 7] as const;
export type EpisodeNumber = typeof episodeNumbers[number];

export type Difficulty = 'normal' | 'hard';
export type Era =
  | 'origins'
  | 'biosphere'
  | 'comet'
  | 'radiation'
  | 'eruption'
  | 'ice'
  | 'city'
  | 'extinction';
export type Stat =
  | 'energy'
  | 'concentration'
  | 'complexity'
  | 'stability'
  | 'vitality'
  | 'mutability'
  | 'intellect'
  | 'ecosystem';
export type Effect = Partial<Record<Stat, number>>;
export type Guide = 'lights' | 'swarm' | 'shell' | 'sail';
export type NeighbourPlan = 'single' | 'pair' | Guide;
export type Affinity = { singers?: number; weavers?: number; guides?: number };
export type Choice = { label: string; why?: string; effect: Effect; note: string; affinity?: Affinity };
export type Scene = 'space' | 'magma' | 'ocean' | 'clay' | 'polymer' | 'cell' | 'lineage';
export type View = 'planet' | 'cell' | 'creature';
export type Step = {
  chapter?: 2 | 3;
  discovers?: keyof Affinity;
  neighbourPlan?: NeighbourPlan;
  encounterSlot?: number;
  hazard?: 'impurities' | 'competition' | 'predator' | 'tear' | 'freeze' | 'epidemic';
  period?: string;
  duration?: number;
  era?: Era;
  stage?: number;
  phase?: number;
  view?: View;
  title: string;
  text: string;
  scene: Scene;
  choices: Choice[];
};
export type Stats = Record<Stat, number>;
export type Chemistry = Pick<Stats, 'energy' | 'concentration' | 'complexity' | 'stability'>;
export type Population = Pick<Stats, 'intellect' | 'mutability' | 'ecosystem' | 'vitality'>;
