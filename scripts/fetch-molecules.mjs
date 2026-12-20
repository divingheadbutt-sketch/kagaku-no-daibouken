// Downloads PubChem structure files for every molecule in data-src/molecule-list.json
// into data-src/pubchem-sdf/<cid>.sdf (3D conformer; 2D when PubChem has no 3D record).
// Needs the network. Run only when the list changes:  node scripts/fetch-molecules.mjs
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const list = JSON.parse(readFileSync(join(root, 'data-src/molecule-list.json'), 'utf8')).molecules;
const dir = join(root, 'data-src/pubchem-sdf');
mkdirSync(dir, { recursive: true });

const base = 'https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/cid';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

for (const m of list) {
  const file = join(dir, `${m.cid}.sdf`);
  if (existsSync(file)) continue;
  let res = await fetch(`${base}/${m.cid}/record/SDF?record_type=3d`);
  let kind = '3d';
  if (!res.ok) {
    res = await fetch(`${base}/${m.cid}/record/SDF?record_type=2d`);
    kind = '2d';
  }
  if (!res.ok) throw new Error(`${m.id} (${m.cid}): HTTP ${res.status}`);
  writeFileSync(file, await res.text());
  console.log(`${m.id}: ${kind}`);
  await sleep(250); // PubChem asks for at most 5 requests per second
}
console.log('done');
