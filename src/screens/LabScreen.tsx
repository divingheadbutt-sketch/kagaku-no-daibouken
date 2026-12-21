import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import raw from '../data/elements.json';
import type { Element } from '../data/types';
import { KitBall } from '../components/KitBall';
import { LazyViewer } from '../components/LazyViewer';
import { Ruby } from '../components/Ruby';
import { kitColor, inkOn } from '../lib/chem/colors';
import { findInDex, prettyFormula } from '../lib/chem/dex';
import { embed3d } from '../lib/chem/embed';
import { analyze, hillFormula, sameMolecule } from '../lib/chem/graph';
import { refusalMessage, statusMessage, type Message } from '../lib/chem/messages';
import {
  addAtom,
  cycleOrder,
  emptyMolecule,
  findBond,
  freeHands,
  LAB_ATOMS,
  proposeBond,
  removeAtom,
  removeBond,
  setBond,
  type Molecule,
} from '../lib/chem/molecule';
import { discover, getSave, markSeen, saveCustom, useSave } from '../lib/store';
import { play } from '../lib/sound';

const elements = raw as Element[];
const el = (s: string) => elements.find((e) => e.symbol === s)!;

const W = 1000;
const H = 640;
const R = 30; // atom radius on the board
const SNAP = 80; // how close counts as "near enough to bond"
const BOND = 108; // bond length on the board
const BREAK = 230; // pulling further than this breaks a bond

type Pos = Record<number, { x: number; y: number }>;

interface Drag {
  id: number;
  pointerId: number;
  dx: number;
  dy: number;
  startX: number;
  startY: number;
  moved: boolean;
}

const PALETTE_GROUPS: { label: string; kind: 'covalent' | 'noble' | 'metal' }[] = [
  { label: '{非金属|ひきんぞく}', kind: 'covalent' },
  { label: '{貴|き}ガス', kind: 'noble' },
  { label: '{金属|きんぞく}', kind: 'metal' },
];

/**
 * A spot at distance `dist` from `centre`, as close as possible to `angle`,
 * that does not sit on top of another atom.
 */
function openSpotAround(p: Pos, self: number, centre: { x: number; y: number }, angle: number, dist: number) {
  for (let k = 0; k < 36; k++) {
    const turn = Math.ceil(k / 2) * (k % 2 ? 1 : -1) * (Math.PI / 18);
    const x = centre.x + Math.cos(angle + turn) * dist;
    const y = centre.y + Math.sin(angle + turn) * dist;
    const inside = x > R && x < W - R && y > R && y < H - R;
    const clear = Object.entries(p).every(([k2, q]) => Number(k2) === self || Math.hypot(q.x - x, q.y - y) > R * 2 + 14);
    if (inside && clear) return { x, y };
  }
  return { x: centre.x + Math.cos(angle) * dist, y: centre.y + Math.sin(angle) * dist };
}

/** Angles (radians) on an atom's rim for its free hands, away from existing bonds. */
function handAngles(bondAngles: number[], free: number): number[] {
  const taken = [...bondAngles];
  const out: number[] = [];
  for (let k = 0; k < free; k++) {
    let best = 0;
    let bestGap = -1;
    for (let deg = 0; deg < 360; deg += 10) {
      const a = (deg - 90) * (Math.PI / 180);
      const gap = taken.length
        ? Math.min(...taken.map((t) => Math.abs(Math.atan2(Math.sin(a - t), Math.cos(a - t)))))
        : Math.PI - deg / 1000;
      if (gap > bestGap) (bestGap = gap), (best = a);
    }
    taken.push(best);
    out.push(best);
  }
  return out;
}

