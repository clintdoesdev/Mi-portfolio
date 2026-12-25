"use client";

import { useEffect, useRef } from "react";
import { animate, openGL, PICK, program, startFrame, type Scene } from "@/components/season/canvas";
import { models, type Line, type Vec } from "@/components/season/models";
import type { SeasonId } from "@/lib/seasons";
import { useSeason } from "@/lib/useSeason";

// Turns a point of the sculpture, tips it towards the viewer and puts it in
// perspective. Returns canvas pixels, plus nearness from 0 (far) to 1 (near).
const PLACE = `
uniform vec2 canvas; uniform float scale; uniform float turn; uniform float beat;
vec3 place(vec3 p, float spread) {
  float s = sin(turn), c = cos(turn), k = beat * (1.0 + spread);
  float x = (p.x * c + p.z * s) * k, z = (p.z * c - p.x * s) * k;
  float y = p.y * beat * (1.0 + spread * 0.5);
  float depth = z * 0.98 + y * 0.199, near = 3.4 / (3.4 - depth);
  return vec3(canvas.x * 0.5 + x * near * scale, canvas.y * 0.485 - (y * 0.98 - z * 0.199) * near * scale, clamp((depth + 1.0) * 0.5, 0.0, 1.0));
}
vec4 onCanvas(vec2 p) { return vec4(p.x / canvas.x * 2.0 - 1.0, 1.0 - p.y / canvas.y * 2.0, 0.0, 1.0); }
`;

// Each line segment is a soft-edged ribbon: a bright core that falls off to a glow.
const LINE_VERTEX = `
attribute vec3 from, to; attribute vec2 corner; attribute vec4 look;
uniform float spread, unit;
varying vec3 tint; varying float across, along, near, reach, core, runs;
${PICK}${PLACE}
void main() {
  vec3 a = place(from, spread), b = place(to, spread);
  vec2 d = b.xy - a.xy; float len = max(length(d), 0.001); d /= len;
  core = look.y * 0.5 * unit; reach = core + (look.y > 1.3 ? 5.5 : 2.2) * unit;
  vec3 at = corner.x < 0.5 ? a : b;
  across = corner.y * reach; near = at.z; along = look.z; runs = look.w; tint = pick(look.x);
  gl_Position = onCanvas(at.xy + vec2(-d.y, d.x) * across);
}`;
const LINE_FRAGMENT = `
uniform float time, fade, dark;
varying vec3 tint; varying float across, along, near, reach, core, runs;
void main() {
  float d = abs(across);
  float body = smoothstep(core + 0.7, core - 0.5, d);
  float halo = pow(max(0.0, 1.0 - d / reach), 2.0) * mix(0.1, 0.3, dark);
  float bead = 0.0;
  if (runs > 0.5) { float t = fract(along - time * 0.16) * 2.0; t = min(fract(t), 1.0 - fract(t)); bead = exp(-t * t * 900.0); }
  float a = (body * (0.18 + near * 0.62) + halo * (0.35 + near) + bead * (body + halo * 2.4)) * fade;
  gl_FragColor = vec4(tint * a, a);
}`;

const DOT_VERTEX = `
attribute vec3 at; attribute vec4 look; attribute float seed;
uniform float spread, unit, time, fade, dark;
varying vec3 tint; varying float alpha, size, glows;
${PICK}${PLACE}
void main() {
  vec3 s = place(at, spread * (0.6 + seed * 1.5) * 1.6);
  tint = pick(look.x);
  size = look.y * (0.6 + s.z * 0.6) * unit * (scale / unit / 130.0);
  glows = step(3.1, look.y);
  float twinkle = look.z > 0.5 ? 0.6 + 0.4 * sin(time * 3.0 + seed * 60.0) : 1.0;
  // A scan band travels up through the sculpture and lights each dot it passes.
  float scan = canvas.y * (1.1 - mod(time * 0.22, 1.3));
  float lit = max(0.0, 1.0 - abs(s.y - scan) / (16.0 * unit)) * 0.6;
  alpha = (mix(0.32, 0.18, dark) + s.z * mix(0.68, 0.82, dark)) * twinkle * fade + lit * fade;
  gl_Position = onCanvas(s.xy);
  gl_PointSize = glows > 0.5 ? size * 5.0 : max(size, 1.0);
}`;
const DOT_FRAGMENT = `
uniform float dark;
varying vec3 tint; varying float alpha, size, glows;
void main() {
  float a = alpha;
  if (glows > 0.5) {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    a *= smoothstep(0.24, 0.17, d) + pow(max(0.0, 1.0 - d), 2.5) * mix(0.35, 0.8, dark);
  }
  a = min(a, 1.0);
  gl_FragColor = vec4(tint * a, a);
}`;

