// Sycamore bark, drawn once into a canvas: a stretched Voronoi field of
// rounded plates whose shared edges wobble the same way from both sides, so
// neighbours interlock like bark instead of pebbles. Ported from the approved
// mockup (docs/mockups/website/bark.html). Pure functions, no DOM state.

export type Pt = [number, number];

export type Plate = {
  cx: number;
  cy: number;
  bbox: [number, number, number, number];
  drawn: Path2D;
  hole: Path2D;
  ci: number;
  spin: number;
  seedR: number;
  /** Peel progress, 0 (flat) to 1 (gone). */
  p: number;
  peak: number;
  hold: number;
  dir: number;
  pin: boolean;
  enterAt: number;
  rest: number;
};

export type Field = { plates: Plate[]; plateAt: (x: number, y: number) => Plate | null };

export type Palette = {
  seam: string;
  edge: string;
  speck: [number, number, number];
  grainA: number;
  hi: string;
  lo: string;
  plates: [number, number, number][];
};

export const LIGHT: Palette = {
  seam: '#8a836a',
  edge: 'rgba(74,64,38,.3)',
  speck: [96, 88, 62],
  grainA: 0.08,
  hi: 'rgba(255,252,240,.26)',
  lo: 'rgba(80,70,40,.1)',
  plates: [
    [234, 228, 208],
    [205, 201, 163],
    [172, 181, 156],
    [205, 179, 138],
    [193, 189, 173],
    [221, 217, 190],
    [184, 176, 136],
    [226, 219, 196],
  ],
};

export const DARK: Palette = {
  seam: '#0b1c13',
  edge: 'rgba(0,0,0,.35)',
  speck: [8, 20, 14],
  grainA: 0.06,
  hi: 'rgba(255,255,255,.06)',
  lo: 'rgba(0,0,0,.12)',
  plates: [
    [28, 66, 46],
    [42, 86, 60],
    [21, 52, 36],
    [55, 99, 70],
    [31, 62, 45],
    [47, 82, 61],
    [36, 74, 52],
  ],
};

export const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function clip(poly: Pt[], mx: number, my: number, nx: number, ny: number): Pt[] {
  const out: Pt[] = [];
  for (let k = 0; k < poly.length; k++) {
    const a = poly[k];
    const b = poly[(k + 1) % poly.length];
    const da = (a[0] - mx) * nx + (a[1] - my) * ny;
    const db = (b[0] - mx) * nx + (b[1] - my) * ny;
    if (da <= 0) out.push(a);
    if ((da < 0 && db > 0) || (da > 0 && db < 0)) {
      const t = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}

function roundedPath(pts: Pt[]) {
  const p = new Path2D();
  const n = pts.length;
  const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const m = mid(pts[n - 1], pts[0]);
  p.moveTo(m[0], m[1]);
  for (let i = 0; i < n; i++) {
    const v = pts[i];
    const m2 = mid(pts[i], pts[(i + 1) % n]);
    p.quadraticCurveTo(v[0], v[1], m2[0], m2[1]);
  }
  p.closePath();
  return p;
}

function hash(a: number, b: number) {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35);
  h ^= h >>> 13;
  h = Math.imul(h, 0x27d4eb2f);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

function wiggle(poly: Pt[], cell: number): Pt[] {
  const out: Pt[] = [];
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    out.push(a);
    const ka = (Math.round(a[0] * 2) * 73856093) ^ (Math.round(a[1] * 2) * 19349663);
    const kb = (Math.round(b[0] * 2) * 73856093) ^ (Math.round(b[1] * 2) * 19349663);
    const flip = ka > kb;
    const k1 = flip ? kb : ka;
    const k2 = flip ? ka : kb;
    const P = flip ? b : a;
    const Q = flip ? a : b;
    const dx = Q[0] - P[0];
    const dy = Q[1] - P[1];
    const len = Math.hypot(dx, dy);
    if (len < cell * 0.22) continue;
    const nx = -dy / len;
    const ny = dx / len;
    const amp = Math.min(len * 0.16, cell * 0.14);
    const seg: Pt[] = [];
    for (let s2 = 1; s2 <= 3; s2++) {
      const t = s2 / 4;
      const o = (hash(k1 + s2 * 101, k2) - 0.5) * 2 * amp * Math.sin(Math.PI * t);
      seg.push([P[0] + dx * t + nx * o, P[1] + dy * t + ny * o]);
    }
    if (flip) seg.reverse();
    out.push(...seg);
  }
  return out;
}

export function field(W: number, H: number, cell: number, seed: number, stretch: number, nColors: number): Field {
  const r = rng(seed);
  const Hs = H / stretch;
  const cols = Math.ceil(W / cell) + 3;
  const rows = Math.ceil(Hs / cell) + 3;
  const pts: { x: number; y: number; i: number; j: number }[] = [];
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) pts.push({ x: (i - 1 + 0.5 + (r() - 0.5) * 0.92) * cell, y: (j - 1 + 0.5 + (r() - 0.5) * 0.92) * cell, i, j });
  const at = (i: number, j: number) => (i < 0 || j < 0 || i >= cols || j >= rows ? null : pts[j * cols + i]);
  const plates: Plate[] = [];
  const grid: (Plate | undefined)[] = new Array(pts.length);
  const B = cell * 2;
  for (const s of pts) {
    let poly: Pt[] = [
      [-B, -B],
      [W + B, -B],
      [W + B, Hs + B],
      [-B, Hs + B],
    ];
    for (let dj = -2; dj <= 2 && poly.length > 2; dj++)
      for (let di = -2; di <= 2; di++) {
        if (!di && !dj) continue;
        const q = at(s.i + di, s.j + dj);
        if (!q) continue;
        poly = clip(poly, (s.x + q.x) / 2, (s.y + q.y) / 2, q.x - s.x, q.y - s.y);
        if (poly.length < 3) break;
      }
    if (poly.length < 3) continue;
    poly = poly.map(([x, y]) => [x, y * stretch] as Pt);
    let x0 = Infinity;
    let y0 = Infinity;
    let x1 = -Infinity;
    let y1 = -Infinity;
    let cx = 0;
    let cy = 0;
    for (const [x, y] of poly) {
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
      cx += x;
      cy += y;
    }
    cx /= poly.length;
    cy /= poly.length;
    if (x1 < -4 || y1 < -4 || x0 > W + 4 || y0 > H + 4) {
      r();
      r();
      continue;
    }
    const wig = wiggle(poly, cell);
    const hole = new Path2D();
    wig.forEach(([x, y], k) => (k ? hole.lineTo(x, y) : hole.moveTo(x, y)));
    hole.closePath();
    const roll = r();
    const plate: Plate = {
      cx,
      cy,
      bbox: [Math.max(0, Math.floor(x0 - 6)), Math.max(0, Math.floor(y0 - 6)), Math.min(W, Math.ceil(x1 + 6)), Math.min(H, Math.ceil(y1 + 6))],
      drawn: roundedPath(wig),
      hole,
      ci: Math.floor(roll * nColors),
      spin: r() < 0.5 ? -1 : 1,
      seedR: roll,
      p: 0,
      peak: 0,
      hold: 0,
      dir: -Math.PI / 2,
      pin: false,
      enterAt: 0,
      rest: 0,
    };
    plates.push(plate);
    grid[s.j * cols + s.i] = plate;
  }
  // Nearest seed in stretched space = the plate that holds a point.
  const plateAt = (x: number, y: number) => {
    const ys = y / stretch;
    const gi = Math.floor(x / cell) + 1;
    const gj = Math.floor(ys / cell) + 1;
    let best: Plate | null = null;
    let bd = Infinity;
    for (let dj = -2; dj <= 2; dj++)
      for (let di = -2; di <= 2; di++) {
        const q = at(gi + di, gj + dj);
        if (!q) continue;
        const d = (q.x - x) ** 2 + (q.y - ys) ** 2;
        if (d < bd) {
          bd = d;
          best = grid[(gj + dj) * cols + gi + di] ?? null;
        }
      }
    return best;
  };
  return { plates, plateAt };
}