export function LabScreen() {
  useSave();
  const [mol, setMol] = useState<Molecule>(emptyMolecule);
  const [pos, setPos] = useState<Pos>({});
  const [selected, setSelected] = useState<number | null>(null);
  const [refusal, setRefusal] = useState<Message | null>(null);
  const [why, setWhy] = useState(false);
  const [candidate, setCandidate] = useState<{ id: number; ok: boolean } | null>(null);
  const [show3d, setShow3d] = useState(false);
  const [justFound, setJustFound] = useState<string | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<Drag | null>(null);
  const bondPress = useRef<{ key: string; x: number; y: number } | null>(null);
  // the latest state for window-level pointer handlers
  const live = useRef({ mol, pos });
  live.current = { mol, pos };

  const analysis = useMemo(() => analyze(mol), [mol]);
  const match = useMemo(() => (analysis.complete ? findInDex(mol) : undefined), [mol, analysis.complete]);
  const status = statusMessage(analysis);
  // glow only while the status message is the one pointing at these bonds
  const upgradable = new Set(
    !refusal && status?.why ? analysis.upgradable.map((u) => `${u.a}-${u.b}`) : [],
  );

  useEffect(() => {
    if (match && discover(match.id)) {
      setJustFound(match.id);
      play('found');
    }
  }, [match?.id]);

  const toBoard = (clientX: number, clientY: number) => {
    const m = svg.current!.getScreenCTM()!.inverse();
    const p = new DOMPoint(clientX, clientY).matrixTransform(m);
    return { x: p.x, y: p.y };
  };

  const changed = (m: Molecule) => {
    setMol(m);
    setJustFound(null);
    setShow3d(false);
  };

  const say = (msg: Message | null) => {
    setRefusal(msg);
    setWhy(false);
  };

  const freeSpot = (p: Pos) => {
    for (let r = 0; r < 400; r += 30)
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2 + r;
        const x = W / 2 + Math.cos(a) * r;
        const y = H / 2 + Math.sin(a) * r * 0.7;
        if (x < R * 2 || x > W - R * 2 || y < R * 2 || y > H - R * 2) continue;
        if (Object.values(p).every((q) => Math.hypot(q.x - x, q.y - y) > R * 3)) return { x, y };
      }
    return { x: W / 2, y: H / 2 };
  };

  const place = (symbol: string, at?: { x: number; y: number }) => {
    const { molecule, id } = addAtom(live.current.mol, symbol);
    const p = { ...live.current.pos, [id]: at ?? freeSpot(live.current.pos) };
    live.current = { mol: molecule, pos: p };
    setPos(p);
    changed(molecule);
    say(null);
    play('place');
    return id;
  };

  /** Closest atom within reach that is not already bonded to this one (so a chain can close into a ring). */
  const nearest = (id: number, p: Pos, m: Molecule = live.current.mol) => {
    const me = p[id];
    let best: number | null = null;
    let bestD = SNAP;
    for (const [k, q] of Object.entries(p)) {
      const other = Number(k);
      if (other === id || findBond(m, id, other)) continue;
      const d = Math.hypot(q.x - me.x, q.y - me.y);
      if (d < bestD) (bestD = d), (best = other);
    }
    return best;
  };

  /* ---------- pointer handling (mouse and touch alike) ---------- */

  const onMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.pointerId) return;
    const b = toBoard(e.clientX, e.clientY);
    if (Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > 6) d.moved = true;
    const x = Math.min(W - R, Math.max(R, b.x - d.dx));
    const y = Math.min(H - R, Math.max(R, b.y - d.dy));
    const p = { ...live.current.pos, [d.id]: { x, y } };
    live.current.pos = p;
    setPos(p);
    const near = nearest(d.id, p);
    if (near === null || findBond(live.current.mol, d.id, near)) setCandidate(null);
    else setCandidate({ id: near, ok: proposeBond(live.current.mol, d.id, near, 1).ok });
  };

  const onUp = (e: PointerEvent) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.pointerId) return;
    drag.current = null;
    removeEventListener('pointermove', onMove);
    removeEventListener('pointerup', onUp);
    removeEventListener('pointercancel', onUp);
    setCandidate(null);

    let { mol: m, pos: p } = live.current;
    const before = m;
    if (!d.moved) {
      setSelected((s) => (s === d.id ? null : d.id));
      return;
    }
    // pulled far away: break those bonds
    for (const b of m.bonds.filter((x) => x.a === d.id || x.b === d.id)) {
      const other = b.a === d.id ? b.b : b.a;
      if (Math.hypot(p[other].x - p[d.id].x, p[other].y - p[d.id].y) > BREAK) m = removeBond(m, d.id, other);
    }
    const near = nearest(d.id, p, m);
    if (near !== null) {
      const v = proposeBond(m, d.id, near, 1);
      const a = p[d.id];
      const c = p[near];
            const angle = Math.atan2(a.y - c.y, a.x - c.x);
      if (v.ok) {
        m = setBond(m, d.id, near, 1);
        p = { ...p, [d.id]: openSpotAround(p, d.id, c, angle, BOND) };
        say(null);
        play('snap');
      } else {
        p = { ...p, [d.id]: openSpotAround(p, d.id, c, angle, BOND + 50) };
        markSeen('refusals', v.refusal.kind);
        say(refusalMessage(v.refusal));
        play('refuse');
      }
    }
    const clamp = (q: { x: number; y: number }) => ({
      x: Math.min(W - R, Math.max(R, q.x)),
      y: Math.min(H - R, Math.max(R, q.y)),
    });
    p = { ...p, [d.id]: clamp(p[d.id]) };
    live.current = { mol: m, pos: p };
    setPos(p);
    if (m !== before) changed(m);
  };

  const startDrag = (id: number, e: PointerEvent, offset = true) => {
    e.preventDefault();
    const b = toBoard(e.clientX, e.clientY);
    const p = live.current.pos[id];
    drag.current = {
      id,
      pointerId: e.pointerId,
      dx: offset ? b.x - p.x : 0,
      dy: offset ? b.y - p.y : 0,
      startX: e.clientX,
      startY: e.clientY,
      moved: !offset,
    };
    addEventListener('pointermove', onMove);
    addEventListener('pointerup', onUp);
    addEventListener('pointercancel', onUp);
  };

  /** Palette: a tap places the atom; dragging out of the palette carries a new atom onto the board. */
  const onPaletteDown = (symbol: string, e: PointerEvent) => {
    const sx = e.clientX;
    const sy = e.clientY;
    const pid = e.pointerId;
    let started = false;
    const move = (ev: PointerEvent) => {
      if (ev.pointerId !== pid || started) return;
      const dx = ev.clientX - sx;
      const dy = ev.clientY - sy;
      if (Math.hypot(dx, dy) < 12) return;
      // mostly vertical = the child is scrolling the palette (the browser takes it via pan-y)
      if (Math.abs(dy) > Math.abs(dx) * 1.2) return;
      started = true;
      cleanup();
      const id = place(symbol, toBoard(ev.clientX, ev.clientY));
      startDrag(id, ev, false);
    };
    const up = (ev: PointerEvent) => {
      if (ev.pointerId !== pid) return;
      cleanup();
      const still = Math.hypot(ev.clientX - sx, ev.clientY - sy) < 12;
      if (!started && still) place(symbol);
    };
    const cancel = (ev: PointerEvent) => {
      if (ev.pointerId === pid) cleanup(); // scroll took over: place nothing
    };
    const cleanup = () => {
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', cancel);
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', cancel);
  };

  const onBondTap = (a: number, b: number) => {
    const r = cycleOrder(mol, a, b);
    if ('order' in r) {
      changed(setBond(mol, a, b, r.order));
      say(null);
      play('order', r.order);
    } else {
      markSeen('refusals', r.refusal.kind);
      say(refusalMessage(r.refusal));
      play('refuse');
    }
  };

  const deleteSelected = () => {
    if (selected === null) return;
    const p = { ...pos };
    delete p[selected];
    setPos(p);
    changed(removeAtom(mol, selected));
    setSelected(null);
    say(null);
  };

  const clearAll = () => {
    setPos({});
    changed(emptyMolecule());
    setSelected(null);
    say(null);
  };

  /* ---------- result ---------- */

  const alreadySaved = analysis.complete && !match && getSave().customs.some((c) => sameMolecule(c, mol));

  const viewerAtoms = useMemo(() => {
    if (!show3d) return null;
    if (match) {
      // dex coordinates use the dex atom ids; the bond list must match
      return { atoms: match.atoms, bonds: match.bonds };
    }
    const pts = embed3d(mol);
    return {
      atoms: pts.map((p) => ({ ...p, symbol: mol.atoms.find((a) => a.id === p.id)!.symbol })),
      bonds: mol.bonds,
    };
  }, [show3d, match, mol]);

  return (
    <section class="lab-screen">
      <aside class="palette" aria-label="原子">
        {PALETTE_GROUPS.map((g) => (
          <div key={g.kind} class="palette-group">
            <h2 class="palette-label">
              <Ruby text={g.label} />
            </h2>
            <div class="palette-items">
              {LAB_ATOMS.filter((a) => a.kind === g.kind).map((a) => (
                <button
                  key={a.symbol}
                  class="palette-atom"
                  onPointerDown={(e) => onPaletteDown(a.symbol, e as unknown as PointerEvent)}
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), place(a.symbol))}
                  aria-label={`${el(a.symbol).nameJa}をおく`}
                >
                  <KitBall symbol={a.symbol} color={kitColor(el(a.symbol))} holes={a.valence} size={54} />
                </button>
              ))}
            </div>
          </div>
        ))}
      </aside>

      <div class="bench">
        <div class="bench-tools">
          <h1 class="screen-title">
            <Ruby text="{組|く}み{立|た}てラボ" />
          </h1>
          <div class="tool-buttons">
            <button class="tool" onClick={deleteSelected} disabled={selected === null}>
              <Ruby text="えらんだ{原子|げんし}をけす" />
            </button>
            <button class="tool" onClick={clearAll} disabled={mol.atoms.length === 0}>
              <Ruby text="ぜんぶけす" />
            </button>
          </div>
        </div>

        <svg
          ref={svg}
          class="board"
          viewBox={`0 0 ${W} ${H}`}
          onPointerDown={(e) => e.target === svg.current && setSelected(null)}
        >
          {mol.atoms.length === 0 && (
            <text x={W / 2} y={H / 2} class="board-empty" text-anchor="middle">
              ひだりの げんしを タップするか、ここへ ドラッグしよう
            </text>
          )}

          {mol.bonds.map((b) => {
            const p = pos[b.a];
            const q = pos[b.b];
            if (!p || !q) return null;
            const len = Math.hypot(q.x - p.x, q.y - p.y) || 1;
            const nx = -(q.y - p.y) / len;
            const ny = (q.x - p.x) / len;
            const offs = b.order === 1 ? [0] : b.order === 2 ? [-6, 6] : [-10, 0, 10];
            return (
              <g
                key={`${b.a}-${b.b}`}
                class="bond"
                // judged from pointer down/up, not click: a quick second tap can be eaten as a double-tap
                onPointerDown={(e) => (bondPress.current = { key: `${b.a}-${b.b}`, x: e.clientX, y: e.clientY })}
                onPointerUp={(e) => {
                  const t = bondPress.current;
                  bondPress.current = null;
                  if (t?.key === `${b.a}-${b.b}` && Math.hypot(e.clientX - t.x, e.clientY - t.y) < 14) onBondTap(b.a, b.b);
                }}
              >
                <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} class="bond-hit" />
                {upgradable.has(`${b.a}-${b.b}`) && (
                  <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} class="bond-glow" />
                )}
                {offs.map((o) => (
                  <line key={o} x1={p.x + nx * o} y1={p.y + ny * o} x2={q.x + nx * o} y2={q.y + ny * o} class="bond-line" />
                ))}
              </g>
            );
          })}

          {mol.atoms.map((a) => {
            const p = pos[a.id];
            if (!p) return null;
            const e = el(a.symbol);
            const fill = kitColor(e);
            const bondAngles = mol.bonds
              .filter((b) => b.a === a.id || b.b === a.id)
              .map((b) => {
                const o = pos[b.a === a.id ? b.b : b.a];
                return Math.atan2(o.y - p.y, o.x - p.x);
              });
            const free = freeHands(mol, a.id);
            const cand = candidate?.id === a.id ? candidate : null;
            return (
              <g
                key={a.id}
                class="atom"
                data-selected={selected === a.id}
                transform={`translate(${p.x} ${p.y})`}
                onPointerDown={(e) => startDrag(a.id, e as unknown as PointerEvent)}
              >
                {cand && <circle r={R + 12} class={cand.ok ? 'halo halo-ok' : 'halo halo-no'} />}
                {selected === a.id && <circle r={R + 7} class="select-ring" />}
                <circle r={R} fill={fill} class="atom-ball" stroke={fill.toLowerCase() === '#ffffff' ? '#9aa7b3' : 'none'} />
                {handAngles(bondAngles, free).map((ang, i) => (
                  <circle key={i} cx={Math.cos(ang) * (R - 7)} cy={Math.sin(ang) * (R - 7)} r="5.5" class="hand-hole" />
                ))}
                <text class="atom-sym" text-anchor="middle" dominant-baseline="central" fill={inkOn(fill)}>
                  {a.symbol}
                </text>
              </g>
            );
          })}
        </svg>

        <div class="lab-message" aria-live="polite">
          {refusal ? (
            <div class="msg msg-refusal">
              <p>
                <Ruby text={refusal.text} />
              </p>
              {refusal.why && (
                <>
                  <button class="why" aria-expanded={why} onClick={() => setWhy(!why)}>
                    <Ruby text="なぜ？" />
                    <span class="why-caret" aria-hidden="true">
                      {why ? '▴' : '▾'}
                    </span>
                  </button>
                  {why && (
                    <p class="deep">
                      <Ruby text={refusal.why} />
                    </p>
                  )}
                </>
              )}
            </div>
          ) : analysis.complete ? (
            match ? (
              <div class="msg msg-done">
                <p class="done-title">
                  <Ruby text={`${match.name}ができた！`} />
                  <span class="done-formula">{prettyFormula(match.formula)}</span>
                </p>
                {justFound === match.id && (
                  <p class="done-new">
                    <Ruby text="{分子|ぶんし}ずかんに{登録|とうろく}したよ" />
                  </p>
                )}
                {match.text.hazard && (
                  <p class="hazard">
                    <span class="hazard-mark" aria-label="きけん">
                      !
                    </span>
                    <Ruby text={match.text.hazard} />
                  </p>
                )}
                <div class="done-actions">
                  <button class="btn" onClick={() => {
                    setShow3d(true);
                    markSeen('actions', 'view-3d');
                  }}>
                    <Ruby text="3Dで{見|み}る" />
                  </button>
                  <a class="btn btn-ghost" href={`#/dex/${match.id}`}>
                    <Ruby text="ずかんで{読|よ}む" />
                  </a>
                </div>
              </div>
            ) : (
              <div class="msg msg-done">
                <p class="done-title">
                  <Ruby text="まだ{図鑑|ずかん}にない{分子|ぶんし}" />
                  <span class="done-formula">{prettyFormula(hillFormula(mol))}</span>
                </p>
                <p>
                  <Ruby text="{手|て}の{数|かず}はぴったり{合|あ}っている。{本当|ほんとう}にある{分子|ぶんし}かどうかは、まだわからないよ。" />
                </p>
                <div class="done-actions">
                  <button class="btn" onClick={() => {
                    setShow3d(true);
                    markSeen('actions', 'view-3d');
                  }}>
                    <Ruby text="3Dで{見|み}る" />
                  </button>
                  <button
                    class="btn btn-ghost"
                    disabled={alreadySaved}
                    onClick={() => {
                      saveCustom({ formula: hillFormula(mol), atoms: mol.atoms, bonds: mol.bonds });
                      markSeen('actions', 'save-custom');
                    }}
                  >
                    <Ruby text={alreadySaved ? '{保存|ほぞん}ずみ' : '{保存|ほぞん}する'} />
                  </button>
                </div>
              </div>
            )
          ) : status ? (
            <div class="msg">
              <p>
                <Ruby text={status.text} />
              </p>
              {status.why && (
                <>
                  <button class="why" aria-expanded={why} onClick={() => setWhy(!why)}>
                    <Ruby text="なぜ？" />
                    <span class="why-caret" aria-hidden="true">
                      {why ? '▴' : '▾'}
                    </span>
                  </button>
                  {why && (
                    <p class="deep">
                      <Ruby text={status.why} />
                    </p>
                  )}
                </>
              )}
            </div>
          ) : (
            <div class="msg msg-hint">
              <p>
                <Ruby text="{原子|げんし}を{別|べつ}の{原子|げんし}に{近|ちか}づけると、{手|て}がつながるよ。つながった{線|せん}をタップすると、2{本|ほん}・3{本|ぼん}に{変|か}わる。" />
              </p>
            </div>
          )}
        </div>
      </div>

      {show3d && viewerAtoms && (
        <div class="sheet-layer">
          <div class="scrim" onClick={() => setShow3d(false)} />
          <div class="viewer-modal" role="dialog" aria-modal="true">
            <div class="viewer-head">
              <h2>
                <Ruby text={match ? match.name : 'まだ{図鑑|ずかん}にない{分子|ぶんし}'} />
              </h2>
              <button class="icon-btn" onClick={() => setShow3d(false)} aria-label="とじる">
                ×
              </button>
            </div>
            <LazyViewer atoms={viewerAtoms.atoms} bonds={viewerAtoms.bonds} label={match?.id ?? 'molecule'} />
            <p class="viewer-note">
              {match?.shape ? (
                <Ruby
                  text={`${match.shape}${match.angle ? `・${match.angle.atoms.join('−')} の{角度|かくど} ${match.angle.deg}°` : ''}`}
                />
              ) : match ? (
                <Ruby text="{指|ゆび}で{回|まわ}してみよう" />
              ) : (
                <Ruby text="{形|かたち}はおおよその{目安|めやす}（{電子|でんし}のペアがはなれ{合|あ}うように{計算|けいさん}）" />
              )}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
