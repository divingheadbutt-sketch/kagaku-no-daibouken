// Atom colours for models. CPK convention as used in school model kits:
// PubChem's CPK palette (Jmol) except carbon, which kits and textbooks show as black.
import type { Element } from '../../data/types';

const KIT_OVERRIDE: Record<string, string> = { C: '#2b2b2b' };

export const kitColor = (e: Element) => KIT_OVERRIDE[e.symbol] ?? e.cpk ?? '#c0c0c0';

/** Ink colour that reads on top of the given fill. */
export function inkOn(hex: string): string {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return lum > 150 ? '#1b2531' : '#ffffff';
}
