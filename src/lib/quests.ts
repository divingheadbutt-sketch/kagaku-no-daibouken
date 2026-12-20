// Quests are guide posts, never locks: each one is judged only from what is saved on the device.
import raw from '../data/quests.json';
import elementsRaw from '../data/elements.json';
import type { Element } from '../data/types';
import type { SaveData } from './store';

export type Goal =
  | { kind: 'build'; molecule: string }
  | { kind: 'openElement'; category?: string; z?: number[] }
  | { kind: 'viewAtom'; z: number[] }
  | { kind: 'refusal'; reason: string }
  | { kind: 'action'; action: string };

export interface Quest {
  id: string;
  badge: string;
  title: string;
  goal: Goal;
  go: string;
  hints: string[];
  learned: string;
}

export interface Badge {
  id: string;
  name: string;
  about: string;
}

export const quests = raw.quests as Quest[];
export const badges = raw.badges as Badge[];

const categoryOf = new Map((elementsRaw as Element[]).map((e) => [e.z, e.category as string]));

type Progress = Pick<SaveData, 'discovered' | 'seen'>;

/** Has the child done what the quest asks? */
export function goalMet(q: Quest, s: Progress): boolean {
  const g = q.goal;
  switch (g.kind) {
    case 'build':
      return Boolean(s.discovered[g.molecule]);
    case 'openElement':
      return s.seen.elements.some((z) => (g.category ? categoryOf.get(z) === g.category : g.z?.includes(z)));
    case 'viewAtom':
      return s.seen.atoms.some((z) => g.z.includes(z));
    case 'refusal':
      return s.seen.refusals.includes(g.reason);
    case 'action':
      return s.seen.actions.includes(g.action);
  }
}

/** Quests whose goal is met but which are not yet recorded as done. */
export function newlyDone(s: SaveData): Quest[] {
  return quests.filter((q) => !s.quests[q.id] && goalMet(q, s));
}

export const isDone = (q: Quest, s: SaveData) => Boolean(s.quests[q.id]) || goalMet(q, s);

export const questsOf = (b: Badge) => quests.filter((q) => q.badge === b.id);

export const badgeEarned = (b: Badge, s: SaveData) => questsOf(b).every((q) => isDone(q, s));

/** Badges that the given newly finished quests complete. */
export function badgesCompletedBy(done: Quest[], after: SaveData): Badge[] {
  const ids = new Set(done.map((q) => q.badge));
  return badges.filter((b) => ids.has(b.id) && badgeEarned(b, after));
}
