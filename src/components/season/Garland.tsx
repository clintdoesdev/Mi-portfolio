"use client";

import { useEffect, useRef } from "react";
import { animate } from "@/components/season/canvas";
import { hangings } from "@/components/season/shapes";
import type { SeasonId } from "@/lib/seasons";
import { useSeason } from "@/lib/useSeason";

const GROUPS = 3;

// Painted once: the string and everything on it, dimmed (group -1), or just the
// brightly lit version of every third piece (groups 0 to 2).
function paint(canvas: HTMLCanvasElement, season: SeasonId, group: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { every, draw } = hangings[season];
  return animate(canvas, {
    season,
    maxPixelRatio: 2,
    layout({ width, height, ratio, glow, dark }) {
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const r = width < 640 ? 5 : 6.5;
      // Swags of cord between evenly spaced hooks, low enough to show under the nav.
      const span = width / Math.max(2, Math.round(width / 300));
      const cord = (x: number) => {
        const t = (x % span) / span;
        return 30 + (height - r * 5 - 34) * 4 * t * (1 - t);
      };
      if (group < 0) {
        ctx.strokeStyle = glow[1];
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let x = 0; x <= width; x += 6) ctx.lineTo(x, cord(x));
        ctx.stroke();
      }
      const count = Math.floor(width / every);
      for (let i = 0; i < count; i++) {
        if (group >= 0 && i % GROUPS !== group) continue;
        const x = ((i + 0.5) * width) / count;
        const tone = [0, 2, 3, 1][i % 4];
        ctx.save();
        ctx.translate(x, cord(x));
        if (group >= 0) {
          const halo = ctx.createRadialGradient(0, r * 1.5, 0, 0, r * 1.5, r * 4.6);
          halo.addColorStop(0, `${glow[tone]}${dark ? "a0" : "80"}`);
          halo.addColorStop(0.3, `${glow[tone]}38`);
          halo.addColorStop(1, `${glow[tone]}00`);
          ctx.fillStyle = halo;
          ctx.fillRect(-r * 5, -r * 3.5, r * 10, r * 10);
        }
        ctx.rotate(Math.sin(i * 2.7) * 0.09);
        ctx.globalAlpha = group < 0 ? 0.6 : 1;
        draw(ctx, r, glow[tone], glow[tone === 1 ? 3 : 1], i);
        ctx.restore();
      }
    },
  });
}

// A string of lights hung across the top of the hero, behind the nav. The lit groups
// fade in and out in turn with CSS, so the drawing itself never has to be redone.
export function Garland() {
  const season = useSeason();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!season || !ref.current) return;
    const stops = [...ref.current.querySelectorAll("canvas")].map((canvas, i) => paint(canvas, season, i - 1));
    return () => stops.forEach((stop) => stop?.());
  }, [season]);

  if (!season) return null;
  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[6.9rem]">
      <canvas className="absolute inset-0 h-full w-full" />
      {Array.from({ length: GROUPS }, (_, i) => (
        <canvas
          key={i}
          className="season-light absolute inset-0 h-full w-full"
          style={{ animationDelay: `${(-i * 2.7) / GROUPS}s` }}
        />
      ))}
    </div>
  );
}
