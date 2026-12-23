import { coverScale } from '../layout.js';

/**
 * The printing press. A scene is drawn in four plates (teal, mustard, magenta, black key), each
 * a flat single-ink canvas, then laid on cream paper with `multiply` and a small misregistration,
 * so crossing inks overprint to real third colours and keylines stay crisp while colour slips
 * under them. Every drawing call takes design units; the plate maps them to the screen.
 */

export const C = {
  paper: '#F3E8CE', paperDeep: '#E4D3AA', ink: '#17120F', teal: '#0C8087', mustard: '#EFAE1F', magenta: '#DF1F78',
  green: '#0B5710', vermilion: '#D1150F', midnight: '#0A1040', tealTint: '#7FB4AA', mustardTint: '#F1CB76', magentaTint: '#E983A3', cream: '#FFF6DC',
};

/** A small seeded random number generator, so a scene is the same every time. */
export function rng(seed) {
  let h = 1779033703 ^ String(seed).length;
  for (let i = 0; i < String(seed).length; i += 1) { h = Math.imul(h ^ String(seed).charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  let a = (h ^ (h >>> 16)) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------------------------------------------------------------- shapes (point lists) */
export const rectPts = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
export function circlePts(cx, cy, r, n = Math.max(28, Math.round(r * 0.9)), a0 = 0, a1 = Math.PI * 2) {
  const out = []; const full = Math.abs(a1 - a0 - Math.PI * 2) < 1e-6;
  const steps = full ? n : Math.max(6, Math.round(n * (a1 - a0) / (Math.PI * 2)));
  for (let i = 0; i < (full ? n : steps + 1); i += 1) { const a = a0 + (a1 - a0) * (i / (full ? n : steps)); out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return out;
}
export const ellipsePts = (cx, cy, rx, ry, n = Math.max(28, Math.round(Math.max(rx, ry) * 0.9))) => Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * Math.PI * 2) * rx, cy + Math.sin((i / n) * Math.PI * 2) * ry]);
/** Rectangle with a round top (an arched window). */
export function archPts(x, y, w, h) {
  const r = w / 2;
  return [[x, y + h], [x, y + r], ...circlePts(x + r, y + r, r, 36, Math.PI, Math.PI * 2), [x + w, y + h]];
}
export const sector = (cx, cy, r, a0, a1) => [[cx, cy], ...circlePts(cx, cy, r, 60, a0, a1)];
export function shear(pts, k, y0 = 0) { return pts.map(([x, y]) => [x + (y - y0) * k, y]); }
export function rot(pts, a, cx = 0, cy = 0) { const c = Math.cos(a); const s = Math.sin(a); return pts.map(([x, y]) => [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c]); }
export const move = (pts, dx, dy) => pts.map(([x, y]) => [x + dx, y + dy]);
export function bbox(pts) { let x0 = 1e9; let y0 = 1e9; let x1 = -1e9; let y1 = -1e9; for (const [x, y] of pts) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0 }; }
export function area(pts) { let a = 0; for (let i = 0; i < pts.length; i += 1) { const [x1, y1] = pts[i]; const [x2, y2] = pts[(i + 1) % pts.length]; a += x1 * y2 - x2 * y1; } return Math.abs(a / 2); }
/** A smooth closed curve through points (Catmull-Rom), flattened. */
export function smooth(pts, closed = true, seg = 8) {
  const n = pts.length; const out = [];
  const at = (i) => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i += 1) {
    const p0 = at(i - 1); const p1 = at(i); const p2 = at(i + 1); const p3 = at(i + 2);
    for (let k = 0; k < seg; k += 1) {
      const t = k / seg; const t2 = t * t; const t3 = t2 * t;
      out.push([0, 1].map((d) => 0.5 * ((2 * p1[d]) + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3)));
    }
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}

/* ---------------------------------------------------------------- noise */
function noiseTable(rand) { const t = new Float32Array(256); for (let i = 0; i < 256; i += 1) t[i] = rand(); return t; }
function sample(t, s, period) {
  const u = s / period; const i = Math.floor(u); const f = u - i; const k = f * f * (3 - 2 * f);
  return t[((i % 256) + 256) % 256] * (1 - k) + t[(((i + 1) % 256) + 256) % 256] * k;
}

/** Subdivide a closed polygon every `step` design px and push each point along its normal. */
export function roughen(pts, t, amp, step = 5, period = 24, closed = true) {
  if (amp <= 0) return pts;
  const out = []; const n = pts.length; let s = 0;
  const edges = closed ? n : n - 1;
  for (let i = 0; i < edges; i += 1) {
    const a = pts[i]; const b = pts[(i + 1) % n];
    const dx = b[0] - a[0]; const dy = b[1] - a[1]; const len = Math.hypot(dx, dy) || 1;
    const k = Math.max(1, Math.round(len / step));
    const nx = -dy / len; const ny = dx / len;
    for (let j = 0; j < k; j += 1) {
      const u = j / k; const o = (sample(t, s + u * len, period) * 2 - 1) * amp;
      out.push([a[0] + dx * u + nx * o, a[1] + dy * u + ny * o]);
    }
    s += len;
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}

function tracePath(ctx, pts, closed = true) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  if (closed) ctx.closePath();
}

