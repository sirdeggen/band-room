import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

/**
 * The Band Room icon, printed the way the game is: cream paper, a teal sleeve, a mustard record
 * overprinting it (multiply gives the bottle green where they cross), a magenta block a hair off
 * register, and three black shapes along the bottom (docs/DESIGN.md 6.9). No dependencies: a small
 * polygon rasteriser with 3 x 3 supersampling writes the PNGs.
 */
const root = path.resolve(import.meta.dirname, '..');

const PAPER = [243, 232, 206];
const INK = [23, 18, 15];
const TEAL = [12, 128, 135];
const MUSTARD = [239, 174, 31];
const MAGENTA = [223, 31, 120];

function create(w, h) { return { w, h, data: new Uint8ClampedArray(w * h * 4) }; }
function fillSolid(img, [r, g, b]) { for (let i = 0; i < img.data.length; i += 4) { img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255; } }

function inside(x, y, pts) {
  let c = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i += 1) {
    const [xi, yi] = pts[i]; const [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

/** Fill a polygon (pixel coordinates) with a colour; `multiply` overprints like ink on paper. */
function fillPoly(img, pts, [r, g, b], multiply = false) {
  const x0 = Math.max(0, Math.floor(Math.min(...pts.map((p) => p[0])))); const x1 = Math.min(img.w - 1, Math.ceil(Math.max(...pts.map((p) => p[0]))));
  const y0 = Math.max(0, Math.floor(Math.min(...pts.map((p) => p[1])))); const y1 = Math.min(img.h - 1, Math.ceil(Math.max(...pts.map((p) => p[1]))));
  const N = 3;
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      let hit = 0;
      for (let sy = 0; sy < N; sy += 1) for (let sx = 0; sx < N; sx += 1) if (inside(x + (sx + 0.5) / N, y + (sy + 0.5) / N, pts)) hit += 1;
      if (!hit) continue;
      const a = hit / (N * N); const i = (y * img.w + x) * 4;
      const sr = multiply ? (img.data[i] * r) / 255 : r; const sg = multiply ? (img.data[i + 1] * g) / 255 : g; const sb = multiply ? (img.data[i + 2] * b) / 255 : b;
      img.data[i] = img.data[i] * (1 - a) + sr * a; img.data[i + 1] = img.data[i + 1] * (1 - a) + sg * a; img.data[i + 2] = img.data[i + 2] * (1 - a) + sb * a; img.data[i + 3] = 255;
    }
  }
}

const circle = (cx, cy, r, n = 120) => Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * Math.PI * 2) * r, cy + Math.sin((i / n) * Math.PI * 2) * r]);
const rect = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
/** A hand-cut edge: every side wobbles a little, the same way every time. */
function rough(pts, amp) {
  const out = []; let s = 0;
  for (let i = 0; i < pts.length; i += 1) {
    const a = pts[i]; const b = pts[(i + 1) % pts.length]; const len = Math.hypot(b[0] - a[0], b[1] - a[1]); const k = Math.max(1, Math.round(len / 10));
    const nx = -(b[1] - a[1]) / len; const ny = (b[0] - a[0]) / len;
    for (let j = 0; j < k; j += 1) { const u = j / k; const o = Math.sin((s + u * len) / 17) * 0.6 + Math.sin((s + u * len) / 5.3) * 0.4; out.push([a[0] + (b[0] - a[0]) * u + nx * o * amp, a[1] + (b[1] - a[1]) * u + ny * o * amp]); }
    s += len;
  }
  return out;
}
/** A closed outline as a ring polygon, `w` thick. */
function outline(pts, w) {
  const out = []; const inner = [];
  const n = pts.length;
  for (let i = 0; i < n; i += 1) {
    const p = pts[(i + n - 1) % n]; const q = pts[(i + 1) % n]; const c = pts[i];
    const dx = q[0] - p[0]; const dy = q[1] - p[1]; const l = Math.hypot(dx, dy) || 1; const nx = -dy / l; const ny = dx / l;
    out.push([c[0] + nx * w / 2, c[1] + ny * w / 2]); inner.push([c[0] - nx * w / 2, c[1] - ny * w / 2]);
  }
  return [out, inner];
}

function drawScene(img, scale, ox, oy) {
  const S = (pts) => pts.map(([x, y]) => [ox + x * scale, oy + y * scale]);
  // teal sleeve with its top-left corner cut
  const sleeve = rough([[64 + 28, 64], [364, 64], [364, 364], [64, 364], [64, 64 + 28]], 2.2);
  fillPoly(img, S(sleeve), TEAL);
  // mustard record overprints it
  fillPoly(img, S(rough(circle(330, 300, 170), 1.6)), MUSTARD, true);
  fillPoly(img, S(circle(330, 300, 46)), INK);
  fillPoly(img, S(circle(330, 300, 9)), PAPER);
  // magenta block, a hair off register
  fillPoly(img, S(rough(rect(118 + 7, 118 - 6, 130, 130), 1.6)), MAGENTA, true);
  // three printed sounds
  fillPoly(img, S(rect(96, 400, 64, 64)), INK);
  fillPoly(img, S(circle(256, 432, 34)), INK);
  fillPoly(img, S([[416, 392], [456, 432], [416, 472], [376, 432]]), INK);
  // keyline round the sleeve
  const [o, i] = outline([[64 + 28, 64], [364, 64], [364, 364], [64, 364], [64, 64 + 28]], 8);
  fillPoly(img, S([...o, o[0], i[0], ...i.slice().reverse()]), INK);
}

function render(size, maskable) {
  const img = create(size, size);
  fillSolid(img, maskable ? TEAL : PAPER);
  const scale = (size / 512) * (maskable ? 0.7 : 1);
  const off = (size - 512 * scale) / 2;
  drawScene(img, scale, off, off);
  return img;
}

function crc32(buf) {
  let c = ~0;
  for (let i = 0; i < buf.length; i += 1) {
    c ^= buf[i];
    for (let k = 0; k < 8; k += 1) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return ~c >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const name = Buffer.from(type);
  const body = Buffer.concat([name, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([length, name, data, crc]);
}

function encodePNG(img) {
  const stride = img.w * 4 + 1;
  const raw = Buffer.alloc(stride * img.h);
  for (let y = 0; y < img.h; y += 1) {
    raw[y * stride] = 0;
    Buffer.from(img.data.buffer, img.data.byteOffset + y * img.w * 4, img.w * 4).copy(raw, y * stride + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(img.w, 0);
  ihdr.writeUInt32BE(img.h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const outputs = [
  ['public/apple-touch-icon.png', 180, false],
  ['public/icons/icon-192.png', 192, false],
  ['public/icons/icon-512.png', 512, false],
  ['public/icons/icon-maskable-512.png', 512, true],
];

for (const [file, size, maskable] of outputs) {
  const png = encodePNG(render(size, maskable));
  const dest = path.join(root, file);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, png);
  console.log(file, png.length);
}
