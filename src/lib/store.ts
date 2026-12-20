// Progress saved on this device only (localStorage). No accounts, no server, no personal data.
import { useEffect, useState } from 'preact/hooks';
import type { BondOrder } from './chem/molecule';

const KEY = 'kagaku-no-daibouken';
export const STORE_VERSION = 1;

export interface CustomMolecule {
  key: string; // stable id for list rendering
  formula: string;
  atoms: { id: number; symbol: string }[];
  bonds: { a: number; b: number; order: BondOrder }[];
  savedAt: string;
}

export interface SaveData {
  version: number;
  /** dex id → ISO time it was first built */
  discovered: Record<string, string>;
  customs: CustomMolecule[];
  settings: { sound: boolean };
}

const fresh = (): SaveData => ({ version: STORE_VERSION, discovered: {}, customs: [], settings: { sound: true } });

/** Reads saved data, upgrading older versions. Unknown or broken data starts fresh. */
export function migrate(raw: unknown): SaveData {
  if (!raw || typeof raw !== 'object') return fresh();
  const d = raw as Partial<SaveData>;
  if (d.version !== STORE_VERSION) return fresh(); // only one version exists so far
  return {
    version: STORE_VERSION,
    discovered: d.discovered ?? {},
    customs: Array.isArray(d.customs) ? d.customs : [],
    settings: { sound: d.settings?.sound ?? true },
  };
}

function load(): SaveData {
  try {
    return migrate(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return fresh();
  }
}

let data: SaveData = typeof localStorage === 'undefined' ? fresh() : load();
const listeners = new Set<() => void>();

function commit(next: SaveData) {
  data = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* storage full or blocked: keep working in memory */
  }
  listeners.forEach((l) => l());
}

export const getSave = () => data;

/** Marks a dex molecule found. Returns true if this is the first time. */
export function discover(id: string): boolean {
  if (data.discovered[id]) return false;
  commit({ ...data, discovered: { ...data.discovered, [id]: new Date().toISOString() } });
  return true;
}

export function saveCustom(c: Omit<CustomMolecule, 'key' | 'savedAt'>): void {
  commit({
    ...data,
    customs: [...data.customs, { ...c, key: `${Date.now()}-${data.customs.length}`, savedAt: new Date().toISOString() }],
  });
}

export function removeCustom(key: string): void {
  commit({ ...data, customs: data.customs.filter((c) => c.key !== key) });
}

export function setSound(on: boolean): void {
  commit({ ...data, settings: { ...data.settings, sound: on } });
}

/** Re-renders the component when saved data changes. */
export function useSave(): SaveData {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => void listeners.delete(l);
  }, []);
  return data;
}
