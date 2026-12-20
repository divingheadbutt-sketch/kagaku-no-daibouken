import { describe, expect, it } from 'vitest';
import { dex, dexGraph, type DexMolecule } from '../src/lib/chem/dex';
import { analyze, composition, sameMolecule } from '../src/lib/chem/graph';
import { addAtom, emptyMolecule, LAB_ATOMS, setBond, type Molecule } from '../src/lib/chem/molecule';
import { parseRuby } from '../src/lib/ruby';

/** Element counts of a textbook formula such as CH3COOH or CO(NH2)2. */
function formulaCounts(formula: string): Record<string, number> {
  const stack: Record<string, number>[] = [{}];
  const re = /([A-Z][a-z]?)(\d*)|(\()|\)(\d*)/g;
  for (const m of formula.matchAll(re)) {
    if (m[1]) {
      const top = stack[stack.length - 1];
      top[m[1]] = (top[m[1]] ?? 0) + Number(m[2] || 1);
    } else if (m[3]) stack.push({});
    else {
      const inner = stack.pop()!;
      const k = Number(m[4] || 1);
      const top = stack[stack.length - 1];
      for (const [s, n] of Object.entries(inner)) top[s] = (top[s] ?? 0) + n * k;
    }
  }
  return stack[0];
}

/** Rebuild a dex molecule bond by bond through the rule engine (as a child would in the lab). */
function rebuild(m: DexMolecule): Molecule {
  let mol = emptyMolecule();
  const idMap = new Map<number, number>();
  for (const a of m.atoms) {
    const r = addAtom(mol, a.symbol);
    mol = r.molecule;
    idMap.set(a.id, r.id);
  }
  for (const b of m.bonds) mol = setBond(mol, idMap.get(b.a)!, idMap.get(b.b)!, b.order);
  return mol;
}

const labSymbols = new Set(LAB_ATOMS.map((a) => a.symbol));

describe('molecule dex data', () => {
  it('has 30-50 molecules with unique ids', () => {
    expect(dex.length).toBeGreaterThanOrEqual(30);
    expect(dex.length).toBeLessThanOrEqual(50);
    expect(new Set(dex.map((m) => m.id)).size).toBe(dex.length);
  });

  it('has a textbook formula that matches the atoms from PubChem', () => {
    for (const m of dex) expect(composition(dexGraph(m)), m.id).toEqual(formulaCounts(m.formula));
  });

  it('can build every buildable molecule in the lab, following the bonding rules', () => {
    for (const m of dex.filter((x) => x.buildable)) {
      for (const a of m.atoms) expect(labSymbols.has(a.symbol), `${m.id}: ${a.symbol}`).toBe(true);
      expect(Object.keys(m.charges), m.id).toHaveLength(0);
      const built = rebuild(m);
      expect(analyze(built).complete, m.id).toBe(true);
      expect(sameMolecule(built, dexGraph(m)), m.id).toBe(true);
    }
  });

  it('really cannot build the molecules marked not buildable', () => {
    for (const m of dex.filter((x) => !x.buildable)) {
      expect(m.reason, m.id).not.toBeNull();
      let ok = true;
      try {
        ok = analyze(rebuild(m)).complete;
      } catch {
        ok = false;
      }
      // NO2 has an odd electron: the hand rule still balances on paper, so it is excluded by data
      if (m.reason !== 'odd') expect(ok, m.id).toBe(false);
    }
  });

  it('has no two entries with the same structure', () => {
    for (let i = 0; i < dex.length; i++)
      for (let j = i + 1; j < dex.length; j++)
        expect(sameMolecule(dexGraph(dex[i]), dexGraph(dex[j])), `${dex[i].id} / ${dex[j].id}`).toBe(false);
  });

  it('states bond angles that agree with the PubChem 3D structure', () => {
    // PubChem's computed conformers are rougher for O3 and SO2; the stated values are experimental.
    const loose = new Set(['ozone', 'sulfur-dioxide']);
    for (const m of dex.filter((x) => x.angle)) {
      const tol = loose.has(m.id) ? 7 : 3;
      expect(Math.abs(m.angle!.deg - m.angle!.measured), m.id).toBeLessThanOrEqual(tol);
    }
  });

  it('has well-formed ruby in every text and a hazard note for known dangerous ones', () => {
    for (const m of dex) {
      for (const s of [m.name, m.text.easy, m.text.deep, m.text.hazard ?? '', m.shape ?? '']) {
        const leftovers = parseRuby(s).filter((p): p is string => typeof p === 'string').join('');
        expect(leftovers, m.id).not.toMatch(/[{}|]/);
      }
    }
    for (const id of ['chlorine', 'hydrogen-cyanide', 'carbon-monoxide', 'methanol', 'benzene'])
      expect(dex.find((m) => m.id === id)!.text.hazard, id).toBeTruthy();
  });
});
