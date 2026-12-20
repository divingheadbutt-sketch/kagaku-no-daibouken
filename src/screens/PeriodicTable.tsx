import { useEffect, useMemo, useState } from 'preact/hooks';
import { markSeen } from '../lib/store';
import raw from '../data/elements.json';
import type { Category, Element } from '../data/types';
import { CATEGORIES, METAL_COLOR, NONMETAL_COLOR } from '../data/categories';
import { Ruby } from '../components/Ruby';
import { ElementSheet } from '../components/ElementSheet';

const elements = raw as Element[];
const cellKey = (row: number, col: number) => `${row},${col}`;

type ColorMode = 'family' | 'metal';

/** Which sides of a tile sit on the metal / nonmetal boundary (the textbook "staircase"). */
function boundaryEdges(): Map<number, { right: boolean; bottom: boolean; left: boolean }> {
  const byCell = new Map(elements.map((e) => [cellKey(e.row, e.col), e]));
  const out = new Map<number, { right: boolean; bottom: boolean; left: boolean }>();
  for (const e of elements) {
    if (e.row > 7 || e.symbol === 'H') continue; // H sits apart; the f-block rows have no staircase
    const right = byCell.get(cellKey(e.row, e.col + 1));
    const below = byCell.get(cellKey(e.row + 1, e.col));
    out.set(e.z, {
      right: !!right && right.row <= 7 && right.isMetal !== e.isMetal,
      bottom: !!below && below.row <= 7 && below.isMetal !== e.isMetal,
      left: false,
    });
  }
  return out;
}

export function PeriodicTable() {
  const [mode, setMode] = useState<ColorMode>('family');
  const [focus, setFocus] = useState<Category | null>(null);
  const [openZ, setOpenZ] = useState<number | null>(null);
  const edges = useMemo(boundaryEdges, []);
  useEffect(() => {
    if (openZ) markSeen('elements', openZ);
  }, [openZ]);
  useEffect(() => {
    if (mode === 'metal') markSeen('actions', 'table-metal');
  }, [mode]);

  const tileColor = (e: Element) =>
    mode === 'metal' ? (e.isMetal ? METAL_COLOR : NONMETAL_COLOR) : CATEGORIES[e.category].color;

  const dimmed = (e: Element) => focus !== null && mode === 'family' && e.category !== focus;

  const open = openZ ? elements[openZ - 1] : null;

  return (
    <section class="ptable-screen">
      <header class="ptable-head">
        <h1 class="screen-title">
          <Ruby text="{周期表|しゅうきひょう}" />
        </h1>
        <div class="mode-switch" role="radiogroup" aria-label="色分け">
          <button role="radio" aria-checked={mode === 'family'} onClick={() => setMode('family')}>
            <Ruby text="なかまで{色分|いろわ}け" />
          </button>
          <button
            role="radio"
            aria-checked={mode === 'metal'}
            onClick={() => {
              setMode('metal');
              setFocus(null);
            }}
          >
            <Ruby text="{金属|きんぞく}・{非金属|ひきんぞく}" />
          </button>
        </div>
      </header>

      <div class="ptable" role="grid" aria-label="周期表">
        {[1, 2, 3, 4, 5, 6, 7].map((p) => (
          <span key={`p${p}`} class="axis axis-period" style={{ gridRow: p + 1, gridColumn: 1 }}>
            {p}
          </span>
        ))}
        {Array.from({ length: 18 }, (_, i) => i + 1).map((g) => (
          <span key={`g${g}`} class="axis axis-group" style={{ gridRow: 1, gridColumn: g + 1 }}>
            {g}
          </span>
        ))}

        {/* where the f-block rows belong */}
        <span class="fblock-marker" style={{ gridRow: 7, gridColumn: 4 }} aria-hidden="true">
          57–71
        </span>
        <span class="fblock-marker" style={{ gridRow: 8, gridColumn: 4 }} aria-hidden="true">
          89–103
        </span>

        {elements.map((e) => {
          const edge = edges.get(e.z);
          return (
            <button
              key={e.z}
              class="tile"
              data-dim={dimmed(e)}
              data-edge-r={edge?.right}
              data-edge-b={edge?.bottom}
              style={{
                gridRow: e.row + 1, // grid row 1 is the group axis; data row 8 is the gap before the f-block
                gridColumn: e.col + 1,
                '--tile': tileColor(e),
              }}
              onClick={() => setOpenZ(e.z)}
              aria-label={`${e.z} ${e.nameJa}`}
            >
              <span class="tile-z">{e.z}</span>
              <span class="tile-sym">{e.symbol}</span>
              <span class="tile-name">{e.nameJa}</span>
            </button>
          );
        })}
      </div>

      {mode === 'family' ? (
        <ul class="legend" aria-label="なかま">
          {(Object.keys(CATEGORIES) as Category[]).map((c) => (
            <li key={c}>
              <button
                class="chip"
                aria-pressed={focus === c}
                style={{ '--tile': CATEGORIES[c].color }}
                onClick={() => setFocus(focus === c ? null : c)}
              >
                <Ruby text={CATEGORIES[c].label} />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p class="legend-note">
          <span class="swatch" style={{ background: METAL_COLOR }} />
          <Ruby text="{金属|きんぞく}" />
          <span class="swatch" style={{ background: NONMETAL_COLOR }} />
          <Ruby text="{非金属|ひきんぞく}" />
          <span class="stair-sample" />
          <Ruby text="{太|ふと}い{線|せん}がさかいめ。{金属|きんぞく}は{左|ひだり}{側|がわ}にたくさんある。" />
        </p>
      )}

      {open && (
        <ElementSheet
          element={open}
          onClose={() => setOpenZ(null)}
          onStep={(d) => setOpenZ(((open.z - 1 + d + 118) % 118) + 1)}
        />
      )}
    </section>
  );
}