// Six rockets in rotation, each bursting somewhere new every time round.
const SPARK_VERTEX = `
attribute vec4 spark; attribute vec2 look;
uniform vec2 canvas; uniform float scale, time, unit, fade;
varying vec3 tint; varying float alpha;
${PICK}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
void main() {
  float t = time / 4.4 + spark.x / 6.0, round = floor(t), age = fract(t) * 4.4 - look.y * 0.045, life = 1.0 - age / 1.5;
  vec2 middle = vec2(canvas.x * 0.5 + (hash(vec2(round, spark.x)) * 2.0 - 1.0) * scale * 1.1, canvas.y * (0.12 + hash(vec2(spark.x, round + 9.0)) * 0.28));
  float far = (1.0 - exp(-age * 2.2)) * spark.w * scale;
  vec2 p = middle + vec2(cos(spark.y), sin(spark.y)) * far + vec2(0.0, age * age * scale * 0.09);
  float on = step(0.0, age) * step(0.0, life);
  tint = pick(mod(look.x + round, 4.0)); alpha = life * (1.0 - look.y * 0.2) * fade * on;
  gl_Position = on > 0.5 ? vec4(p.x / canvas.x * 2.0 - 1.0, 1.0 - p.y / canvas.y * 2.0, 0.0, 1.0) : vec4(2.0);
  gl_PointSize = (3.2 - look.y * 0.5) * unit;
}`;
const SPARK_FRAGMENT = `
varying vec3 tint; varying float alpha;
void main() { float a = alpha * smoothstep(1.0, 0.4, length(gl_PointCoord - 0.5) * 2.0); gl_FragColor = vec4(tint * a, a); }`;

const TAU = Math.PI * 2;

// Dashed rings on the projector, under every sculpture.
const projector: Line[] = [[1.02, 1, 26], [0.8, 2, 44], [0.42, 0, 12]].flatMap(([radius, color, dashes]) =>
  Array.from({ length: dashes }, (_, i) => ({
    color: color as Line["color"],
    width: 1.2,
    points: [0, 0.3, 0.6].map((part): Vec => [Math.cos(((i + part) / dashes) * TAU) * radius, -1.06, Math.sin(((i + part) / dashes) * TAU) * radius]),
  }))
);

