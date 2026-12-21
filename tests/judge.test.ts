import { describe, expect, it } from 'vitest';
import {
  addAtom,
  cycleOrder,
  emptyMolecule,
  LAB_ATOMS,
  proposeBond,
  removeAtom,
  setBond,
  type BondOrder,
  type Molecule,
} from '../src/lib/chem/molecule';
import { analyze, hillFormula, sameMolecule } from '../src/lib/chem/graph';
import { hon, refusalMessage, statusMessage } from '../src/lib/chem/messages';
import { parseRuby } from '../src/lib/ruby';
import raw from '../src/data/elements.json';
import type { Element } from '../src/data/types';

/** Build a molecule from symbols and [i, j, order] bonds (indexes into the symbol list). */
function build(symbols: string[], bonds: [number, number, BondOrder?][]): Molecule {
  let m = emptyMolecule();
  const ids: number[] = [];
  for (const s of symbols) {
    const r = addAtom(m, s);
    m = r.molecule;
    ids.push(r.id);
  }
  for (const [i, j, o] of bonds) m = setBond(m, ids[i], ids[j], o ?? 1);
  return m;
}

const ids = (m: Molecule) => m.atoms.map((a) => a.id);

describe('valence (手の数)', () => {
  it('lets oxygen take two hydrogens', () => {
    const m = build(['O', 'H', 'H'], [
      [0, 1],
      [0, 2],
    ]);
    expect(analyze(m).complete).toBe(true);
  });

  it('refuses a third hydrogen on oxygen, with the reason', () => {
    const water = build(['O', 'H', 'H'], [
      [0, 1],
      [0, 2],
    ]);
    const { molecule: m, id: h3 } = addAtom(water, 'H');
    const v = proposeBond(m, ids(m)[0], h3, 1);
    expect(v).toEqual({ ok: false, refusal: { kind: 'full', symbol: 'O', valence: 2, used: 2 } });
    if (!v.ok) {
      const msg = refusalMessage(v.refusal);
      expect(msg.text).toContain('{酸素|さんそ}');
      expect(msg.text).toContain('2{本|ほん}');
      expect(msg.why).toContain('L{殻|かく}');
    }
  });

  it('throws if code tries to force a forbidden bond', () => {
    const m = build(['O', 'H', 'H', 'H'], [
      [0, 1],
      [0, 2],
    ]);
    expect(() => setBond(m, ids(m)[0], ids(m)[3], 1)).toThrow();
  });

  it('counts a double bond as two hands', () => {
    const co2 = build(['C', 'O', 'O'], [
      [0, 1, 2],
      [0, 2, 2],
    ]);
    expect(analyze(co2).complete).toBe(true);
    const { molecule: m, id: h } = addAtom(co2, 'H');
    expect(proposeBond(m, ids(m)[0], h, 1).ok).toBe(false);
  });

  it('allows a triple bond for nitrogen (N≡N) but not a double bond on hydrogen', () => {
    expect(analyze(build(['N', 'N'], [[0, 1, 3]])).complete).toBe(true);
    const m = build(['H', 'H'], []);
    const v = proposeBond(m, ids(m)[0], ids(m)[1], 2);
    expect(v.ok).toBe(false);
    if (!v.ok) expect(v.refusal).toMatchObject({ kind: 'full', symbol: 'H' });
  });

  it('checks only the extra hands when upgrading an existing bond', () => {
    const m = build(['C', 'O'], [[0, 1, 1]]);
    expect(proposeBond(m, ids(m)[0], ids(m)[1], 2).ok).toBe(true); // O goes 1 → 2
    expect(proposeBond(m, ids(m)[0], ids(m)[1], 3).ok).toBe(false); // O would need 3
  });

  it('always allows lowering a bond order', () => {
    const m = build(['C', 'O', 'O'], [
      [0, 1, 2],
      [0, 2, 2],
    ]);
    expect(proposeBond(m, ids(m)[0], ids(m)[1], 1).ok).toBe(true);
  });

  it('frees hands when an atom is removed', () => {
    const m = build(['O', 'H', 'H'], [
      [0, 1],
      [0, 2],
    ]);
    const after = removeAtom(m, ids(m)[2]);
    expect(analyze(after).open).toEqual([{ id: ids(m)[0], symbol: 'O', free: 1 }]);
  });
});

