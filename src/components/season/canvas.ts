import { seasons, type SeasonId } from "@/lib/seasons";

export type Scene = {
  /** Size in CSS pixels, and canvas pixels per CSS pixel. */
  width: number;
  height: number;
  ratio: number;
  /** The season's four glow colours for the current theme. */
  glow: readonly string[];
  dark: boolean;
};

type Options = {
  season: SeasonId;
  /** Sits on a dark panel whatever the theme. */
  onDark?: boolean;
  maxPixelRatio: number;
  /** Frames per second at most; the display's own rate when left out. */
  fps?: number;
  /** Called on start and whenever the size or theme changes. */
  layout: (scene: Scene) => void;
  /** Paints a frame. Leave out for a drawing that never moves. */
  paint?: (time: number, delta: number) => void;
};

// Watches the real frame rate. A device that can't hold about 40 frames a second for a
// full second gets the light version: no particles and a steady garland, so scrolling
// stays smooth (see `data-season-lite` in globals.css). The first moments are skipped,
// while the page is still loading.
let slow = 0;
let previous = 0;
function watchSpeed(now: number) {
  const gap = now - previous;
  if (gap <= 0) return;
  previous = now;
  if (now < 2500 || gap > 250) return;
  slow = Math.max(0, slow + (gap > 25 ? gap : -gap * 2));
  if (slow > 1000) document.documentElement.setAttribute("data-season-lite", "");
}

// Sizes a canvas to its box and animates it only while it can be seen. Visitors who
// prefer reduced motion get one still frame. Returns a function that stops it.
export function animate(canvas: HTMLCanvasElement, { season, onDark = false, maxPixelRatio, fps, layout, paint }: Options) {
  const root = document.documentElement;
  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  let size = "";
  let frame = 0;
  let visible = false;
  let last = 0;
  let clock = 0;

  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    watchSpeed(now);
    if (last && fps && now - last < 1000 / fps - 4) return;
    const delta = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    clock += delta;
    paint?.(clock, delta);
  }

  function update() {
    cancelAnimationFrame(frame);
    if (!size || !visible || document.hidden || !paint) return;
    last = 0;
    // The still frame is taken a few seconds in, once the entrance has settled.
    if (still.matches) paint(4, 4);
    else frame = requestAnimationFrame(tick);
  }

  function build() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    size = `${width}x${height}`;
    const ratio = Math.min(window.devicePixelRatio || 1, maxPixelRatio);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const dark = onDark || root.getAttribute("data-theme") === "dark";
    layout({ width, height, ratio, dark, glow: seasons[season][dark ? "dark" : "light"].glow });
    update();
  }

  const resize = new ResizeObserver(() => {
    if (size !== `${canvas.clientWidth}x${canvas.clientHeight}`) build();
  });
  resize.observe(canvas);
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    update();
  });
  seen.observe(canvas);
  const theme = new MutationObserver(build);
  theme.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  document.addEventListener("visibilitychange", update);
  still.addEventListener("change", update);

  return () => {
    cancelAnimationFrame(frame);
    resize.disconnect();
    seen.disconnect();
    theme.disconnect();
    document.removeEventListener("visibilitychange", update);
    still.removeEventListener("change", update);
  };
}

/* ---- WebGL ------------------------------------------------------------------- */

// Geometry is uploaded once; after that each frame only sends the time and a few
// numbers, and the graphics chip does the moving and glowing. (Drawing the same
// thing with 2D canvas calls took phones down to a dozen frames a second.)

export function openGL(canvas: HTMLCanvasElement) {
  return canvas.getContext("webgl", { alpha: true, antialias: false, depth: false, premultipliedAlpha: true });
}

export type Program = {
  use: () => void;
  set: (name: string, ...values: number[]) => void;
  setColors: (colors: readonly string[]) => void;
  draw: () => void;
};

/** A shader with its geometry. `layout` lists attribute names and sizes in order. */
export function program(
  gl: WebGLRenderingContext,
  vertex: string,
  fragment: string,
  layout: [name: string, size: number][],
  data: number[],
  /** Vertices come in fours, each a rectangle, instead of one per point. */
  quads = false
): Program | null {
  const id = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, `precision highp float;\n${source}`);
    gl.compileShader(shader);
    gl.attachShader(id, shader);
  }
  gl.linkProgram(id);
  if (!gl.getProgramParameter(id, gl.LINK_STATUS)) {
    if (!gl.isContextLost()) console.error("Season shader failed:", gl.getProgramInfoLog(id));
    return null;
  }

  const stride = layout.reduce((sum, [, size]) => sum + size, 0);
  const vertices = data.length / stride;
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
  const corners = quads ? gl.createBuffer() : null;
  if (corners) {
    const order = new Uint16Array((vertices / 4) * 6);
    for (let i = 0; i < vertices / 4; i++) order.set([0, 1, 2, 2, 1, 3].map((c) => c + i * 4), i * 6);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, corners);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, order, gl.STATIC_DRAW);
  }
  const uniforms = new Map<string, WebGLUniformLocation | null>();
  const at = (name: string) => {
    if (!uniforms.has(name)) uniforms.set(name, gl.getUniformLocation(id, name));
    return uniforms.get(name) ?? null;
  };

  return {
    use() {
      gl.useProgram(id);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      let offset = 0;
      for (const [name, size] of layout) {
        const slot = gl.getAttribLocation(id, name);
        if (slot >= 0) {
          gl.enableVertexAttribArray(slot);
          gl.vertexAttribPointer(slot, size, gl.FLOAT, false, stride * 4, offset * 4);
        }
        offset += size;
      }
    },
    set(name, ...v) {
      if (v.length === 1) gl.uniform1f(at(name), v[0]);
      else if (v.length === 2) gl.uniform2f(at(name), v[0], v[1]);
      else gl.uniform4f(at(name), v[0], v[1], v[2], v[3]);
    },
    setColors(colors) {
      const rgb = colors.flatMap((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255));
      gl.uniform3fv(at("colors"), rgb);
    },
    draw() {
      if (corners) {
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, corners);
        gl.drawElements(gl.TRIANGLES, (vertices / 4) * 6, gl.UNSIGNED_SHORT, 0);
      } else gl.drawArrays(gl.POINTS, 0, vertices);
    },
  };
}

/** Glow adds up like light in the dark; on a light page it has to paint like ink. */
export function startFrame(gl: WebGLRenderingContext, dark: boolean) {
  gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, dark ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA);
}

// Picks a glow colour by number (WebGL 1 can't index a uniform array freely).
export const PICK = `
uniform vec3 colors[4];
vec3 pick(float i) { return i < 0.5 ? colors[0] : i < 1.5 ? colors[1] : i < 2.5 ? colors[2] : colors[3]; }
`;
