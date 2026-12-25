import type { SeasonId } from "@/lib/seasons";

// Small flat shapes shared by the falling particles and the string of lights.
// Each draws around the origin, about `r` in radius, in the current fill and stroke.

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

export function snowflake(ctx: Ctx, r: number) {
  ctx.lineWidth = r * 0.13;
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    ctx.moveTo(0, 0);
    ctx.lineTo(c * r, s * r);
    for (const [at, len] of [[0.45, 0.34], [0.72, 0.22]]) {
      for (const side of [-1, 1]) {
        ctx.moveTo(c * r * at, s * r * at);
        ctx.lineTo(c * r * at + Math.cos(a + side * 0.95) * r * len, s * r * at + Math.sin(a + side * 0.95) * r * len);
      }
    }
  }
  ctx.stroke();
}

export function heart(ctx: Ctx, r: number) {
  ctx.beginPath();
  ctx.moveTo(0, r * 0.9);
  ctx.bezierCurveTo(-r * 1.5, -r * 0.1, -r * 0.8, -r * 1.15, 0, -r * 0.4);
  ctx.bezierCurveTo(r * 0.8, -r * 1.15, r * 1.5, -r * 0.1, 0, r * 0.9);
  ctx.fill();
}

export function star(ctx: Ctx, r: number, tips: number, inner: number) {
  ctx.beginPath();
  for (let i = 0; i < tips * 2; i++) {
    const a = (i / (tips * 2)) * TAU - Math.PI / 2;
    const d = i % 2 ? r * inner : r;
    ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
  }
  ctx.closePath();
  ctx.fill();
}

export function moon(ctx: Ctx, r: number) {
  ctx.beginPath();
  ctx.arc(0, 0, r, 0.75, TAU - 0.75);
  ctx.arc(r * 0.42, 0, r * 0.76, TAU - 1.13, 1.13, true);
  ctx.fill();
}

export function petal(ctx: Ctx, r: number) {
  ctx.beginPath();
  ctx.moveTo(0, r);
  ctx.bezierCurveTo(-r * 1.1, r * 0.2, -r * 0.7, -r, 0, -r * 0.7);
  ctx.bezierCurveTo(r * 0.7, -r, r * 1.1, r * 0.2, 0, r);
  ctx.fill();
}

function capsule(ctx: Ctx, w: number, h: number) {
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, w / 2);
  ctx.fill();
}

// What hangs from the string of lights: drawn from the cord (0, 0) downwards.
// `a` and `b` are the piece's main and trim colours.
export const hangings: Record<SeasonId, { every: number; draw: (ctx: Ctx, r: number, a: string, b: string, i: number) => void }> = {
  christmas: {
    every: 30,
    draw(ctx, r, a, b) {
      ctx.fillStyle = b;
      ctx.fillRect(-r * 0.3, 0, r * 0.6, r * 0.55);
      ctx.fillStyle = a;
      ctx.translate(0, r * 1.5);
      capsule(ctx, r * 1.05, r * 2);
    },
  },
  newyear: {
    every: 32,
    draw(ctx, r, a, b, i) {
      ctx.fillStyle = a;
      ctx.beginPath();
      if (i % 2) {
        ctx.moveTo(0, 0);
        ctx.lineTo(r * 0.75, r * 1.1);
        ctx.lineTo(0, r * 2.4);
        ctx.lineTo(-r * 0.75, r * 1.1);
      } else ctx.arc(0, r * 1.1, r * 0.8, 0, TAU);
      ctx.fill();
      ctx.fillStyle = b;
      ctx.fillRect(-r * 0.12, r * 0.9, r * 0.24, r * 0.4);
    },
  },
  valentine: {
    every: 34,
    draw(ctx, r, a, b, i) {
      ctx.fillStyle = i % 3 ? a : b;
      ctx.translate(0, r * 1.3);
      heart(ctx, r * (i % 3 ? 1 : 0.75));
    },
  },
  eid: {
    every: 46,
    draw(ctx, r, a, b, i) {
      ctx.strokeStyle = b;
      ctx.lineWidth = 1;
      const drop = r * (i % 2 ? 1.1 : 0.4);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, drop);
      ctx.stroke();
      ctx.fillStyle = i % 2 ? b : a;
      ctx.translate(0, drop + r * 1.05);
      if (i % 2) moon(ctx, r * 1.05);
      else star(ctx, r * 1.05, 8, 0.58);
    },
  },
  easter: {
    every: 36,
    draw(ctx, r, a, b) {
      ctx.fillStyle = a;
      ctx.translate(0, r * 1.45);
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.95, r * 1.3, 0, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = b;
      ctx.lineWidth = r * 0.28;
      ctx.beginPath();
      for (let k = 0; k <= 4; k++) ctx.lineTo(-r * 0.84 + k * r * 0.42, k % 2 ? r * 0.22 : -r * 0.18);
      ctx.stroke();
    },
  },
};