/* ---------------------------------------------------------------- one plate */
class Plate {
  constructor(name, ctx, color, rand, table, angle) { this.name = name; this.ctx = ctx; this.color = color; this.rand = rand; this.table = table; this.angle = angle; }

  /** Cut-paper-and-print edge: roughened polygon with a hair of ink gain. */
  fill(pts, o = {}) {
    const { amp = this.name === 'ink' ? 0.6 : 0.9, alpha = 1, color = this.color, specks = true, step = 5 } = o;
    const r = roughen(pts, this.table, amp, step);
    const c = this.ctx; c.save(); c.globalAlpha = alpha; c.fillStyle = color; c.strokeStyle = color; c.lineWidth = 0.4; c.lineJoin = 'round';
    tracePath(c, r); c.fill(); c.stroke();
    c.restore();
    if (specks && alpha >= 0.9) this.speck(r);
    return r;
  }

  /** Remove ink: paper shows through. */
  knock(pts, o = {}) {
    const { amp = 0.6 } = o; const r = roughen(pts, this.table, amp);
    const c = this.ctx; c.save(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; tracePath(c, r); c.fill(); c.restore();
    return r;
  }

  /** Small cream flecks where the ink did not take: about one per 4000 design px squared. */
  speck(pts) {
    const a = area(pts); const n = Math.min(60, Math.floor(a / 4000)); if (n < 1) return;
    const b = bbox(pts); const c = this.ctx; c.save(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000';
    tracePath(c, pts);
    let placed = 0; let tries = 0;
    while (placed < n && tries < n * 6) {
      tries += 1;
      const x = b.x0 + this.rand() * b.w; const y = b.y0 + this.rand() * b.h;
      const m = c.getTransform();
      if (!c.isPointInPath(m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f)) continue;
      placed += 1;
      c.beginPath();
      if (this.rand() < 0.15) { c.lineWidth = 2; c.strokeStyle = '#000'; c.moveTo(x, y); c.lineTo(x + 4 + this.rand() * 10, y + (this.rand() - 0.5) * 3); c.stroke(); } else { c.arc(x, y, 0.5 + this.rand() * 1.1, 0, 7); c.fill(); }
    }
    c.restore();
  }

  /** A rotated grid of dots clipped to a shape: the only tone this press has. */
  dots(pts, o = {}) {
    const { angle = this.angle, pitch = 7, cov = () => 0.5, color = this.color, alpha = 1, erase = false } = o;
    const c = this.ctx; const b = bbox(pts);
    c.save(); c.fillStyle = erase ? '#000' : color; c.globalAlpha = alpha; if (erase) c.globalCompositeOperation = 'destination-out'; tracePath(c, pts); c.clip();
    const a = (angle * Math.PI) / 180; const ca = Math.cos(a); const sa = Math.sin(a);
    // bounds of the box in the rotated frame
    const corners = [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]].map(([x, y]) => [x * ca + y * sa, -x * sa + y * ca]);
    const u0 = Math.floor(Math.min(...corners.map((q) => q[0])) / pitch) - 1; const u1 = Math.ceil(Math.max(...corners.map((q) => q[0])) / pitch) + 1;
    const v0 = Math.floor(Math.min(...corners.map((q) => q[1])) / pitch) - 1; const v1 = Math.ceil(Math.max(...corners.map((q) => q[1])) / pitch) + 1;
    c.beginPath();
    for (let v = v0; v <= v1; v += 1) {
      for (let u = u0; u <= u1; u += 1) {
        const px = u * pitch; const py = v * pitch;
        const x = px * ca - py * sa; const y = px * sa + py * ca;
        if (x < b.x0 - pitch || x > b.x1 + pitch || y < b.y0 - pitch || y > b.y1 + pitch) continue;
        const k = cov(x, y); if (!(k > 0.04)) continue;
        const r = pitch * 0.5 * Math.sqrt(Math.min(1, k)) * 1.12;
        c.moveTo(x + r, y); c.arc(x, y, r, 0, 6.2832);
      }
    }
    c.fill(); c.restore();
  }

  /** A stroked line with a little wobble. */
  line(pts, w = 3, o = {}) {
    const { amp = 0.5, color = this.color, cap = 'round', alpha = 1 } = o;
    const c = this.ctx; const r = roughen(pts, this.table, amp, 6, 24, false);
    c.save(); c.strokeStyle = color; c.globalAlpha = alpha; c.lineWidth = w; c.lineCap = cap; c.lineJoin = 'round'; tracePath(c, r, false); c.stroke(); c.restore();
  }

  text(str, x, y, o = {}) {
    const { size = 40, font = 'Righteous', color = this.color, align = 'left', alpha = 1 } = o;
    const c = this.ctx; c.save(); c.fillStyle = color; c.globalAlpha = alpha; c.font = `${size}px ${font}, sans-serif`; c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillText(str, x, y); c.restore();
  }
}

/* ---------------------------------------------------------------- the press */
const OFFSET = { teal: [0, 0], mustard: [-3, 2], magenta: [3, -2], ink: [0, 0] };
const ANGLE = { teal: 15, mustard: 75, magenta: 45, ink: 45 };

const grainCache = {};
export function grainTile(seed = 'grain') {
  if (grainCache[seed]) return grainCache[seed];
  const size = 256; const cv = document.createElement('canvas'); cv.width = size; cv.height = size;
  const c = cv.getContext('2d'); const r = rng(seed);
  const img = c.createImageData(size, size);
  for (let i = 0; i < size * size; i += 1) {
    const n = (r() * 16 - 8) | 0;
    img.data[i * 4] = Math.max(0, Math.min(255, 243 + n)); img.data[i * 4 + 1] = Math.max(0, Math.min(255, 232 + n)); img.data[i * 4 + 2] = Math.max(0, Math.min(255, 206 + n)); img.data[i * 4 + 3] = 255;
  }
  c.putImageData(img, 0, 0);
  c.strokeStyle = 'rgba(216,199,156,0.06)'; c.lineWidth = 1;
  for (let i = 0; i < 220; i += 1) { const x = r() * size; const y = r() * size; const l = 6 + r() * 14; const a = r() * 6.28; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
  grainCache[seed] = cv;
  return cv;
}

/** Pixel size for a canvas of w x h css pixels, never more than ~2.2 million pixels. */
export function pixelScale(w, h, dprIn = globalThis.devicePixelRatio || 1) {
  let dpr = Math.min(dprIn, 2);
  while (w * h * dpr * dpr > 2.2e6 && dpr > 1) dpr = Math.max(1, dpr - 0.1);
  return dpr;
}

/**
 * Start a press for a w x h screen. `design` is the design space ({w,h}) that is scaled to cover
 * the screen. Returns the four plates and `compose(target)` which prints them onto a visible canvas.
 */
export function press(seed, w, h, design) {
  const dpr = pixelScale(w, h);
  const cw = Math.round(w * dpr); const ch = Math.round(h * dpr);
  const s = coverScale(design, w, h);
  const ox = (w - design.w * s) / 2; const oy = (h - design.h * s) / 2;
  const rand = rng(seed);
  const table = noiseTable(rand);
  const plates = {};
  for (const name of ['teal', 'mustard', 'magenta', 'ink']) {
    const cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    const ctx = cv.getContext('2d');
    ctx.setTransform(dpr * s, 0, 0, dpr * s, ox * dpr, oy * dpr);
    const p = new Plate(name, ctx, C[name], rng(`${seed}:${name}`), table, ANGLE[name]);
    p.sx = dpr * s; p.sy = dpr * s; p.canvas = cv;
    plates[name] = p;
  }
  const api = {
    ...plates, w, h, dpr, s, ox, oy, design, rand,
    /** Design-space corners of what is visible, so scenes can run to the edges. */
    view: { x0: -ox / s, y0: -oy / s, x1: (w - ox) / s, y1: (h - oy) / s },
    compose(target, { grain = true } = {}) {
      target.width = cw; target.height = ch;
      const c = target.getContext('2d');
      c.fillStyle = C.paper; c.fillRect(0, 0, cw, ch);
      c.globalCompositeOperation = 'multiply';
      for (const name of ['teal', 'mustard', 'magenta', 'ink']) {
        const [dx, dy] = OFFSET[name]; c.drawImage(plates[name].canvas, dx * dpr, dy * dpr);
      }
      if (grain) { c.globalAlpha = 0.5; c.fillStyle = c.createPattern(grainTile(), 'repeat'); c.save(); c.scale(dpr, dpr); c.fillRect(0, 0, w, h); c.restore(); c.globalAlpha = 1; }
      c.globalCompositeOperation = 'source-over';
      for (const p of Object.values(plates)) { p.canvas.width = 1; p.canvas.height = 1; }
    },
  };
  return api;
}

/** Every plate at once (a shape that all inks share, like a paper-white window). */
export function all(pr, fn) { for (const n of ['teal', 'mustard', 'magenta', 'ink']) fn(pr[n], n); }
/** Light on a dark scene: dots knocked out of every dark plate so the paper shows through. */
export function lightDots(pr, pts, o, plates = ['teal', 'magenta', 'ink']) { for (const n of plates) pr[n]?.dots(pts, { ...o, erase: true }); }
export function knockAll(pr, pts, amp) { for (const n of ['teal', 'mustard', 'magenta', 'ink']) pr[n]?.knock(pts, { amp }); }
