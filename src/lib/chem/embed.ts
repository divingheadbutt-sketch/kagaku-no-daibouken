// Rough 3D shape for molecules that are not in the dex (no PubChem coordinates).
// VSEPR idea: around each atom, bonds and lone pairs push apart → ideal angle from the steric number.
// The result is labelled 「おおよその目安」 in the UI.

import raw from '../../data/elements.json';
import type { Element } from '../../data/types';
import { usedHands, type Molecule } from './molecule';

const elements = raw as Element[];
const outerOf = (symbol: string) => {
  const e = elements.find((x) => x.symbol === symbol)!;
  return e.shells[e.shells.length - 1];
};

export interface Point3 {
  id: number;
  x: number;
  y: number;
  z: number;
}

const IDEAL: Record<number, number> = { 1: 180, 2: 180, 3: 120, 4: 109.47 };

/** Ideal angle (degrees) between bonds around an atom. */
export function idealAngle(m: Molecule, id: number): number {
  const sym = m.atoms.find((a) => a.id === id)!.symbol;
  const neighbours = m.bonds.filter((b) => b.a === id || b.b === id).length;
  const lonePairs = sym === 'H' ? 0 : Math.max(0, Math.floor((outerOf(sym) - usedHands(m, id)) / 2));
  return IDEAL[Math.min(4, neighbours + lonePairs)] ?? 109.47;
}

/** Deterministic pseudo-random numbers so the same molecule always gets the same shape. */
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296 - 0.5;
  };
}

export function embed3d(m: Molecule): Point3[] {
  const n = m.atoms.length;
  const idx = new Map(m.atoms.map((a, i) => [a.id, i]));
  const bondLen = (a: number, b: number) =>
    m.atoms[a].symbol === 'H' || m.atoms[b].symbol === 'H' ? 1.05 : 1.45;

  // target distances: bonds, and the 1-3 pairs across each centre atom
  const target: { i: number; j: number; d: number; w: number }[] = [];
  const nbrs: number[][] = Array.from({ length: n }, () => []);
  for (const b of m.bonds) {
    const i = idx.get(b.a)!;
    const j = idx.get(b.b)!;
    nbrs[i].push(j);
    nbrs[j].push(i);
    target.push({ i, j, d: bondLen(i, j), w: 4 });
  }
  for (let c = 0; c < n; c++) {
    const theta = (idealAngle(m, m.atoms[c].id) * Math.PI) / 180;
    const ns = nbrs[c];
    for (let p = 0; p < ns.length; p++)
      for (let q = p + 1; q < ns.length; q++) {
        const a = bondLen(c, ns[p]);
        const b = bondLen(c, ns[q]);
        target.push({ i: ns[p], j: ns[q], d: Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(theta)), w: 1 });
      }
  }
  const constrained = new Set(target.map((t) => `${Math.min(t.i, t.j)},${Math.max(t.i, t.j)}`));

  const rand = rng(n * 7919 + m.bonds.length);
  const pos = Array.from({ length: n }, () => [rand() * 3, rand() * 3, rand() * 3]);

  for (let iter = 0; iter < 1500; iter++) {
    const step = 0.05 * (1 - iter / 1500) + 0.005;
    const grad = Array.from({ length: n }, () => [0, 0, 0]);
    const pull = (i: number, j: number, d: number, w: number, repelOnly: boolean) => {
      const v = [pos[j][0] - pos[i][0], pos[j][1] - pos[i][1], pos[j][2] - pos[i][2]];
      const len = Math.hypot(v[0], v[1], v[2]) || 1e-6;
      const diff = len - d;
      if (repelOnly && diff > 0) return;
      for (let k = 0; k < 3; k++) {
        const g = (w * diff * v[k]) / len;
        grad[i][k] += g;
        grad[j][k] -= g;
      }
    };
    for (const t of target) pull(t.i, t.j, t.d, t.w, false);
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) if (!constrained.has(`${i},${j}`)) pull(i, j, 2.6, 0.3, true);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) pos[i][k] += step * grad[i][k];
  }

  const c = [0, 1, 2].map((k) => pos.reduce((s, p) => s + p[k], 0) / Math.max(1, n));
  return m.atoms.map((a, i) => ({ id: a.id, x: pos[i][0] - c[0], y: pos[i][1] - c[1], z: pos[i][2] - c[2] }));
}
