// Checks data-src/quests.json against the built element and molecule data, then writes src/data/quests.json.
// Run after build-elements and build-molecules:  node scripts/build-quests.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));
const src = read('data-src/quests.json');
const elements = read('src/data/elements.json');
const molecules = read('src/data/molecules.json');

const ATOM_SCREEN_MAX_Z = 20; // the atom screen covers hydrogen to calcium
const REFUSALS = ['self', 'noble', 'ionic', 'metallic', 'full', 'expanded'];
const ACTIONS = ['table-metal', 'view-3d', 'save-custom'];
const categories = new Set(elements.map((e) => e.category));
const badgeIds = new Set(src.badges.map((b) => b.id));

const problems = [];
const seen = new Set();
for (const q of src.quests) {
  const where = `quest ${q.id}`;
  if (seen.has(q.id)) problems.push(`${where}: duplicate id`);
  seen.add(q.id);
  if (!badgeIds.has(q.badge)) problems.push(`${where}: unknown badge ${q.badge}`);
  if (!Array.isArray(q.hints) || q.hints.length !== 3) problems.push(`${where}: needs exactly 3 hints`);
  if (!q.title || !q.learned || !q.go?.startsWith('#/')) problems.push(`${where}: title, learned and go are required`);
  const g = q.goal ?? {};
  switch (g.kind) {
    case 'build': {
      const m = molecules.find((x) => x.id === g.molecule);
      if (!m) problems.push(`${where}: no molecule ${g.molecule}`);
      else if (!m.buildable) problems.push(`${where}: ${g.molecule} cannot be built in the lab`);
      break;
    }
    case 'openElement':
      if (g.category && !categories.has(g.category)) problems.push(`${where}: unknown category ${g.category}`);
      if (!g.category && !(Array.isArray(g.z) && g.z.every((z) => z >= 1 && z <= 118)))
        problems.push(`${where}: openElement needs a category or z list`);
      break;
    case 'viewAtom':
      if (!(Array.isArray(g.z) && g.z.length && g.z.every((z) => z >= 1 && z <= ATOM_SCREEN_MAX_Z)))
        problems.push(`${where}: viewAtom z must be 1..${ATOM_SCREEN_MAX_Z}`);
      break;
    case 'refusal':
      if (!REFUSALS.includes(g.reason)) problems.push(`${where}: unknown refusal ${g.reason}`);
      break;
    case 'action':
      if (!ACTIONS.includes(g.action)) problems.push(`${where}: unknown action ${g.action}`);
      break;
    default:
      problems.push(`${where}: unknown goal kind ${g.kind}`);
  }
}
for (const b of src.badges) {
  if (!src.quests.some((q) => q.badge === b.id)) problems.push(`badge ${b.id}: has no quests`);
}

if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
const { _note, ...out } = src;
writeFileSync(join(root, 'src/data/quests.json'), JSON.stringify(out, null, 1) + '\n');
console.log(`quests.json: ${src.quests.length} quests, ${src.badges.length} badges`);
