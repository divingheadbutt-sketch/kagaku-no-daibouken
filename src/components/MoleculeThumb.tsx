// Small flat picture of a molecule for dex cards (no WebGL: dozens can be on screen at once).
import raw from '../data/elements.json';
import type { Element } from '../data/types';
import { kitColor } from '../lib/chem/colors';
import type { ViewerAtom } from './MoleculeViewer';

const elements = raw as Element[];
const bySymbol = new Map(elements.map((e) => [e.symbol, e]));

interface Props {
  atoms: ViewerAtom[];
  bonds: { a: number; b: number }[];
  hidden?: boolean;
}

type V3 = [number, number, number];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// Principal axes (largest spread first), so a molecule is never seen end-on.
function principalAxes(ps: V3[]): V3[] {
  const c: V3 = [0, 1, 2].map((k) => ps.reduce((s, p) => s + p[k], 0) / ps.length) as V3;
  const q = ps.map((p) => p.map((v, k) => v - c[k]) as V3);
  const M = [0, 1, 2].map((i) => [0, 1, 2].map((j) => q.reduce((s, p) => s + p[i] * p[j], 0)));
  const axes: V3[] = [];
  const seeds: V3[] = [[1, 0.3, 0.2], [0.2, 1, 0.3], [0.3, 0.2, 1]];
  for (let n = 0; n < 3; n++) {
    let v: V3 = seeds[n];
    for (let it = 0; it < 60; it++) {
      for (const a of axes) { const d = dot(v, a); v = v.map((x, k) => x - d * a[k]) as V3; }
      const w = [0, 1, 2].map((i) => dot(M[i] as V3, v)) as V3;
      const len = Math.hypot(...w);
      if (len < 1e-9) break;
      v = w.map((x) => x / len) as V3;
    }
    for (const a of axes) { const d = dot(v, a); v = v.map((x, k) => x - d * a[k]) as V3; }
    const len = Math.hypot(...v) || 1;
    axes.push(v.map((x) => x / len) as V3);
  }
  return axes;
}

export function MoleculeThumb({ atoms, bonds, hidden }: Props) {
  const raw3: V3[] = atoms.map((a) => [a.x, a.y, a.z]);
  const [e1, e2, e3] = atoms.length > 1 ? principalAxes(raw3) : [[1, 0, 0], [0, 1, 0], [0, 0, 1]] as V3[];
  // tilt a little so flat and linear molecules still read as 3D
  const t = 0.35;
  const pts = atoms.map((a, i) => {
    const u = dot(raw3[i], e1), v = dot(raw3[i], e2), w = dot(raw3[i], e3);
    return {
      ...a,
      px: u * Math.cos(t) + w * Math.sin(t),
      py: v * Math.cos(0.3) - (w * Math.cos(t) - u * Math.sin(t)) * Math.sin(0.3),
      depth: w * Math.cos(t) - u * Math.sin(t),
    };
  });
  const xs = pts.map((p) => p.px);
  const ys = pts.map((p) => p.py);
  const span = Math.max(1.5, Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const s = 80 / (span + 1.2);
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2;
  const cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  const P = new Map(pts.map((p) => [p.id, { x: (p.px - cx) * s, y: -(p.py - cy) * s, p }]));
  const order = [...pts].sort((a, b) => a.depth - b.depth);

  return (
    <svg class="thumb" viewBox="-50 -50 100 100" aria-hidden="true">
      {bonds.map((b, i) => {
        const p = P.get(b.a)!;
        const q = P.get(b.b)!;
        return <line key={i} x1={p.x} y1={p.y} x2={q.x} y2={q.y} class="thumb-bond" />;
      })}
      {order.map((a) => {
        const p = P.get(a.id)!;
        const r = (a.symbol === 'H' ? 0.27 : 0.4) * s;
        const fill = hidden ? '#b5c1ca' : kitColor(bySymbol.get(a.symbol)!);
        return (
          <circle key={a.id} cx={p.x} cy={p.y} r={r} fill={fill} stroke={hidden ? 'none' : '#1b2531'} stroke-opacity="0.45" />
        );
      })}
    </svg>
  );
}
