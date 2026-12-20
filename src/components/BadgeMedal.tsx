// A badge drawn like a model-kit ball with a white emblem. Not yet earned = grey silhouette, like the dex.
const COLORS: Record<string, string> = {
  explorer: '#2b8a8a',
  atom: '#3050f8',
  builder: '#e5261f',
  bonds: '#d98a0b',
  discoverer: '#2b2b2b',
};

function Emblem({ id }: { id: string }) {
  const s = { fill: 'none', stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' } as const;
  switch (id) {
    case 'explorer': // a corner of the periodic table with the metal/nonmetal staircase
      return (
        <g>
          {[0, 1, 2].map((r) =>
            [0, 1, 2].map((c) => (
              <rect key={`${r}${c}`} x={-14 + c * 10} y={-14 + r * 10} width="8" height="8" rx="1.5" fill="#fff" opacity={c > r ? 1 : 0.4} />
            )),
          )}
        </g>
      );
    case 'atom': // nucleus and two shells
      return (
        <g>
          <circle r="4.5" fill="#fff" />
          <circle r="10" {...s} stroke-width="2" />
          <circle r="16" {...s} stroke-width="2" />
          <circle cx="10" r="2.6" fill="#fff" />
          <circle cx="-11.3" cy="-11.3" r="2.6" fill="#fff" />
        </g>
      );
    case 'builder': // a bent water molecule
      return (
        <g>
          <path d="M -12 8 L 0 -3 L 12 8" {...s} />
          <circle cy="-3" r="7" fill="#fff" />
          <circle cx="-12" cy="8" r="4.5" fill="#fff" />
          <circle cx="12" cy="8" r="4.5" fill="#fff" />
        </g>
      );
    case 'bonds': // two atoms joined by a double bond
      return (
        <g>
          <path d="M -8 -4 H 8 M -8 4 H 8" {...s} stroke-width="2.6" />
          <circle cx="-14" r="5.5" fill="#fff" />
          <circle cx="14" r="5.5" fill="#fff" />
        </g>
      );
    default: // a benzene ring
      return (
        <g>
          <path d="M 0 -14 L 12.1 -7 L 12.1 7 L 0 14 L -12.1 7 L -12.1 -7 Z" {...s} />
          <path d="M 3 -9.3 L 9.3 -5.7 M 9.3 5.7 L 3 9.3 M -9 4 L -9 -4" {...s} stroke-width="2.5" />
        </g>
      );
  }
}

export function BadgeMedal({ id, earned, size = 64 }: { id: string; earned: boolean; size?: number }) {
  const fill = earned ? COLORS[id] ?? '#2b2b2b' : '#b5c1ca';
  return (
    <svg class="medal" data-earned={earned} width={size} height={size} viewBox="-30 -30 60 60" aria-hidden="true">
      <circle r="27" fill={fill} />
      {earned && <ellipse cx="-10" cy="-14" rx="8" ry="4.5" fill="#fff" opacity="0.28" transform="rotate(-30 -10 -14)" />}
      <g opacity={earned ? 1 : 0.75}>
        <Emblem id={id} />
      </g>
    </svg>
  );
}
