"use client";

import type { ReactNode } from "react";
import { seasons, useSeason, type SeasonId } from "@/lib/seasons";

// One light, hanging down from (0, 0) and about 11px tall.
const shapes: Record<SeasonId, (i: number) => ReactNode> = {
  christmas: () => <rect x="-2.6" y="1.5" width="5.2" height="9.5" rx="2.6" />,
  newyear: (i) => (i % 2 ? <path d="M0 1l3.4 5L0 11-3.4 6z" /> : <circle cy="5.5" r="3" />),
  valentine: () => <path d="M0 11C-7.5 5.5-4.2.8 0 3.9 4.2.8 7.5 5.5 0 11z" />,
  easter: () => <ellipse cy="6.4" rx="3.5" ry="4.7" />,
  eid: (i) =>
    i % 2 ? (
      <path d="M0 1.5l1.3 3.2 3.4.3-2.6 2.2.8 3.4L0 8.8l-2.9 1.8.8-3.4L-4.7 5l3.4-.3z" />
    ) : (
      <path d="M1.8 1.6a4.8 4.8 0 1 0 3 7.4A4.3 4.3 0 0 1 1.8 1.6z" />
    ),
};

// One swag of the string, repeated across the page.
const SPAN = 288;
const LIGHTS = 9;
const lights = Array.from({ length: LIGHTS }, (_, i) => {
  const t = (i + 0.5) / LIGHTS;
  return { x: t * SPAN, y: 30 + 4 * 46 * t * (1 - t) };
});

function Strand({ season, layer, className = "" }: { season: SeasonId; layer: 0 | 1; className?: string }) {
  const id = `garland-${layer}`;
  const colors = seasons[season].lights;
  return (
    <svg className={`absolute inset-0 h-full w-full ${className}`}>
      <pattern id={id} width={SPAN} height="100" patternUnits="userSpaceOnUse">
        {layer === 0 && (
          <path d={`M0 30Q${SPAN / 2} 122 ${SPAN} 30`} fill="none" stroke="var(--faint)" strokeWidth="1" />
        )}
        {lights.map(({ x, y }, i) =>
          i % 2 === layer ? (
            <g key={i} transform={`translate(${x} ${y}) scale(1.2)`} fill={colors[i % 3]}>
              <circle cy="6" r="9.5" opacity="0.2" />
              {shapes[season](i >> 1)}
            </g>
          ) : null
        )}
      </pattern>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

// A slim string of lights across the top of the hero on holidays, behind the nav. Every
// other light is on its own layer, so the slow twinkle is only an opacity change.
export function Garland() {
  const season = useSeason();
  if (!season) return null;
  return (
    <div aria-hidden className="fade-up pointer-events-none absolute inset-x-0 top-0 -z-10 h-[100px]">
      <Strand season={season} layer={0} className="twinkle" />
      <Strand season={season} layer={1} className="twinkle [animation-delay:-2.5s]" />
    </div>
  );
}
