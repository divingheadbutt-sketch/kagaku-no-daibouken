// Shapes of the data files. Kept separate from UI code so stages 2-3 can extend them
// (reactions, ions) without touching screens.

export type Category =
  | 'alkali'
  | 'alkaline-earth'
  | 'transition'
  | 'post-transition'
  | 'lanthanide'
  | 'actinide'
  | 'metalloid'
  | 'nonmetal'
  | 'halogen'
  | 'noble-gas';

export type ReviewStatus = 'draft' | 'reviewed';

/** Two-layer explanation. Strings may contain {漢字|よみ} ruby markup. */
export interface ElementText {
  status: ReviewStatus;
  use: string;
  easy: string;
  deep: string;
  hazard: string | null;
}

export interface Element {
  z: number;
  symbol: string;
  nameJa: string;
  reading: string | null;
  nameEn: string;
  /** Kept as the source string so significant figures are not lost. */
  atomicWeight: string;
  category: Category;
  isMetal: boolean;
  period: number;
  /** null for the f-block (lanthanides/actinides). */
  group: number | null;
  /** Display grid cell; rows 9-10 hold the f-block. */
  row: number;
  col: number;
  cpk: string | null;
  electronConfig: string;
  /** Electrons per shell: index 0 = K, 1 = L, 2 = M ... */
  shells: number[];
  /** Mass number of the most abundant natural isotope (Z 1-20 only). neutrons = massNumber - z */
  massNumber: number | null;
  electronegativity: number | null;
  state: 'gas' | 'liquid' | 'solid' | null;
  meltingK: number | null;
  boilingK: number | null;
  yearDiscovered: string;
  text: ElementText | null;
}