function start(canvas: HTMLCanvasElement, season: SeasonId) {
  const gl = openGL(canvas);
  if (!gl) return;
  const model = models[season]();

  const lineData = [...model.lines, ...projector].flatMap(({ points, color, width = 1, pulse }) =>
    points.slice(1).flatMap((to, i) =>
      [[0, -1], [0, 1], [1, -1], [1, 1]].flatMap(([end, side]) => [...points[i], ...to, end, side, color, width, (i + end) / (points.length - 1), pulse ? 1 : 0])
    )
  );
  const dotData = model.dots.flatMap(({ at, color, size, twinkle }, i) => [
    ...at, color, size, twinkle ? 1 : 0, 0,
    ((i * 7919) % 997) / 997,
  ]);
  const sparkData = Array.from({ length: 6 * 30 * 4 }, (_, i) => {
    const [rocket, ray, trail] = [Math.floor(i / 120), Math.floor(i / 4) % 30, i % 4];
    return [rocket, (ray / 30) * TAU, 0, ray % 2 ? 0.52 : 0.34, ray % 2 ? rocket : 3, trail];
  }).flat();

  const lines = program(gl, LINE_VERTEX, LINE_FRAGMENT, [["from", 3], ["to", 3], ["corner", 2], ["look", 4]], lineData, true);
  const dots = program(gl, DOT_VERTEX, DOT_FRAGMENT, [["at", 3], ["look", 4], ["seed", 1]], dotData);
  const sparks = model.effect === "fireworks" ? program(gl, SPARK_VERTEX, SPARK_FRAGMENT, [["spark", 4], ["look", 2]], sparkData) : null;

  let scene: Scene;
  let angle = 0.5;
  let push = 0;
  let burst = 1;
  let held: { id: number; x: number; moved: boolean } | null = null;
  const thump = (t: number) => Math.pow(Math.max(0, Math.sin(t)), 6);

  const stop = animate(canvas, {
    season,
    maxPixelRatio: 1.5,
    layout: (next) => (scene = next),
    paint(time, delta) {
      if (!held) {
        push *= Math.pow(0.08, delta);
        angle += push * delta;
        if (model.motion === "spin") angle += delta * 0.55;
        else angle += (0.5 - angle) * Math.min(1, delta * 2);
      }
      burst *= Math.pow(0.03, delta);
      const { width, height, ratio, dark } = scene;
      startFrame(gl, dark);
      for (const part of [lines, dots, sparks]) {
        if (!part) continue;
        part.use();
        part.setColors(scene.glow);
        part.set("canvas", width * ratio, height * ratio);
        part.set("scale", Math.min(width / 2.7, height / 2.45) * ratio);
        part.set("unit", ratio);
        part.set("turn", model.motion === "spin" ? angle : Math.sin(time * 0.7) * 0.5 + angle - 0.5);
        part.set("beat", model.effect === "heartbeat" ? 1 + 0.045 * thump(time * 3.4) + 0.03 * thump(time * 3.4 - 0.7) : 1);
        part.set("spread", burst > 0.002 ? burst * 0.9 : 0);
        part.set("fade", 1 - Math.min(1, burst * 1.4));
        part.set("time", time);
        part.set("dark", dark ? 1 : 0);
        part.draw();
      }
    },
  });

  // Drag to turn it, tap to scatter it. Vertical swipes still scroll the page.
  const down = (e: PointerEvent) => {
    held = { id: e.pointerId, x: e.clientX, moved: false };
    canvas.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent) => {
    if (held?.id !== e.pointerId) return;
    const by = (e.clientX - held.x) * 0.012;
    if (Math.abs(by) > 0.03) held.moved = true;
    held.x = e.clientX;
    angle += by;
    push = by * 40;
  };
  const up = (e: PointerEvent) => {
    if (held?.id !== e.pointerId) return;
    if (e.type === "pointerup" && !held.moved) burst = 1;
    held = null;
  };
  canvas.addEventListener("pointerdown", down);
  canvas.addEventListener("pointermove", move);
  canvas.addEventListener("pointerup", up);
  canvas.addEventListener("pointercancel", up);
  return () => {
    stop();
    canvas.removeEventListener("pointerdown", down);
    canvas.removeEventListener("pointermove", move);
    canvas.removeEventListener("pointerup", up);
    canvas.removeEventListener("pointercancel", up);
  };
}

// The season's light sculpture, projected up out of the hero keyboard. The box is in
// the page for every visitor and only takes up room in season (see globals.css), so
// nothing shifts when the drawing starts.
export function Hologram() {
  const season = useSeason();
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!season || !ref.current) return;
    return start(ref.current, season);
  }, [season]);

  return (
    <div aria-hidden className="season-stage">
      {season && (
        <canvas key={season} ref={ref} className="relative h-full w-full cursor-grab touch-pan-y active:cursor-grabbing" />
      )}
    </div>
  );
}
