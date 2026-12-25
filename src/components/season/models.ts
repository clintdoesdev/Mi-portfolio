import type { SeasonId } from "@/lib/seasons";

// Light sculptures for the hologram, built from dots and lines in a space roughly
// one unit in each direction, y pointing up. Colours index the season's four glows.

export type Color = 0 | 1 | 2 | 3;
export type Vec = [x: number, y: number, z: number];
export type Dot = { at: Vec; color: Color; size: number; twinkle?: boolean };
export type Line = { points: Vec[]; color: Color; width?: number; /** A light runs along it. */ pulse?: boolean };
export type Model = {
  dots: Dot[];
  lines: Line[];
  /** Turns all the way round, or swings to and fro when the back isn't worth seeing. */
  motion: "spin" | "swing";
  effect?: "fireworks" | "heartbeat";
};

const TAU = Math.PI * 2;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

// Same scatter every time, so a sculpture looks the same on each visit.
function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const polar = (radius: number, angle: number, y: number): Vec => [Math.cos(angle) * radius, y, Math.sin(angle) * radius];

function ring(radius: number, y: number, steps = 48): Vec[] {
  return range(steps + 1).map((i) => polar(radius, (i / steps) * TAU, y));
}

function star(cx: number, cy: number, z: number, outer: number, inner: number, tips: number, turn = Math.PI / 2): Vec[] {
  return range(tips * 2 + 1).map((i) => {
    const r = i % 2 ? inner : outer;
    const a = turn + (i / (tips * 2)) * TAU;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, z];
  });
}

function tree(): Model {
  const random = seeded(24);
  const dots: Dot[] = [];
  const lines: Line[] = [];
  const base = -0.74;
  const height = 1.46;
  const tiers = 4;
  // Each tier flares out at its hem, then draws in under the next one.
  const radius = (t: number) => ((1 - t) * 0.74 + 0.03) * (1.08 - 0.42 * ((t * tiers) % 1));

  for (const i of range(520)) {
    const t = 1 - Math.sqrt(1 - (i + 0.5) / 520) * 0.995;
    dots.push({ at: polar(radius(t) * (0.86 + random() * 0.14), i * GOLDEN, base + t * height), color: 1, size: 1.5 + random() * 1.1 });
  }
  for (const tier of range(tiers)) {
    const t = tier / tiers;
    lines.push({
      points: range(73).map((i) => {
        const a = (i / 72) * TAU;
        return polar(radius(t) * (1 + 0.05 * Math.cos(a * 9)), a, base + t * height - 0.035 * Math.cos(a * 9));
      }),
      color: 1,
      width: 1.6,
    });
    // Boughs sweeping down from the trunk to the hem.
    const boughs = 30 - tier * 5;
    const top = t + 0.92 / tiers;
    for (const i of range(boughs)) {
      const a = (i / boughs) * TAU;
      lines.push({
        points: range(6).map((j) => {
          const k = j / 5;
          return polar(radius(top) * 0.35 + (radius(t) - radius(top) * 0.35) * Math.pow(k, 1.25), a, base + (top + (t - top) * k) * height);
        }),
        color: 1,
      });
    }
  }
  const garland = (t: number, offset = 0) => polar(radius(t) * 1.05 + 0.015, t * TAU * 5.5 + offset, base + t * height);
  lines.push({ points: range(181).map((i) => garland(0.02 + (i / 180) * 0.93)), color: 2, width: 1.6, pulse: true });
  for (const i of range(38)) {
    const t = 0.03 + 0.9 * (1 - Math.sqrt(1 - (i + 0.5) / 38));
    dots.push({ at: garland(t, Math.PI), color: ([0, 3, 0, 2] as const)[i % 4], size: 4.2, twinkle: true });
  }
  for (const z of [-0.035, 0.035]) lines.push({ points: star(0, 0.86, z, 0.17, 0.07, 5), color: 3, width: 2 });
  dots.push({ at: [0, 0.86, 0], color: 3, size: 8, twinkle: true });
  for (const i of range(6)) lines.push({ points: [polar(0.08, (i / 6) * TAU, -0.96), polar(0.07, (i / 6) * TAU, base)], color: 3 });

  // Two presents at its foot.
  for (const [x, z, s, color] of [[0.6, 0.42, 0.13, 0], [-0.52, 0.56, 0.1, 2]] as [number, number, number, Color][]) {
    const y = -0.96;
    const square = (h: number): Vec[] => [[x - s, h, z - s], [x + s, h, z - s], [x + s, h, z + s], [x - s, h, z + s], [x - s, h, z - s]];
    lines.push({ points: square(y), color }, { points: square(y + s * 1.8), color });
    for (const [px, , pz] of square(y).slice(0, 4)) lines.push({ points: [[px, y, pz], [px, y + s * 1.8, pz]], color });
    lines.push({ points: [[x, y + s * 1.8, z - s], [x, y + s * 1.8, z + s]], color: 3 }, { points: [[x - s, y + s * 1.8, z], [x + s, y + s * 1.8, z]], color: 3 });
  }
  return { dots, lines, motion: "spin" };
}

