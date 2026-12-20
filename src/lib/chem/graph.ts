// Graph questions about a molecule: is it finished, what is its formula, is it the same as a dex entry?

import { freeHands, labAtom, type Molecule } from './molecule';

export interface OpenAtom {
  id: number;
  symbol: string;
  free: number;
}

export interface Analysis {
  atomCount: number;
  /** Number of separate pieces on the board. */
  pieces: number;
  /** Atoms that still have free hands. */
  open: OpenAtom[];
  totalFree: number;
  /** Atoms that can never join a molecule (metals, noble gases) when other atoms are present. */
  loners: string[];
  /** One connected piece, at least one bond, no free hands. */
  complete: boolean;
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
    pieces: p,
    open,
    totalFree: open.reduce((s, a) => s + a.free, 0),
    loners,
    complete: m.atoms.length >= 2 && m.bonds.length > 0 && p === 1 && open.length === 0,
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

/** Weisfeiler–Lehman colour refinement: atoms that could map onto each other share a colour. */
function refine(g: Graph, rounds: number): Map<number, string> {
  let color = new Map(g.ids.map((id) => [id, g.label.get(id)!]));
  for (let r = 0; r < rounds; r++) {
    const next = new Map<number, string>();
    for (const id of g.ids) {
      const around = [...g.nbr.get(id)!].map(([n, o]) => `${o}${color.get(n)}`).sort();
      next.set(id, `${color.get(id)}(${around.join(',')})`);
    }
    color = next;
  }
  return color;
}

export function sameMolecule(x: Molecule, y: Molecule): boolean {
  if (x.atoms.length !== y.atoms.length || x.bonds.length !== y.bonds.length) return false;
  const gx = toGraph(x);
  const gy = toGraph(y);
  const rounds = x.atoms.length;
  const cx = refine(gx, rounds);
  const cy = refine(gy, rounds);
  const hist = (c: Map<number, string>) => [...c.values()].sort().join('|');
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
