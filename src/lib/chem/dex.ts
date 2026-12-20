// The molecule dex (分子図鑑) data and helpers.
import raw from '../../data/molecules.json';
import type { BondOrder, Molecule } from './molecule';
import { findMatch } from './graph';

export type NotBuildableReason = 'coordinate' | 'charge' | 'expanded' | 'odd';

export interface DexAtom {
  id: number;
  symbol: string;
  x: number;
  y: number;
  z: number;
}

export interface DexMolecule {
  id: string;
  cid: number;
  name: string;
  formula: string;
  shape: string | null;
  angle: { atoms: string[]; deg: number; measured: number } | null;
  buildable: boolean;
  reason: NotBuildableReason | null;
  coords: '3d' | '2d';
  atoms: DexAtom[];
  bonds: { a: number; b: number; order: BondOrder }[];
  charges: Record<string, number>;
  text: { status: string; easy: string; deep: string; hazard: string | null };
}

export const dex = raw as DexMolecule[];

export const dexGraph = (m: DexMolecule): Molecule => ({
  atoms: m.atoms.map((a) => ({ id: a.id, symbol: a.symbol })),
  bonds: m.bonds,
});

const graphs = dex.map((m) => ({ entry: m, graph: dexGraph(m) }));

/** The dex entry with exactly this structure, if any. */
export const findInDex = (m: Molecule): DexMolecule | undefined => findMatch(m, graphs)?.entry;

export const NOT_BUILDABLE_TEXT: Record<NotBuildableReason, string> = {
  coordinate:
    '1つの{原子|げんし}が{電子|でんし}のペアを{一方的|いっぽうてき}に{貸|か}すつながり{方|かた}（{配位結合|はいいけつごう}）をしているので、{手|て}のルールでは{組|く}み{立|た}てられない。',
  charge:
    '{原子|げんし}が＋や−の{電気|でんき}をおびる{特別|とくべつ}なつながり{方|かた}をしているので、{手|て}のルールでは{組|く}み{立|た}てられない。',
  expanded: '{硫黄|いおう}が{手|て}を{増|ふ}やしてつながっているので、ふつうの{手|て}の{数|かず}では{組|く}み{立|た}てられない。',
  odd: '{電子|でんし}が1{個|こ}だけペアになれずに{余|あま}っている{分子|ぶんし}なので、{手|て}のルールでは{組|く}み{立|た}てられない。',
};

/** Formula with subscript digits for display: H2O → H₂O. */
export const prettyFormula = (f: string) => f.replace(/\d/g, (d) => '₀₁₂₃₄₅₆₇₈₉'[Number(d)]);
