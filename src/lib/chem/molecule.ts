// Molecule graph and the bonding rules ("法則判定"). Pure functions: no UI, no storage.
// The lab UI asks proposeBond() before every change and shows the returned reason.

import labData from '../../data/lab-atoms.json';

export type BondOrder = 1 | 2 | 3;
export interface Atom {
  id: number;
  symbol: string;
}
export interface Bond {
  a: number;
  b: number;
  order: BondOrder;
}
export interface Molecule {
  atoms: Atom[];
  bonds: Bond[];
}

export type AtomKind = 'covalent' | 'noble' | 'metal';
export interface LabAtom {
  symbol: string;
  kind: AtomKind;
  valence: number;
  expanded?: number[];
}

export const LAB_ATOMS: LabAtom[] = labData.atoms as LabAtom[];
const LAB = new Map(LAB_ATOMS.map((a) => [a.symbol, a]));

export function labAtom(symbol: string): LabAtom {
  const a = LAB.get(symbol);
  if (!a) throw new Error(`not a lab atom: ${symbol}`);
  return a;
}

/** Why a bond cannot be made. Turned into words by messages.ts. */
export type Refusal =
  | { kind: 'self' }
  | { kind: 'noble'; symbol: string }
  | { kind: 'ionic'; metal: string; nonmetal: string }
  | { kind: 'metallic'; a: string; b: string }
  | { kind: 'full'; symbol: string; valence: number; used: number }
  | { kind: 'expanded'; symbol: string; valence: number };

export type Verdict = { ok: true } | { ok: false; refusal: Refusal };

export const emptyMolecule = (): Molecule => ({ atoms: [], bonds: [] });

const atomById = (m: Molecule, id: number) => {
  const a = m.atoms.find((x) => x.id === id);
  if (!a) throw new Error(`no atom ${id}`);
  return a;
};

export const findBond = (m: Molecule, a: number, b: number) =>
  m.bonds.find((x) => (x.a === a && x.b === b) || (x.a === b && x.b === a));

/** Hands already in use (sum of bond orders). */
export const usedHands = (m: Molecule, id: number) =>
  m.bonds.filter((b) => b.a === id || b.b === id).reduce((s, b) => s + b.order, 0);

export const freeHands = (m: Molecule, id: number) => labAtom(atomById(m, id).symbol).valence - usedHands(m, id);

/**
 * Can atoms a and b be joined with a bond of the given order?
 * If they are already bonded this asks about changing the order (lowering is always fine).
 */
export function proposeBond(m: Molecule, a: number, b: number, order: BondOrder): Verdict {
  if (a === b) return refuse({ kind: 'self' });
  const A = atomById(m, a);
  const B = atomById(m, b);
  const la = labAtom(A.symbol);
  const lb = labAtom(B.symbol);

  if (la.kind === 'noble') return refuse({ kind: 'noble', symbol: A.symbol });
  if (lb.kind === 'noble') return refuse({ kind: 'noble', symbol: B.symbol });
  if (la.kind === 'metal' && lb.kind === 'metal') return refuse({ kind: 'metallic', a: A.symbol, b: B.symbol });
  if (la.kind === 'metal') return refuse({ kind: 'ionic', metal: A.symbol, nonmetal: B.symbol });
  if (lb.kind === 'metal') return refuse({ kind: 'ionic', metal: B.symbol, nonmetal: A.symbol });

  const existing = findBond(m, a, b);
  const delta = order - (existing?.order ?? 0);
  if (delta <= 0) return { ok: true };

  for (const [atom, lab] of [
    [A, la],
    [B, lb],
  ] as const) {
    const used = usedHands(m, atom.id);
    if (used + delta > lab.valence) {
      if (lab.expanded?.some((v) => v >= used + delta)) {
        return refuse({ kind: 'expanded', symbol: atom.symbol, valence: lab.valence });
      }
      return refuse({ kind: 'full', symbol: atom.symbol, valence: lab.valence, used });
    }
  }
  return { ok: true };
}

const refuse = (refusal: Refusal): Verdict => ({ ok: false, refusal });

/* ---------- editing (each returns a new molecule; callers check proposeBond first) ---------- */

export function addAtom(m: Molecule, symbol: string): { molecule: Molecule; id: number } {
  labAtom(symbol); // throws for unknown symbols
  const id = m.atoms.reduce((max, a) => Math.max(max, a.id), 0) + 1;
  return { molecule: { atoms: [...m.atoms, { id, symbol }], bonds: m.bonds }, id };
}

export function removeAtom(m: Molecule, id: number): Molecule {
  return {
    atoms: m.atoms.filter((a) => a.id !== id),
    bonds: m.bonds.filter((b) => b.a !== id && b.b !== id),
  };
}

/** Sets the bond order (creating the bond if needed). Throws if the rules forbid it. */
export function setBond(m: Molecule, a: number, b: number, order: BondOrder): Molecule {
  const v = proposeBond(m, a, b, order);
  if (!v.ok) throw new Error(`bond refused: ${v.refusal.kind}`);
  const others = m.bonds.filter((x) => x !== findBond(m, a, b));
  return { atoms: m.atoms, bonds: [...others, { a, b, order }] };
}

export function removeBond(m: Molecule, a: number, b: number): Molecule {
  const bond = findBond(m, a, b);
  return { atoms: m.atoms, bonds: m.bonds.filter((x) => x !== bond) };
}

/** Next order when the child taps a bond: 1 → 2 → 3 → 1, skipping orders the rules forbid. */
export function cycleOrder(m: Molecule, a: number, b: number): { order: BondOrder } | { refusal: Refusal } {
  const current = findBond(m, a, b)?.order ?? 0;
  if (current === 0) return { order: 1 };
  for (const next of [2, 3] as const) {
    if (next <= current) continue;
    const v = proposeBond(m, a, b, next);
    if (v.ok) return { order: next };
    return current === 1 ? { refusal: v.refusal } : { order: 1 };
  }
  return { order: 1 };
}
