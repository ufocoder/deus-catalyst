import { msg, formatText } from '../locales/index.ts';
export const divisionTurn = 1;
export const competitionTurn = 5;
export const partnerTurn = 8;
export const attackTurn = 12;
export const impulseTurn = 18;
export const cavityTurn = 20;
export const heartbeatTurn = 22;

// The colony forms only after the player resolves the first group decision.
export function cellStage(turn: number) {
  if (turn < competitionTurn) return 0;
  if (turn <= 10) return 1;
  if (turn < 16) return 2;
  if (turn < 20) return 3;
  return 4;
}

export function reinforcedMembrane(cells: readonly number[], traits: readonly string[]) {
  return traits.includes(msg.traits.lipids) || cells[6] === 2 || cells[19] === 0;
}

export function cellProfile(
  chemistry: readonly number[],
  evolution?: { choices: readonly number[]; traits: readonly string[]; legacy?: boolean },
) {
  const [, shell, cargo, exchange, division, , , memory, energy, mutation] = chemistry.slice(14);
  const boundary = msg.cellProfile.membrane;
  // The pore is the site of assembly, not an inherited cell wall.
  const membrane = [boundary.lipid, chemistry.length === 16 ? boundary.pore : boundary.lipid, boundary.none][shell];
  const genome = memory === 0 ? msg.cellProfile.dna : memory === 1 || memory === 2 || cargo === 0 ? msg.cellProfile.rna : undefined;

  // Older saves start biology with the colony decision, skipping the single-cell route.
  const cells = evolution && !evolution.legacy ? evolution.choices : [];
  const traits = evolution?.traits ?? [];
  const stages = [msg.cellProfile.stage.single, msg.cellProfile.stage.group, msg.cellProfile.stage.colony, msg.cellProfile.stage.specialization, msg.cellProfile.stage.tissues];
  const organization = !evolution ? msg.cellProfile.stage.proto : evolution.legacy
    ? (evolution.choices.length ? msg.cellProfile.stage.colony : msg.cellProfile.stage.group)
    : stages[cellStage(cells.length)];
  const resistance = [
    traits.includes(msg.traits.thermophile) && msg.cellProfile.heat,
    traits.includes(msg.traits.cryophile) && msg.cellProfile.cold,
    traits.includes(msg.traits.radiation) && msg.cellProfile.radiation,
  ].filter(Boolean).join(msg.cellProfile.and);

  const attributes: [string, string][] = [];
  function add(label: string, value?: string) {
    if (value) attributes.push([label, value]);
  }
  add(msg.cellProfile.organization, organization);
  add(msg.cellProfile.permeability, [msg.cellProfile.low, msg.cellProfile.regulated, msg.cellProfile.high][cells[2]] ??
    [msg.cellProfile.high, msg.cellProfile.closed, msg.cellProfile.selective][exchange]);
  add(msg.cellProfile.energy, [msg.cellProfile.ions, msg.cellProfile.organics, msg.cellProfile.previousEnergy][energy]);
  add(msg.cellProfile.mutations, traits.includes(msg.traits.mutator) ? msg.cellProfile.high :
    [msg.cellProfile.moderate, msg.cellProfile.low, msg.cellProfile.high][mutation]);
  const rhythm = [msg.cellProfile.fast, msg.cellProfile.stored, msg.cellProfile.foodDependent][cells[1]];
  if (rhythm) add(msg.cellProfile.rhythm, rhythm);
  else add(msg.cellProfile.division, [msg.cellProfile.binary, msg.cellProfile.rare, msg.cellProfile.current][division]);
  add(msg.cellProfile.movement, [msg.cellProfile.contraction, msg.cellProfile.leaders, msg.cellProfile.drift][cells[14]] ??
    [msg.cellProfile.trail, msg.cellProfile.stationary, msg.cellProfile.search][cells[3]] ??
    (cells[0] === 1 ? msg.cellProfile.follow : undefined));
  add(msg.cellProfile.symbiosis, [msg.cellProfile.permanent, msg.cellProfile.temporary, msg.cellProfile.none][cells[partnerTurn]]);
  if (resistance) add(msg.cellProfile.resistance, formatText(msg.cellProfile.resistantTo, { resistance }));
  if (reinforcedMembrane(cells, traits)) add(msg.cellProfile.protection, msg.cellProfile.tough);

  const caption = [membrane ?? msg.cellProfile.forming];
  if (genome) caption.push(genome);
  return { caption, attributes };
}

export type CellProfile = ReturnType<typeof cellProfile>;
