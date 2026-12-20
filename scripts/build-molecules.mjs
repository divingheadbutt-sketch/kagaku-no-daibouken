// Builds src/data/molecules.json from data-src/molecule-list.json, the saved PubChem
// structure files (data-src/pubchem-sdf/) and data-src/molecule-texts.json. Offline and deterministic.
//   node scripts/build-molecules.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => readFileSync(join(root, p), 'utf8');
const list = JSON.parse(read('data-src/molecule-list.json')).molecules;
const texts = JSON.parse(read('data-src/molecule-texts.json')).texts;

/** Minimal MDL V2000 reader: atoms with coordinates, bonds with orders, formal charges. */
function parseSdf(text) {
  const lines = text.split(/\r?\n/);
  const nAtoms = Number(lines[3].slice(0, 3));
  const nBonds = Number(lines[3].slice(3, 6));
  const is3d = /3D/.test(lines[1]);
  const atoms = [];
  for (let i = 0; i < nAtoms; i++) {
    const l = lines[4 + i];
    atoms.push({
      id: i + 1,
      symbol: l.slice(31, 34).trim(),
      x: Number(l.slice(0, 10)),
      y: Number(l.slice(10, 20)),
      z: Number(l.slice(20, 30)),
    });
  }
  const bonds = [];
  for (let i = 0; i < nBonds; i++) {
    const l = lines[4 + nAtoms + i];
    const order = Number(l.slice(6, 9));
    if (order < 1 || order > 3) throw new Error(`unsupported bond order ${order}`);
    bonds.push({ a: Number(l.slice(0, 3)), b: Number(l.slice(3, 6)), order });
  }
  const charges = {};
  for (const l of lines) {
    if (!l.startsWith('M  CHG')) continue;
    const f = l.slice(6).trim().split(/\s+/).map(Number);
    for (let i = 1; i < f.length; i += 2) charges[f[i]] = f[i + 1];
  }
  return { atoms, bonds, charges, is3d };
}

const round = (n, d = 3) => Math.round(n * 10 ** d) / 10 ** d;

/** Angle at a centre atom between two neighbours with the given symbols (first match), in degrees. */
function measureAngle(mol, [s1, sc, s2]) {
  const nbrs = (id) =>
    mol.bonds.filter((b) => b.a === id || b.b === id).map((b) => mol.atoms[(b.a === id ? b.b : b.a) - 1]);
  for (const c of mol.atoms.filter((a) => a.symbol === sc)) {
    const ns = nbrs(c.id);
    for (const p of ns.filter((n) => n.symbol === s1))
      for (const q of ns.filter((n) => n.symbol === s2 && n !== p)) {
        const u = [p.x - c.x, p.y - c.y, p.z - c.z];
        const v = [q.x - c.x, q.y - c.y, q.z - c.z];
        const dot = u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
        const cos = dot / (Math.hypot(...u) * Math.hypot(...v));
        return round((Math.acos(Math.max(-1, Math.min(1, cos))) * 180) / Math.PI, 1);
      }
  }
  throw new Error(`no ${s1}-${sc}-${s2} angle`);
}

const molecules = list.map((m) => {
  const sdf = parseSdf(read(`data-src/pubchem-sdf/${m.cid}.sdf`));
  const t = texts[m.id];
  if (!t) throw new Error(`no text for ${m.id}`);
  return {
    id: m.id,
    cid: m.cid,
    name: t.name,
    formula: m.formula,
    shape: m.shape ?? null,
    angle: m.angle ? { atoms: m.angle.atoms, deg: m.angle.deg, measured: measureAngle(sdf, m.angle.atoms) } : null,
    buildable: m.buildable !== false,
    reason: m.reason ?? null,
    coords: sdf.is3d ? '3d' : '2d',
    atoms: sdf.atoms.map((a) => ({ id: a.id, symbol: a.symbol, x: round(a.x), y: round(a.y), z: round(a.z) })),
    bonds: sdf.bonds,
    charges: sdf.charges,
    text: { status: t.status, easy: t.easy, deep: t.deep, hazard: t.hazard ?? null },
  };
});

writeFileSync(join(root, 'src/data/molecules.json'), JSON.stringify(molecules, null, 1) + '\n');
console.log(`wrote ${molecules.length} molecules`);
for (const m of molecules.filter((x) => x.angle)) console.log(`  ${m.id}: ${m.angle.deg}° (PubChem 3D: ${m.angle.measured}°)`);
