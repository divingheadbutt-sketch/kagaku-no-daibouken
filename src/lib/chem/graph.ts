// Graph questions about a molecule: is it finished, what is its formula, is it the same as a dex entry?

import { freeHands, labAtom, type Molecule } from './molecule';

export interface OpenAtom {
  id: number;
  symbol: string;
  free: number;
}

export interface Analysis {
  atomCount: number;
  bondCount: number;
  /** Number of separate pieces on the board. */
  pieces: number;
  /** Atoms that still have free hands. */
  open: OpenAtom[];
  totalFree: number;
  /** Atoms that can never join a molecule (metals, noble gases) when other atoms are present. */
  loners: string[];
  /** One connected piece, at least one bond, no free hands. */
  complete: boolean;
  /** Bonds whose two atoms both still have a free hand: tapping them raises the bond order. */
  upgradable: { a: number; b: number; order: number }[];
}

export function pieces(m: Molecule): number[][] {
  const adj = new Map<number, number[]>(m.atoms.map((a) => [a.id, []]));
  for (const b of m.bonds) {
    adj.get(b.a)!.push(b.b);
    adj.get(b.b)!.push(b.a);
  }
  const seen = new Set<number>();
  const out: number[][] = [];
  for (const a of m.atoms) {
    if (seen.has(a.id)) continue;
    const stack = [a.id];
    const piece: number[] = [];
    seen.add(a.id);
    while (stack.length) {
      const id = stack.pop()!;
      piece.push(id);
      for (const n of adj.get(id)!) if (!seen.has(n)) (seen.add(n), stack.push(n));
    }
    out.push(piece);
  }
  return out;
}

export function analyze(m: Molecule): Analysis {
  const open = m.atoms
    .map((a) => ({ id: a.id, symbol: a.symbol, free: freeHands(m, a.id) }))
    .filter((a) => a.free > 0);
  const p = pieces(m).length;
  const loners =
    m.atoms.length > 1 ? m.atoms.filter((a) => labAtom(a.symbol).kind !== 'covalent').map((a) => a.symbol) : [];
  return {
    atomCount: m.atoms.length,
    bondCount: m.bonds.length,
    pieces: p,
    open,
    totalFree: open.reduce((s, a) => s + a.free, 0),
    loners,
    complete: m.atoms.length >= 2 && m.bonds.length > 0 && p === 1 && open.length === 0,
    upgradable: m.bonds
      .filter((b) => b.order < 3 && freeHands(m, b.a) > 0 && freeHands(m, b.b) > 0)
      .map((b) => ({ a: b.a, b: b.b, order: b.order })),
  };
}

/** Element counts, e.g. { C: 2, H: 6, O: 1 }. */
export function composition(m: Molecule): Record<string, number> {
  const c: Record<string, number> = {};
  for (const a of m.atoms) c[a.symbol] = (c[a.symbol] ?? 0) + 1;
  return c;
}

/** Hill-order formula (C, H, then alphabetical; alphabetical when there is no carbon). */
export function hillFormula(m: Molecule): string {
  const c = composition(m);
  const keys = Object.keys(c).sort();
  const order = c.C ? ['C', ...(c.H ? ['H'] : []), ...keys.filter((k) => k !== 'C' && k !== 'H')] : keys;
  return order.map((k) => k + (c[k] > 1 ? c[k] : '')).join('');
}

/* ---------- same-molecule test (graph isomorphism with element and bond-order labels) ---------- */

interface Graph {
  ids: number[];
  label: Map<number, string>;
  nbr: Map<number, Map<number, number>>; // neighbour id -> bond order
}

function toGraph(m: Molecule): Graph {
  const nbr = new Map<number, Map<number, number>>(m.atoms.map((a) => [a.id, new Map()]));
  for (const b of m.bonds) {
    nbr.get(b.a)!.set(b.b, b.order);
    nbr.get(b.b)!.set(b.a, b.order);
  }
  return { ids: m.atoms.map((a) => a.id), label: new Map(m.atoms.map((a) => [a.id, a.symbol])), nbr };
}

/**
 * Weisfeiler–Lehman colour refinement on two graphs at once: atoms that could map onto each
 * other end up with the same colour. Colours are renumbered every round through a shared
 * palette so labels stay short (nesting them would grow exponentially on big molecules).
 */
function refinePair(gx: Graph, gy: Graph): [Map<number, number>, Map<number, number>] {
  const palette = new Map<string, number>();
  const id = (key: string) => {
    let c = palette.get(key);
    if (c === undefined) palette.set(key, (c = palette.size));
    return c;
  };
  let cx = new Map(gx.ids.map((a) => [a, id(gx.label.get(a)!)]));
  let cy = new Map(gy.ids.map((a) => [a, id(gy.label.get(a)!)]));
  const step = (g: Graph, c: Map<number, number>) => {
    const next = new Map<number, number>();
    for (const a of g.ids) {
      const around = [...g.nbr.get(a)!].map(([n, o]) => `${o}:${c.get(n)}`).sort();
      next.set(a, id(`${c.get(a)}(${around.join(',')})`));
    }
    return next;
  };
  const classes = (c: Map<number, number>) => new Set(c.values()).size;
  for (let r = 0; r < gx.ids.length; r++) {
    const before = classes(cx) + classes(cy);
    cx = step(gx, cx);
    cy = step(gy, cy);
    if (classes(cx) + classes(cy) === before) break; // stable
  }
  return [cx, cy];
}

export function sameMolecule(x: Molecule, y: Molecule): boolean {
  if (x.atoms.length !== y.atoms.length || x.bonds.length !== y.bonds.length) return false;
  const gx = toGraph(x);
  const gy = toGraph(y);
  const [cx, cy] = refinePair(gx, gy);
  const hist = (c: Map<number, number>) => [...c.values()].sort((a, b) => a - b).join(',');
  if (hist(cx) !== hist(cy)) return false;

  // Colour refinement can miss some cases; confirm with a backtracking match restricted by colour.
  const map = new Map<number, number>();
  const used = new Set<number>();
  const order = [...gx.ids];
  const tryMap = (i: number): boolean => {
    if (i === order.length) return true;
    const u = order[i];
    for (const v of gy.ids) {
      if (used.has(v) || cx.get(u) !== cy.get(v)) continue;
      let fits = true;
      for (const [un, o] of gx.nbr.get(u)!) {
        const vn = map.get(un);
        if (vn !== undefined && gy.nbr.get(v)!.get(vn) !== o) {
          fits = false;
          break;
        }
      }
      if (!fits) continue;
      map.set(u, v);
      used.add(v);
      if (tryMap(i + 1)) return true;
      map.delete(u);
      used.delete(v);
    }
    return false;
  };
  return tryMap(0);
}

export function findMatch<T extends { graph: Molecule }>(m: Molecule, entries: T[]): T | undefined {
  return entries.find((e) => sameMolecule(m, e.graph));
}
