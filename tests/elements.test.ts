import { describe, expect, it } from 'vitest';
import raw from '../src/data/elements.json';
import type { Element } from '../src/data/types';
import { parseRuby } from '../src/lib/ruby';

const elements = raw as Element[];
const bySymbol = (s: string) => elements.find((e) => e.symbol === s)!;

describe('element data', () => {
  it('has all 118 elements in order with unique symbols', () => {
    expect(elements).toHaveLength(118);
    elements.forEach((e, i) => expect(e.z).toBe(i + 1));
    expect(new Set(elements.map((e) => e.symbol)).size).toBe(118);
  });

  it('places every element in its own grid cell', () => {
    const cells = new Set(elements.map((e) => `${e.row},${e.col}`));
    expect(cells.size).toBe(118);
  });

  it('puts well-known elements in the right group and period', () => {
    expect(bySymbol('C')).toMatchObject({ period: 2, group: 14 });
    expect(bySymbol('Cl')).toMatchObject({ period: 3, group: 17 });
    expect(bySymbol('Fe')).toMatchObject({ period: 4, group: 8 });
    expect(bySymbol('Au')).toMatchObject({ period: 6, group: 11 });
    expect(bySymbol('U')).toMatchObject({ period: 7, group: null });
  });

  it('has shell counts that add up to the atomic number', () => {
    for (const e of elements) expect(e.shells.reduce((a, b) => a + b, 0)).toBe(e.z);
  });

  it('matches textbook K/L/M shells for the first 20 elements', () => {
    expect(bySymbol('O').shells).toEqual([2, 6]);
    expect(bySymbol('Na').shells).toEqual([2, 8, 1]);
    expect(bySymbol('Ar').shells).toEqual([2, 8, 8]);
    expect(bySymbol('Ca').shells).toEqual([2, 8, 8, 2]);
  });

  it('has a most-abundant mass number for Z 1-20 that agrees with the rounded atomic weight', () => {
    for (const e of elements.filter((x) => x.z <= 20)) {
      expect(e.massNumber, e.symbol).toBe(Math.round(Number(e.atomicWeight)));
      expect(e.massNumber! - e.z, e.symbol).toBeGreaterThanOrEqual(0);
    }
    expect(bySymbol('Cl').massNumber).toBe(35);
    expect(bySymbol('Sc').massNumber).toBeNull();
  });

  it('marks noble gases as group 18', () => {
    for (const e of elements.filter((x) => x.category === 'noble-gas')) expect(e.group).toBe(18);
  });

  it('has a Japanese name for every element and readings only for kanji names', () => {
    for (const e of elements) {
      expect(e.nameJa.length).toBeGreaterThan(0);
      const hasKanji = /[\u4e00-\u9fff]/.test(e.nameJa);
      expect(Boolean(e.reading)).toBe(hasKanji);
    }
  });

  it('has well-formed ruby markup in every text', () => {
    for (const e of elements.filter((x) => x.text)) {
      const t = e.text!;
      for (const s of [t.use, t.easy, t.deep, t.hazard ?? '']) {
        // after parsing, no stray markup characters may remain in the plain-text parts
        const leftovers = parseRuby(s).filter((p): p is string => typeof p === 'string').join('');
        expect(leftovers).not.toMatch(/[{}|]/);
      }
    }
  });

  it('has a two-layer text for all 118 elements', () => {
    const missing = elements.filter((e) => !e.text || !e.text.use || !e.text.easy || !e.text.deep);
    expect(missing.map((e) => e.symbol)).toEqual([]);
  });

  it('gives every kanji a hiragana reading', () => {
    const bad: string[] = [];
    for (const e of elements) {
      const t = e.text!;
      for (const s of [t.use, t.easy, t.deep, t.hazard ?? '']) {
        for (const p of parseRuby(s)) {
          if (typeof p === 'string' && /[\u4e00-\u9fff々]/.test(p)) bad.push(`${e.symbol}: ${p}`);
          if (typeof p !== 'string' && !/^[ぁ-ゖー]+$/.test(p.ruby)) bad.push(`${e.symbol}: ${p.base}|${p.ruby}`);
        }
      }
    }
    expect(bad).toEqual([]);
  });
});
