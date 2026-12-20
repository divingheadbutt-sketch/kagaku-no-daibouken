// Builds src/data/elements.json from the saved source files in data-src/.
// Numbers come from PubChem as-is (never hand-typed); this script only reshapes them.
//   node scripts/build-elements.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));

const pubchem = read('data-src/pubchem-periodictable.json');
const ja = read('data-src/ja-names.json').names;
const texts = read('data-src/element-texts.json').texts;
const isotopes = read('data-src/isotopes.json').mostAbundantMass;

const cols = pubchem.Table.Columns.Column;
const rows = pubchem.Table.Row.map((r) => Object.fromEntries(cols.map((c, i) => [c, r.Cell[i]])));

const CATEGORY = {
  'Alkali metal': 'alkali',
  'Alkaline earth metal': 'alkaline-earth',
  'Transition metal': 'transition',
  'Post-transition metal': 'post-transition',
  Lanthanide: 'lanthanide',
  Actinide: 'actinide',
  Metalloid: 'metalloid',
  Nonmetal: 'nonmetal',
  Halogen: 'halogen',
  'Noble gas': 'noble-gas',
};
const METAL = new Set(['alkali', 'alkaline-earth', 'transition', 'post-transition', 'lanthanide', 'actinide']);
const STATE = { Gas: 'gas', Liquid: 'liquid', Solid: 'solid' };

const PERIOD_END = [2, 10, 18, 36, 54, 86, 118];

/** Period, group (null for f-block) and display grid cell (row, col; rows 9-10 hold the f-block). */
function position(z) {
  const period = PERIOD_END.findIndex((end) => z <= end) + 1;
  const start = period === 1 ? 0 : PERIOD_END[period - 2];
  const pos = z - start;
  let group = null;
  let f = false;
  if (period === 1) group = pos === 1 ? 1 : 18;
  else if (period <= 3) group = pos <= 2 ? pos : pos + 10;
  else if (period <= 5) group = pos;
  else if (pos <= 2) group = pos;
  else if (pos <= 17) f = true;
  else group = pos - 14;
  if (f) return { period, group: null, row: period + 3, col: pos };
  return { period, group, row: period, col: group };
}

/** Electrons per shell (K, L, M, ...) from a configuration like "[Ar]3d6 4s2". */
function shells(config, byZ) {
  const counts = [];
  const add = (cfg) => {
    const core = cfg.match(/^\[(\w+)\]/);
    if (core) {
      const gas = rows.find((r) => r.Symbol === core[1]);
      add(gas.ElectronConfiguration);
    }
    for (const m of cfg.replace(/^\[\w+\]/, '').matchAll(/(\d)([spdfg])(\d+)/g)) {
      const n = Number(m[1]);
      counts[n - 1] = (counts[n - 1] || 0) + Number(m[3]);
    }
  };
  add(config);
  for (let i = 0; i < counts.length; i++) counts[i] = counts[i] || 0;
  return counts;
}

const num = (s) => (s === '' || s == null ? null : Number(s));

const elements = rows.map((r) => {
  const z = Number(r.AtomicNumber);
  const [nameJa, reading] = ja[String(z)];
  const category = CATEGORY[r.GroupBlock];
  if (!category) throw new Error(`unknown category ${r.GroupBlock} for ${r.Symbol}`);
  const sh = shells(r.ElectronConfiguration);
  const total = sh.reduce((a, b) => a + b, 0);
  if (total !== z) throw new Error(`shell sum ${total} != Z ${z} for ${r.Symbol} (${r.ElectronConfiguration})`);
  const t = texts[r.Symbol];
  return {
    z,
    symbol: r.Symbol,
    nameJa,
    reading: reading || null,
    nameEn: r.Name,
    atomicWeight: r.AtomicWeight,
    category,
    isMetal: METAL.has(category),
    ...position(z),
    cpk: r.CPKHexColor ? `#${r.CPKHexColor}` : null,
    electronConfig: r.ElectronConfiguration,
    shells: sh,
    massNumber: isotopes[String(z)] ?? null,
    electronegativity: num(r.Electronegativity),
    state: STATE[r.StandardState] ?? null,
    meltingK: num(r.MeltingPoint),
    boilingK: num(r.BoilingPoint),
    yearDiscovered: r.YearDiscovered,
    text: t ? { status: t.status, use: t.use, easy: t.easy, deep: t.deep, hazard: t.hazard ?? null } : null,
  };
});

if (elements.length !== 118) throw new Error(`expected 118 elements, got ${elements.length}`);
writeFileSync(join(root, 'src/data/elements.json'), JSON.stringify(elements, null, 1) + '\n');
console.log(`wrote ${elements.length} elements (${elements.filter((e) => e.text).length} with texts)`);
