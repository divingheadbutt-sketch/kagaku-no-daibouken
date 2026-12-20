import { describe, expect, it } from 'vitest';
import raw from '../src/data/elements.json';
import type { Element } from '../src/data/types';
import { hands, ionLabel, ionTendency, neutrons, outerShell } from '../src/lib/chem/atom';
import { LAB_ATOMS } from '../src/lib/chem/molecule';

const elements = raw as Element[];
const el = (s: string) => elements.find((e) => e.symbol === s)!;

describe('atom structure', () => {
  it('counts neutrons from the most common isotope', () => {
    expect(neutrons(el('H'))).toBe(0);
    expect(neutrons(el('C'))).toBe(6);
    expect(neutrons(el('Cl'))).toBe(18);
    expect(neutrons(el('Ar'))).toBe(22);
  });

  it('finds the outer shell', () => {
    expect(outerShell(el('O'))).toEqual({ name: 'L', count: 6 });
    expect(outerShell(el('Na'))).toEqual({ name: 'M', count: 1 });
    expect(outerShell(el('Ca'))).toEqual({ name: 'N', count: 2 });
  });

  it('derives the same hands as the lab for every lab atom', () => {
    for (const a of LAB_ATOMS) {
      const h = hands(el(a.symbol));
      if (a.kind === 'covalent') expect(h, a.symbol).toEqual({ kind: 'covalent', count: a.valence });
      else expect(h.kind, a.symbol).toBe(a.kind);
    }
  });

  it('gives boron three hands', () => {
    expect(hands(el('B'))).toEqual({ kind: 'covalent', count: 3 });
  });

  it('predicts textbook ions', () => {
    expect(ionTendency(el('Na'))).toEqual({ kind: 'lose', n: 1, ion: 'Na⁺' });
    expect(ionTendency(el('Mg'))).toEqual({ kind: 'lose', n: 2, ion: 'Mg²⁺' });
    expect(ionTendency(el('Al'))).toEqual({ kind: 'lose', n: 3, ion: 'Al³⁺' });
    expect(ionTendency(el('O'))).toEqual({ kind: 'gain', n: 2, ion: 'O²⁻' });
    expect(ionTendency(el('Cl'))).toEqual({ kind: 'gain', n: 1, ion: 'Cl⁻' });
    expect(ionTendency(el('H'))).toEqual({ kind: 'lose', n: 1, ion: 'H⁺' });
    expect(ionTendency(el('C')).kind).toBe('hard');
    expect(ionTendency(el('Ne')).kind).toBe('noble');
  });

  it('formats ion charges with superscripts', () => {
    expect(ionLabel('S', -2)).toBe('S²⁻');
    expect(ionLabel('K', 1)).toBe('K⁺');
  });
});