describe('special atoms', () => {
  it('refuses any bond to a noble gas and explains the full shell', () => {
    for (const noble of ['He', 'Ne', 'Ar']) {
      const m = build([noble, 'H'], []);
      const v = proposeBond(m, ids(m)[0], ids(m)[1], 1);
      expect(v).toEqual({ ok: false, refusal: { kind: 'noble', symbol: noble } });
      if (!v.ok) expect(refusalMessage(v.refusal).text).toContain('0{本|ほん}');
    }
  });

  it('explains metal + nonmetal as an ionic bond, not a molecule', () => {
    const m = build(['Na', 'Cl'], []);
    const v = proposeBond(m, ids(m)[0], ids(m)[1], 1);
    expect(v).toEqual({ ok: false, refusal: { kind: 'ionic', metal: 'Na', nonmetal: 'Cl' } });
    if (!v.ok) expect(refusalMessage(v.refusal).why).toContain('{分子|ぶんし}」とは{呼|よ}ばない');
  });

  it('names the metal correctly whichever end is dragged', () => {
    const m = build(['Cl', 'Na'], []);
    const v = proposeBond(m, ids(m)[0], ids(m)[1], 1);
    expect(v).toEqual({ ok: false, refusal: { kind: 'ionic', metal: 'Na', nonmetal: 'Cl' } });
  });

  it('explains metal + metal as metallic bonding', () => {
    const m = build(['Fe', 'Cu'], []);
    expect(proposeBond(m, ids(m)[0], ids(m)[1], 1)).toEqual({
      ok: false,
      refusal: { kind: 'metallic', a: 'Fe', b: 'Cu' },
    });
  });

  it('gives the "learn it in high school" note for sulfur past two hands', () => {
    const m = build(['S', 'H', 'H', 'H'], [
      [0, 1],
      [0, 2],
    ]);
    const v = proposeBond(m, ids(m)[0], ids(m)[3], 1);
    expect(v).toEqual({ ok: false, refusal: { kind: 'expanded', symbol: 'S', valence: 2 } });
    if (!v.ok) expect(refusalMessage(v.refusal).why).toContain('{高校|こうこう}');
  });

  it('refuses joining an atom to itself', () => {
    const m = build(['C'], []);
    expect(proposeBond(m, ids(m)[0], ids(m)[0], 1)).toEqual({ ok: false, refusal: { kind: 'self' } });
  });
});

describe('tapping a bond to change its order', () => {
  it('goes 1 → 2 → 3 → 1 when the atoms allow it', () => {
    let m = build(['N', 'N'], [[0, 1, 1]]);
    const [a, b] = ids(m);
    let r = cycleOrder(m, a, b);
    expect(r).toEqual({ order: 2 });
    m = setBond(m, a, b, 2);
    r = cycleOrder(m, a, b);
    expect(r).toEqual({ order: 3 });
    m = setBond(m, a, b, 3);
    expect(cycleOrder(m, a, b)).toEqual({ order: 1 });
  });

  it('explains why a single bond cannot become double', () => {
    const m = build(['C', 'H'], [[0, 1, 1]]);
    const r = cycleOrder(m, ids(m)[0], ids(m)[1]);
    expect(r).toMatchObject({ refusal: { kind: 'full', symbol: 'H' } });
  });

  it('drops back to single when a double cannot become triple', () => {
    const m = build(['C', 'O'], [[0, 1, 2]]);
    expect(cycleOrder(m, ids(m)[0], ids(m)[1])).toEqual({ order: 1 });
  });
});

describe('board status', () => {
  it('shows what is missing on an unfinished molecule', () => {
    const ch3 = build(['C', 'H', 'H', 'H'], [
      [0, 1],
      [0, 2],
      [0, 3],
    ]);
    const a = analyze(ch3);
    expect(a.complete).toBe(false);
    expect(a.totalFree).toBe(1);
    expect(statusMessage(a)?.text).toContain('{水素|すいそ}があと1つ{要|い}るね');
  });

  it('says to join the atoms, not to add hydrogen, while atoms are still apart', () => {
    const apart = build(['O', 'H', 'H'], []);
    const t = statusMessage(analyze(apart))!.text;
    expect(t).toContain('つながっていない');
    expect(t).not.toContain('{水素|すいそ}があと');
    const half = build(['O', 'H', 'H'], [[0, 1]]);
    expect(statusMessage(analyze(half))!.text).toContain('ばらばらのかたまりが2つ');
  });

  it('reads the 本 counter the way it is said (1ぽん, 3ぼん, 4ほん)', () => {
    expect(hon(1)).toBe('1{本|ぽん}');
    expect(hon(3)).toBe('3{本|ぼん}');
    expect(hon(4)).toBe('4{本|ほん}');
  });

  it('points at the bond to tap when both ends still have free hands (O-C-O on the way to CO2)', () => {
    const oco = build(['O', 'C', 'O'], [
      [1, 0],
      [1, 2],
    ]);
    const a = analyze(oco);
    expect(a.upgradable).toHaveLength(2);
    expect(a.upgradable.every((u) => u.order === 1)).toBe(true);
    const msg = statusMessage(a);
    expect(msg?.text).toContain('{二重結合|にじゅうけつごう}');
    expect(msg?.why).toBeTruthy();

    const hcn = build(['H', 'C', 'N'], [
      [0, 1],
      [1, 2, 2],
    ]);
    expect(statusMessage(analyze(hcn))?.text).toContain('{三重結合|さんじゅうけつごう}');
  });

  it('does not suggest a double bond when one end is already full', () => {
    const ch3 = build(['C', 'H', 'H', 'H'], [
      [0, 1],
      [0, 2],
      [0, 3],
    ]);
    expect(analyze(ch3).upgradable).toHaveLength(0);
  });

  it('is not complete with two separate pieces', () => {
    const twoWaters = build(['O', 'H', 'H', 'O', 'H', 'H'], [
      [0, 1],
      [0, 2],
      [3, 4],
      [3, 5],
    ]);
    const a = analyze(twoWaters);
    expect(a.complete).toBe(false);
    expect(a.pieces).toBe(2);
    expect(statusMessage(a)?.text).toContain('2つ');
  });

  it('does not count a lone atom as a molecule', () => {
    expect(analyze(build(['He'], [])).complete).toBe(false);
  });

  it('writes Hill-order formulas', () => {
    expect(hillFormula(build(['O', 'H', 'H'], [[0, 1], [0, 2]]))).toBe('H2O');
    expect(hillFormula(build(['O', 'C', 'H', 'H', 'H', 'H'], []))).toBe('CH4O');
  });
});

