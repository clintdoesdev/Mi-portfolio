"use client";

import { useEffect, useRef } from "react";
import { animate, openGL, PICK, program, startFrame, type Scene } from "@/components/season/canvas";
import { heart, petal, snowflake, star } from "@/components/season/shapes";
import type { SeasonId } from "@/lib/seasons";
import { useSeason } from "@/lib/useSeason";

type Drift = {
  /** Which of the four glows to use. */
  colors: number[];
  draw: (ctx: CanvasRenderingContext2D, r: number) => void;
  /** Pixels per second for a middling particle; negative rises. */
  fall: number;
  across?: number;
  sway: number;
  spin: number;
  size: [min: number, max: number];
  /** Square pixels of page per particle. */
  room: number;
  flutter?: boolean;
  twinkle?: boolean;
};

const drifts: Record<SeasonId, Drift> = {
  christmas: { colors: [2, 2, 2, 1], draw: snowflake, fall: 42, sway: 18, spin: 0.5, size: [4, 11], room: 8500 },
  newyear: { colors: [0, 1, 2, 3], draw: (ctx, r) => ctx.fillRect(-r * 0.45, -r, r * 0.9, r * 2), fall: 58, sway: 22, spin: 2.2, size: [3, 6], room: 10500, flutter: true },
  valentine: { colors: [0, 1, 1, 2], draw: heart, fall: -30, sway: 16, spin: 0.15, size: [4, 11], room: 13500 },
  eid: { colors: [1, 3, 2], draw: (ctx, r) => star(ctx, r, 4, 0.28), fall: 3, sway: 4, spin: 0, size: [3, 9], room: 10500, twinkle: true },
  easter: { colors: [0, 1, 2, 3], draw: petal, fall: 30, across: 8, sway: 24, spin: 0.7, size: [4, 8], room: 12500, flutter: true },
};

// The whole flight is worked out from the time, so nothing is sent per particle.
const VERTEX = `
attribute vec4 mote; attribute vec2 look;
uniform vec2 canvas; uniform float time, unit, dark; uniform vec4 drift; uniform vec2 habits;
varying vec3 tint; varying float alpha, angle, flap;
${PICK}
void main() {
  float depth = look.x, phase = mote.z * 6.283, speed = 0.5 + depth, edge = mote.w * 2.0 * unit;
  float x = mod(mote.x * canvas.x + drift.y * speed * unit * time + edge, canvas.x + edge * 2.0) - edge;
  float y = mod(mote.y * canvas.y + drift.x * speed * unit * time + edge, canvas.y + edge * 2.0) - edge;
  x += sin(time * 0.6 + phase) * drift.z * speed * unit;
  tint = pick(look.y);
  angle = drift.w > 0.0 ? phase + drift.w * time * (mote.z > 0.5 ? 1.0 : -1.0) : 0.0;
  flap = habits.x > 0.5 ? cos(time * 2.2 + phase) : 1.0;
  float twinkle = habits.y > 0.5 ? 0.5 + 0.5 * sin(time * 1.8 + phase * 3.0) : 1.0;
  alpha = (0.22 + depth * 0.55) * twinkle * mix(0.85, 1.0, dark);
  gl_Position = vec4(x / canvas.x * 2.0 - 1.0, 1.0 - y / canvas.y * 2.0, 0.0, 1.0);
  gl_PointSize = mote.w * 2.6 * unit;
}`;
const FRAGMENT = `
uniform sampler2D shape;
varying vec3 tint; varying float alpha, angle, flap;
void main() {
  float s = sin(angle), c = cos(angle);
  vec2 p = (gl_PointCoord - 0.5) * 1.3;
  p = vec2(p.x * c + p.y * s, p.y * c - p.x * s);
  p.y /= (flap < 0.0 ? -1.0 : 1.0) * max(abs(flap), 0.08);
  float inside = step(abs(p.x), 0.5) * step(abs(p.y), 0.5);
  float a = texture2D(shape, p + 0.5).a * alpha * inside;
  gl_FragColor = vec4(tint * a, a);
}`;

function stencil(draw: Drift["draw"]) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.translate(32, 32);
  ctx.fillStyle = ctx.strokeStyle = "#fff";
  draw(ctx, 29);
  return canvas;
}

function start(canvas: HTMLCanvasElement, season: SeasonId, onDark: boolean) {
  const gl = openGL(canvas);
  if (!gl) return;
  const drift = drifts[season];
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, stencil(drift.draw));
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);

  let scene: Scene;
  let motes: ReturnType<typeof program> = null;
  return animate(canvas, {
    season,
    onDark,
    // Slow and soft, so a coarser canvas at half rate looks the same and costs far less.
    maxPixelRatio: 1.25,
    fps: 30,
    layout(next) {
      scene = next;
      if (motes) return;
      const count = Math.min(80, Math.round((next.width * next.height) / drift.room));
      const data = Array.from({ length: count }, (_, i) => {
        const depth = Math.random();
        const size = drift.size[0] + depth * depth * (drift.size[1] - drift.size[0]);
        return [Math.random(), Math.random(), Math.random(), size, depth, drift.colors[i % drift.colors.length]];
      }).flat();
      motes = program(gl, VERTEX, FRAGMENT, [["mote", 4], ["look", 2]], data);
    },
    paint(time) {
      if (!motes) return;
      startFrame(gl, false);
      motes.use();
      motes.setColors(scene.glow);
      motes.set("canvas", scene.width * scene.ratio, scene.height * scene.ratio);
      motes.set("unit", scene.ratio);
      motes.set("time", time);
      motes.set("dark", scene.dark ? 1 : 0);
      motes.set("drift", drift.fall, drift.across ?? 0, drift.sway, drift.spin);
      motes.set("habits", drift.flutter ? 1 : 0, drift.twinkle ? 1 : 0);
      motes.draw();
    },
  });
}

// The season in the air: snow, confetti, petals… behind the content it's placed with.
export function Particles({ onDark = false, className = "" }: { onDark?: boolean; className?: string }) {
  const season = useSeason();
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!season || !ref.current) return;
    return start(ref.current, season, onDark);
  }, [season, onDark]);

  if (!season) return null;
  return <canvas key={season} ref={ref} aria-hidden className={`season-particles pointer-events-none absolute inset-0 h-full w-full ${className}`} />;
}
