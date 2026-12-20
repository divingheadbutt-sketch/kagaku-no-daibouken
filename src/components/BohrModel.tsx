import type { Element } from '../data/types';
import { neutrons, SHELL_NAMES } from '../lib/chem/atom';

/** Nucleus (protons + neutrons) with electrons on K/L/M/N shells; outer-shell electrons highlighted. */
export function BohrModel({ element: e }: { element: Element }) {
  const n = neutrons(e) ?? 0;
  const particles = e.z + n;
  // phyllotaxis packing so 1..40 particles always make a round nucleus
  const spread = particles <= 1 ? 0 : 34 / Math.sqrt(particles);
  const nucleus = Array.from({ length: particles }, (_, i) => {
    const r = spread * Math.sqrt(i + 0.5);
    const a = i * 2.39996;
    // spread exactly z protons evenly through the particles so the two kinds look mixed
    const isProton = Math.floor(((i + 1) * e.z) / particles) > Math.floor((i * e.z) / particles);
    return { x: Math.cos(a) * r, y: Math.sin(a) * r, isProton };
  });

  const outerIndex = e.shells.length - 1;
  const radius = (i: number) => 74 + i * 38;

  return (
    <svg class="bohr" viewBox="-215 -215 430 430" role="img" aria-label={`${e.nameJa}の原子のつくり`}>
      {e.shells.map((_, i) => (
        <g key={`s${i}`}>
          <circle r={radius(i)} class={i === outerIndex ? 'orbit-ring orbit-ring-outer' : 'orbit-ring'} />
          <text class="shell-name" x={radius(i) * 0.71 + 6} y={-radius(i) * 0.71 - 6}>
            {SHELL_NAMES[i]}
          </text>
        </g>
      ))}

      <g class="nucleus">
        {nucleus.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={particles === 1 ? 9 : 5.2} class={p.isProton ? 'proton' : 'neutron'} />
        ))}
      </g>

      {e.shells.map((count, i) => (
        <g key={`e${i}`} class={`electrons orbit-${i}`}>
          {Array.from({ length: count }, (_, j) => {
            const a = (-90 + (360 / count) * j) * (Math.PI / 180);
            return (
              <circle
                key={j}
                cx={Math.cos(a) * radius(i)}
                cy={Math.sin(a) * radius(i)}
                r={i === outerIndex ? 9 : 6.5}
                class={i === outerIndex ? 'electron electron-outer' : 'electron'}
              />
            );
          })}
        </g>
      ))}
    </svg>
  );
}
