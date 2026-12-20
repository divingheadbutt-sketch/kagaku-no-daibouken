import { inkOn } from '../lib/chem/colors';

interface Props {
  symbol: string;
  color: string;
  /** Number of bond holes ("hands"). */
  holes: number;
  size?: number;
}

/** An atom drawn as a molecule-model-kit ball: one hole per hand. */
export function KitBall({ symbol, color, holes, size = 96 }: Props) {
  const r = 40;
  const holePos = Array.from({ length: holes }, (_, i) => {
    const a = (-90 + (360 / holes) * i) * (Math.PI / 180);
    return [Math.cos(a) * (r - 7), Math.sin(a) * (r - 7)];
  });
  const light = color.toLowerCase() === '#ffffff';
  // on dark balls (carbon) the holes need a light rim to be seen
  const rim = inkOn(color) === '#ffffff' ? '#c9d4da' : 'none';
  return (
    <svg class="kit-ball" width={size} height={size} viewBox="-50 -50 100 100" aria-hidden="true">
      <circle r={r} fill={color} stroke={light ? '#9aa7b3' : 'none'} stroke-width="1.5" />
      <ellipse cx="-13" cy="-16" rx="13" ry="8" fill="#fff" opacity="0.35" transform="rotate(-30 -13 -16)" />
      {holePos.map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="6.5" fill="#1b2531" opacity="0.85" stroke={rim} stroke-width="2" />
          <circle cx={x - 1.5} cy={y - 1.5} r="2" fill="#000" opacity="0.5" />
        </g>
      ))}
      <text
        y="1"
        text-anchor="middle"
        dominant-baseline="middle"
        font-family="Lexend, sans-serif"
        font-weight="700"
        font-size="28"
        fill={inkOn(color)}
      >
        {symbol}
      </text>
    </svg>
  );
}
