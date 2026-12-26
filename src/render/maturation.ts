import { maturitySlots } from '../maturitySlots.ts';
import type { SpecimenState } from './specimen.ts';

// Scene numbers are not chronological (6 → 8 → 4 → 9 → 10).
// Follow acquired traits so portraits reconstructed from a save grow in the same order.
export function maturation({ biology, stage }: Pick<SpecimenState, 'biology' | 'stage'>) {
  for (let i = maturitySlots.length - 1; i >= 0; i--) {
    if (biology[maturitySlots[i]] != null) return i / (maturitySlots.length - 1);
  }
  return stage >= 10 ? 1 : 0;
}