let noise: HTMLCanvasElement | null = null;
function grain() {
  if (noise) return noise;
  noise = document.createElement('canvas');
  noise.width = noise.height = 128;
  const c = noise.getContext('2d')!;
  const img = c.createImageData(128, 128);
  const r = rng(42);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = r() * 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  c.putImageData(img, 0, 0);
  return noise;
}

export const rgba = (c: [number, number, number], a: number) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;

export function paint(ctx: CanvasRenderingContext2D, plates: Plate[], W: number, H: number, pal: Palette, seed: number) {
  const r = rng(seed);
  ctx.fillStyle = pal.seam;
  ctx.fillRect(0, 0, W, H);
  for (const pl of plates) {
    const base = pal.plates[pl.ci % pal.plates.length];
    const [x0, y0, x1, y1] = pl.bbox;
    const w = x1 - x0;
    const h = y1 - y0;
    ctx.save();
    ctx.fillStyle = rgba(base, 1);
    ctx.fill(pl.drawn);
    ctx.clip(pl.drawn);
    const g = ctx.createLinearGradient(x0, y0, x0 + w * (0.4 + r() * 0.6), y1);
    g.addColorStop(0, pal.hi);
    g.addColorStop(1, pal.lo);
    ctx.fillStyle = g;
    ctx.fillRect(x0, y0, w, h);
    const n = 2 + Math.floor(r() * 4);
    for (let k = 0; k < n; k++) {
      const c = pal.plates[Math.floor(r() * pal.plates.length)];
      const mx = x0 + r() * w;
      const my = y0 + r() * h;
      const rad = 10 + r() * Math.max(w, h) * 0.38;
      const rg = ctx.createRadialGradient(mx, my, 0, mx, my, rad);
      rg.addColorStop(0, rgba(c, 0.55));
      rg.addColorStop(0.6, rgba(c, 0.25));
      rg.addColorStop(1, rgba(c, 0));
      ctx.fillStyle = rg;
      ctx.fillRect(mx - rad, my - rad, rad * 2, rad * 2);
    }
    ctx.fillStyle = rgba(pal.speck, 0.2);
    const sp = 4 + Math.floor(r() * 10);
    for (let k = 0; k < sp; k++) ctx.fillRect(x0 + r() * w, y0 + r() * h, 1.5 + r() * 3, 1 + r() * 0.6);
    ctx.restore();
    ctx.lineWidth = 1;
    ctx.strokeStyle = pal.edge;
    ctx.stroke(pl.drawn);
  }
  ctx.save();
  ctx.globalAlpha = pal.grainA;
  ctx.globalCompositeOperation = 'overlay';
  const pattern = ctx.createPattern(grain(), 'repeat');
  if (pattern) {
    ctx.fillStyle = pattern;
    ctx.fillRect(0, 0, W, H);
  }
  ctx.restore();
}

/** Every plate that covers a rectangle (in canvas coordinates), sampled on a 10px grid. */
export function platesUnder(f: Field, x0: number, y0: number, x1: number, y1: number, into: Set<Plate>) {
  for (let y = y0; y <= y1; y += 10)
    for (let x = x0; x <= x1; x += 10) {
      const pl = f.plateAt(x, y);
      if (pl) into.add(pl);
    }
}