function year(): Model {
  // The year being welcomed: next year's number until midnight on the 31st.
  const now = new Date();
  const text = String(now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear());
  const w = 240;
  const h = 96;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const dots: Dot[] = [];
  if (ctx) {
    ctx.font = `800 100px ${getComputedStyle(document.body).getPropertyValue("--font-bricolage") || "sans-serif"}, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, w / 2, h / 2 + 4, w - 8);
    const { data } = ctx.getImageData(0, 0, w, h);
    const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 128;
    const step = 4;
    for (let y = 1; y < h; y += step) {
      for (let x = 1; x < w; x += step) {
        if (!inside(x, y)) continue;
        const edge = !(inside(x - step, y) && inside(x + step, y) && inside(x, y - step) && inside(x, y + step));
        const px = ((x - w / 2) / w) * 2.5;
        const py = ((h / 2 - y) / w) * 2.9 - 0.02;
        dots.push({ at: [px, py, 0.1], color: edge ? 3 : 0, size: 3 });
        // The outline goes back into the distance, to give the numerals some depth.
        if (edge) dots.push({ at: [px, py, 0], color: 1, size: 1.6 }, { at: [px, py, -0.1], color: 1, size: 1.3 });
      }
    }
  }
  return {
    dots,
    lines: [
      { points: ring(1.12, -0.7, 64), color: 2, pulse: true, width: 1.4 },
      { points: ring(0.94, -0.78, 64), color: 0 },
    ],
    motion: "swing",
    effect: "fireworks",
  };
}

function lanternAt(cx: number, cy: number, cz: number, s: number, ribs: number): Pick<Model, "dots" | "lines"> {
  const place = ([x, y, z]: Vec): Vec => [cx + x * s, cy + y * s, cz + z * s];
  const bulge = (y: number) => 0.24 + 0.46 * Math.sqrt(Math.max(0, 1 - (y / 0.56) ** 2));
  const lines: Line[] = [];
  const dots: Dot[] = [];
  for (const i of range(ribs)) {
    const a = (i / ribs) * TAU;
    lines.push({ points: range(17).map((j) => { const y = -0.52 + (j / 16) * 1.04; return place(polar(bulge(y), a, y)); }), color: 0, width: 1.5 });
  }
  for (const y of [-0.52, -0.3, 0, 0.3, 0.52]) lines.push({ points: ring(bulge(y), y, 36).map(place), color: Math.abs(y) > 0.5 ? 1 : 0, width: Math.abs(y) > 0.5 ? 2.2 : 1 });
  for (const [r, y] of [[0.2, 0.62], [0.2, -0.62]]) lines.push({ points: ring(r, y, 24).map(place), color: 1, width: 2.2 });
  lines.push({ points: [place([0, 0.62, 0]), place([0, 0.92, 0])], color: 1 });
  for (const i of range(9)) {
    const a = (i / 9) * TAU;
    lines.push({ points: range(7).map((j) => place(polar(0.05 + 0.045 * Math.sin(j * 0.9), a + j * 0.1, -0.64 - j * 0.07))), color: 1 });
  }
  const random = seeded(Math.round(88 + cx * 100));
  for (const i of range(Math.round(150 * s))) {
    const y = -0.42 + random() * 0.84;
    dots.push({ at: place(polar(bulge(y) * (0.15 + random() * 0.8), i * GOLDEN, y)), color: i % 3 ? 3 : 2, size: 1.2 + random() * 1.2, twinkle: i % 4 === 0 });
  }
  dots.push({ at: place([0, 0, 0]), color: 3, size: 10 * s, twinkle: true });
  return { dots, lines };
}

function heart(): Model {
  const outline = (t: number): [number, number] => [
    (16 * Math.sin(t) ** 3) / 18,
    (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 18 + 0.1,
  ];
  const lines: Line[] = [];
  const dots: Dot[] = [];
  const random = seeded(214);
  const depth = 0.36;
  for (const i of range(9)) {
    const z = -depth + (i / 8) * depth * 2;
    const s = Math.sqrt(Math.max(0, 1 - (z / (depth * 1.03)) ** 2)) * 0.96;
    lines.push({ points: range(65).map((j) => { const [x, y] = outline((j / 64) * TAU); return [x * s, y * s, z]; }), color: i === 4 ? 0 : 1, width: i === 4 ? 2.4 : 1, pulse: i === 4 });
  }
  for (const i of range(360)) {
    const s = Math.sqrt(random());
    const [x, y] = outline(random() * TAU);
    const z = depth * Math.sqrt(Math.max(0, 1 - s * s)) * (i % 2 ? 1 : -1);
    dots.push({ at: [x * s, y * s, z], color: i % 7 === 0 ? 3 : 0, size: 1.2 + random() * 1.4, twinkle: i % 9 === 0 });
  }
  lines.push({ points: ring(1.12, 0, 72).map(([x, , z]) => [x, x * 0.32 - 0.05, z * 0.75]), color: 2, width: 1.4, pulse: true });
  return { dots, lines, motion: "spin", effect: "heartbeat" };
}

function crescent(): Model {
  const lines: Line[] = [];
  const dots: Dot[] = [];
  const random = seeded(1447);
  const R = 0.86;
  const r = 0.7;
  const [ox, oy] = [0.3, 0.14];
  const inMoon = (x: number, y: number) => x * x + y * y < R * R && (x - ox) ** 2 + (y - oy) ** 2 > r * r;
  // Outer arc one way, inner arc back, kept to where each bounds the crescent.
  const d = Math.hypot(ox, oy);
  const facing = Math.atan2(oy, ox);
  const outerCut = Math.acos((d * d + R * R - r * r) / (2 * d * R));
  const innerCut = Math.acos((r * r - R * R + d * d) / (2 * d * r) * -1);
  const rim = (z: number): Vec[] => [
    ...range(49).map((i): Vec => { const a = facing + outerCut + (i / 48) * (TAU - 2 * outerCut); return [Math.cos(a) * R, Math.sin(a) * R, z]; }),
    ...range(41).map((i): Vec => { const a = facing - innerCut - (i / 40) * (TAU - 2 * innerCut); return [ox + Math.cos(a) * r, oy + Math.sin(a) * r, z]; }),
  ];
  const front = rim(0.09);
  const back = rim(-0.09);
  lines.push({ points: front, color: 1, width: 2, pulse: true }, { points: back, color: 1 });
  for (let i = 0; i < front.length; i += 4) lines.push({ points: [front[i], back[i]], color: 1 });
  while (dots.length < 340) {
    const x = (random() * 2 - 1) * R;
    const y = (random() * 2 - 1) * R;
    if (!inMoon(x, y)) continue;
    dots.push({ at: [x, y, (random() - 0.5) * 0.18], color: dots.length % 4 === 0 ? 3 : 1, size: 1.2 + random() * 1.5, twinkle: dots.length % 8 === 0 });
  }
  for (const z of [-0.05, 0.05]) lines.push({ points: star(0.34, 0.2, z, 0.25, 0.115, 8, Math.PI / 8), color: 0, width: 1.8 });
  dots.push({ at: [0.34, 0.2, 0], color: 3, size: 7, twinkle: true });
  const lamp = lanternAt(0.62, -0.5, 0, 0.3, 6);
  lines.push(...lamp.lines, { points: ring(0.92, -0.98, 56), color: 2 });
  dots.push(...lamp.dots);
  return { dots, lines, motion: "swing" };
}

function egg(): Model {
  const radius = (y: number) => 0.68 * Math.sqrt(Math.max(0, 1 - (y / 0.92) ** 2)) * (1 - 0.2 * y);
  const lines: Line[] = [];
  const dots: Dot[] = [];
  for (const y of [-0.72, -0.44, -0.12, 0.2, 0.5, 0.74]) lines.push({ points: ring(radius(y), y, 56), color: 0, width: 1.6 });
  for (const [from, to, color, teeth] of [[-0.44, -0.12, 1, 12], [0.2, 0.5, 3, 10]] as [number, number, Color, number][]) {
    lines.push({ points: range(teeth * 2 + 1).map((i) => { const y = i % 2 ? to : from; return polar(radius(y), (i / (teeth * 2)) * TAU, y); }), color, width: 2, pulse: true });
  }
  // The shell itself: a cage of curves from tip to base.
  const shell = (i: number, n: number) => range(33).map((j): Vec => { const y = -0.92 * Math.cos((j / 32) * Math.PI); return polar(radius(y), (i / n) * TAU, y); });
  for (const i of range(16)) lines.push({ points: shell(i, 16), color: 0, width: i % 4 ? 1 : 1.6 });
  // Polka dots around the middle, speckles everywhere.
  for (const i of range(14)) {
    const a = (i / 14) * TAU;
    for (const j of range(9)) {
      const y = 0.04 + Math.sin((j / 8) * TAU) * (j === 8 ? 0 : 0.055);
      dots.push({ at: polar(radius(y), a + (j === 8 ? 0 : Math.cos((j / 8) * TAU) * 0.085), y), color: 2, size: j === 8 ? 3.4 : 2 });
    }
  }
  const random = seeded(33);
  for (const i of range(260)) {
    const y = -0.9 + random() * 1.8;
    dots.push({ at: polar(radius(y), i * GOLDEN, y), color: ([0, 1, 2, 3] as const)[i % 4], size: 1.1 + random(), twinkle: i % 12 === 0 });
  }
  // A nest to sit in.
  for (const i of range(5)) lines.push({ points: range(65).map((j) => { const a = (j / 64) * TAU; return polar(0.5 + i * 0.05 + 0.035 * Math.sin(a * 7 + i * 1.7), a, -0.92 + i * 0.045 + 0.025 * Math.cos(a * 5 + i)); }), color: 1 });
  return { dots, lines, motion: "spin" };
}

export const models: Record<SeasonId, () => Model> = {
  christmas: tree,
  newyear: year,
  valentine: heart,
  eid: crescent,
  easter: egg,
};
