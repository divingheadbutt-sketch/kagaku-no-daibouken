import { describe, expect, it } from 'vitest';
import { addAtom, emptyMolecule, proposeBond } from '../src/lib/chem/molecule';
import { dex } from '../src/lib/chem/dex';
import { parseRuby } from '../src/lib/ruby';
import { badgeEarned, badges, goalMet, newlyDone, quests, questsOf, type Quest } from '../src/lib/quests';
import { migrate, type SaveData } from '../src/lib/store';

const blank = (): SaveData => migrate({ version: 1, discovered: {}, customs: [] });
const byId = (id: string) => quests.find((q) => q.id === id) as Quest;
const plain = (s: string) => parseRuby(s).filter((p): p is string => typeof p === 'string').join('');

describe('quest data', () => {
  it('has 15–20 quests, each badge has quests, ids are unique', () => {
    expect(quests.length).toBeGreaterThanOrEqual(15);
    expect(quests.length).toBeLessThanOrEqual(20);
    expect(new Set(quests.map((q) => q.id)).size).toBe(quests.length);
    for (const b of badges) expect(questsOf(b).length).toBeGreaterThan(0);
  });

  it('gives every quest three hints and a "learned" text, with well-formed ruby', () => {
    for (const q of quests) {
      expect(q.hints, q.id).toHaveLength(3);
      for (const t of [q.title, q.learned, ...q.hints]) {
        expect(plain(t), `${q.id}: ${t}`).not.toMatch(/[{}|]/);
      }
    }
  });

  it('only asks for molecules that can really be built in the lab', () => {
    for (const q of quests) {
      if (q.goal.kind !== 'build') continue;
      const m = dex.find((d) => d.id === (q.goal as { molecule: string }).molecule);
      expect(m?.buildable, q.id).toBe(true);
    }
  });

  it('only asks to look at atoms the atom screen shows (1–20)', () => {
    for (const q of quests) {
      if (q.goal.kind === 'viewAtom') expect(q.goal.z.every((z) => z >= 1 && z <= 20), q.id).toBe(true);
    }
  });

  it('asks for refusals the rule engine really gives: He refuses, Na–Cl is ionic', () => {
    let m = emptyMolecule();
    const ids: number[] = [];
    for (const s of ['He', 'H', 'Na', 'Cl']) {
      const r = addAtom(m, s);
      m = r.molecule;
      ids.push(r.id);
    }
    const he = proposeBond(m, ids[0], ids[1], 1);
    const salt = proposeBond(m, ids[2], ids[3], 1);
    expect(he.ok ? null : he.refusal.kind).toBe((byId('try-noble').goal as { reason: string }).reason);
    expect(salt.ok ? null : salt.refusal.kind).toBe((byId('try-salt').goal as { reason: string }).reason);
  });
});

describe('quest progress', () => {
  it('judges each goal kind from saved progress', () => {
    const s = blank();
    expect(quests.some((q) => goalMet(q, s))).toBe(false);

    s.discovered.water = 'x';
    expect(goalMet(byId('make-water'), s)).toBe(true);
    expect(goalMet(byId('make-methane'), s)).toBe(false);

    s.seen.elements.push(10); // neon is a noble gas
    expect(goalMet(byId('noble-card'), s)).toBe(true);
    expect(goalMet(byId('alkali-card'), s)).toBe(false);

    s.seen.atoms.push(8); // oxygen has 2 hands, not 4
    expect(goalMet(byId('hands-four'), s)).toBe(false);
    s.seen.atoms.push(6);
    expect(goalMet(byId('hands-four'), s)).toBe(true);

    s.seen.refusals.push('full');
    expect(goalMet(byId('try-noble'), s)).toBe(false);
    s.seen.refusals.push('noble');
    expect(goalMet(byId('try-noble'), s)).toBe(true);

    s.seen.actions.push('table-metal');
    expect(goalMet(byId('metal-line'), s)).toBe(true);
  });

  it('reports only quests not yet recorded as done', () => {
    const s = blank();
    s.discovered.water = 'x';
    expect(newlyDone(s).map((q) => q.id)).toEqual(['make-water']);
    s.quests['make-water'] = 'x';
    expect(newlyDone(s)).toEqual([]);
  });

  it('earns a badge only when all of its quests are done', () => {
    const s = blank();
    const builder = badges.find((b) => b.id === 'builder')!;
    const ids = questsOf(builder).map((q) => q.id);
    for (const id of ids.slice(0, -1)) s.quests[id] = 'x';
    expect(badgeEarned(builder, s)).toBe(false);
    s.quests[ids[ids.length - 1]] = 'x';
    expect(badgeEarned(builder, s)).toBe(true);
  });

  it('keeps old saves: data from before quests existed gains empty progress', () => {
    const old = migrate({ version: 1, discovered: { water: 't' }, customs: [], settings: { sound: false } });
    expect(old.discovered.water).toBe('t');
    expect(old.settings.sound).toBe(false);
    expect(old.seen).toEqual({ elements: [], atoms: [], refusals: [], actions: [] });
    expect(old.quests).toEqual({});
    expect(old.hints).toEqual({});
  });
});