describe('matching against the dex', () => {
  const ethanol = build(['C', 'C', 'O', 'H', 'H', 'H', 'H', 'H', 'H'], [
    [0, 1],
    [1, 2],
    [2, 3],
    [0, 4],
    [0, 5],
    [0, 6],
    [1, 7],
    [1, 8],
  ]);
  const dimethylEther = build(['C', 'O', 'C', 'H', 'H', 'H', 'H', 'H', 'H'], [
    [0, 1],
    [1, 2],
    [0, 3],
    [0, 4],
    [0, 5],
    [2, 6],
    [2, 7],
    [2, 8],
  ]);

  it('treats the same molecule built in a different order as the same', () => {
    const waterA = build(['O', 'H', 'H'], [[0, 1], [0, 2]]);
    const waterB = build(['H', 'H', 'O'], [[2, 0], [1, 2]]);
    expect(sameMolecule(waterA, waterB)).toBe(true);
  });

  it('tells ethanol and dimethyl ether apart even though both are C2H6O', () => {
    expect(hillFormula(ethanol)).toBe(hillFormula(dimethylEther));
    expect(sameMolecule(ethanol, dimethylEther)).toBe(false);
    expect(sameMolecule(ethanol, ethanol)).toBe(true);
  });

  it('cares about bond order', () => {
    const single = build(['C', 'C'], [[0, 1, 1]]);
    const double = build(['C', 'C'], [[0, 1, 2]]);
    expect(sameMolecule(single, double)).toBe(false);
  });
});

describe('lab atom data agrees with electron shells', () => {
  const elements = raw as Element[];
  const el = (s: string) => elements.find((e) => e.symbol === s)!;

  it('has around 20 lab atoms including noble gases and metals', () => {
    expect(LAB_ATOMS.length).toBeGreaterThanOrEqual(18);
    expect(LAB_ATOMS.some((a) => a.kind === 'noble')).toBe(true);
    for (const s of ['H', 'C', 'N', 'O', 'Na', 'Cl', 'Fe', 'Cu']) expect(LAB_ATOMS.some((a) => a.symbol === s)).toBe(true);
  });

  it('gives each nonmetal the textbook valence: 8 − outer electrons (H: 2 − 1)', () => {
    for (const a of LAB_ATOMS.filter((x) => x.kind === 'covalent')) {
      const outer = el(a.symbol).shells.at(-1)!;
      const expected = a.symbol === 'H' ? 2 - outer : 8 - outer;
      expect(a.valence, a.symbol).toBe(expected);
    }
  });

  it('marks as noble exactly the atoms whose outer shell is full', () => {
    for (const a of LAB_ATOMS.filter((x) => x.kind === 'noble')) {
      expect(el(a.symbol).category).toBe('noble-gas');
    }
  });

  it('marks as metal exactly the atoms the element data calls metals', () => {
    for (const a of LAB_ATOMS) expect(a.kind === 'metal', a.symbol).toBe(el(a.symbol).isMetal);
  });
});

describe('message markup', () => {
  it('produces well-formed ruby markup for every refusal kind', () => {
    const samples = [
      refusalMessage({ kind: 'self' }),
      refusalMessage({ kind: 'noble', symbol: 'Ar' }),
      refusalMessage({ kind: 'ionic', metal: 'Ca', nonmetal: 'O' }),
      refusalMessage({ kind: 'metallic', a: 'Fe', b: 'Cu' }),
      refusalMessage({ kind: 'full', symbol: 'Cl', valence: 1, used: 1 }),
      refusalMessage({ kind: 'full', symbol: 'C', valence: 4, used: 3 }),
      refusalMessage({ kind: 'expanded', symbol: 'P', valence: 3 }),
    ];
    for (const m of samples) {
      for (const s of [m.text, m.why ?? '']) {
        const leftovers = parseRuby(s).filter((p): p is string => typeof p === 'string').join('');
        expect(leftovers).not.toMatch(/[{}|]/);
      }
    }
  });
});
