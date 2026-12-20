// The chain shown on the atom screen: outer electrons → hands (valence) → ion tendency.
// Everything is derived from the shell counts in elements.json, so it stays consistent with the data.

import type { Element } from '../../data/types';

export const SHELL_NAMES = ['K', 'L', 'M', 'N', 'O', 'P', 'Q'];

export type Hands =
  | { kind: 'covalent'; count: number }
  | { kind: 'noble' }
  | { kind: 'metal' };

export type IonTendency =
  | { kind: 'lose'; n: number; ion: string }
  | { kind: 'gain'; n: number; ion: string }
  | { kind: 'noble' }
  | { kind: 'hard' };

export const outerShell = (e: Element) => ({
  name: SHELL_NAMES[e.shells.length - 1],
  count: e.shells[e.shells.length - 1],
});

export const neutrons = (e: Element) => (e.massNumber === null ? null : e.massNumber - e.z);

export function hands(e: Element): Hands {
  if (e.category === 'noble-gas') return { kind: 'noble' };
  if (e.isMetal) return { kind: 'metal' };
  const outer = outerShell(e).count;
  if (e.symbol === 'H') return { kind: 'covalent', count: 1 };
  // nonmetals with 4+ outer electrons fill up to 8; boron (3) shares all three
  return { kind: 'covalent', count: outer >= 4 ? 8 - outer : outer };
}

const SUP: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '+': '⁺', '-': '⁻' };
export const ionLabel = (symbol: string, charge: number) => {
  const sign = charge > 0 ? '+' : '-';
  const mag = Math.abs(charge);
  return symbol + [...(mag > 1 ? `${mag}${sign}` : sign)].map((c) => SUP[c]).join('');
};

export function ionTendency(e: Element): IonTendency {
  if (e.category === 'noble-gas') return { kind: 'noble' };
  const outer = outerShell(e).count;
  if (e.symbol === 'H') return { kind: 'lose', n: 1, ion: ionLabel('H', 1) };
  if (e.isMetal && outer <= 3) return { kind: 'lose', n: outer, ion: ionLabel(e.symbol, outer) };
  if (!e.isMetal && outer >= 6) return { kind: 'gain', n: 8 - outer, ion: ionLabel(e.symbol, -(8 - outer)) };
  return { kind: 'hard' };
}
