import { FRIEND_BY_ID } from '../pitch.js';
import { figureSvg } from './cast-art.js';
import { COLOURWAYS } from '../records.js';

/**
 * A record sleeve drawn from her music, the same way every time. Each hit is the printed shape of
 * its friend, placed by the layout, overprinted in the colourway's inks; a tangle in her
 * arrangement shows up as a dark knot, which is honest and rather beautiful.
 */
const INK = '#17120F'; const PAPER = '#F3E8CE'; const CREAM = '#FFF6DC';
const TEAL = '#0C8087'; const MUSTARD = '#EFAE1F'; const MAGENTA = '#DF1F78';

export const WAYS = [
  { name: 'Blue Note', ground: TEAL, inks: [MUSTARD, MAGENTA, INK], letter: CREAM, blend: 'multiply', label: MAGENTA },
  { name: 'Sunset', ground: MAGENTA, inks: [MUSTARD, TEAL, INK], letter: CREAM, blend: 'multiply', label: MUSTARD },
  { name: 'Mustard Street', ground: MUSTARD, inks: [TEAL, MAGENTA, INK], letter: INK, blend: 'multiply', label: TEAL },
  { name: 'Midnight', ground: INK, inks: [TEAL, MAGENTA, MUSTARD], letter: CREAM, blend: 'normal', label: MUSTARD },
];

const SHAPE = (kind, cx, cy, s) => {
  const h = s / 2;
  switch (kind) {
    case 'square': return `<rect x="${cx - h}" y="${cy - h}" width="${s}" height="${s}"/>`;
    case 'circle': return `<circle cx="${cx}" cy="${cy}" r="${h}"/>`;
    case 'arch': return `<path d="M${cx - h} ${cy + h * 0.7}A${h} ${h} 0 0 1 ${cx + h} ${cy + h * 0.7}Z"/>`;
    case 'diamond': return `<path d="M${cx} ${cy - h * 1.1}L${cx + h * 0.62} ${cy}L${cx} ${cy + h * 1.1}L${cx - h * 0.62} ${cy}Z"/>`;
    case 'pill': return `<rect x="${cx - h}" y="${cy - h * 0.5}" width="${s}" height="${s * 0.5}" rx="${s * 0.25}"/>`;
    default: return `<circle cx="${cx}" cy="${cy}" r="${h * 0.6}"/>`;
  }
};

function hitsOf(record) {
  const cells = Math.max(8, record.cells || 16);
  const lanes = []; const out = [];
  for (const t of record.tracks || []) {
    let li = lanes.indexOf(t.who); if (li < 0) { lanes.push(t.who); li = lanes.length - 1; }
    for (const e of t.ev) out.push({ who: t.who, lane: li, c: e.c, len: e.len || 2, p: e.p ?? 2, hit: e.hit });
  }
  return { hits: out, lanes, cells };
}

function layoutHit(layout, h, n, cells, S) {
  const t = h.c / cells; const L = Math.max(1, n);
  const sz = Math.min(S * 0.17, (S * 0.9) / Math.max(L, 3));
  switch (layout) {
    case 0: { const x = S * 0.12 + t * S * 0.76; const y = S * 0.78 - h.lane * S * 0.13 - t * S * 0.2; return { x: x + (S * 0.78 - y) * 0.24, y, s: sz * 1.25 }; } // staircase, sheared
    case 1: { const w = S / L; return { x: w * (h.lane + 0.5), y: S * 0.1 + t * S * 0.8, s: Math.min(w * 0.7, sz * 1.5) }; } // columns
    case 2: { const a = t * Math.PI * 2 - Math.PI / 2; const r = S * 0.14 + h.lane * S * 0.07 + (h.p || 0) * S * 0.015; return { x: S * 0.5 + Math.cos(a) * r * 1.9, y: S * 0.5 + Math.sin(a) * r * 1.9, s: sz }; } // sunburst
    case 3: { return { x: S * 0.08 + t * S * 0.84, y: S * (0.16 + (h.lane / L) * 0.7) + S * 0.05, s: sz * 1.2 }; } // bands
    case 4: { const a = t * Math.PI * 2; const r = S * (0.12 + (h.lane / L) * 0.34); return { x: S * 0.5 + Math.cos(a) * r, y: S * 0.5 + Math.sin(a) * r, s: sz }; } // rings
    default: { return { x: S * 0.08 + t * S * 0.84, y: S * 0.92 - (h.p ?? 2) * S * 0.11 - 4, s: sz * 1.4, block: true }; } // skyline
  }
}

/** Sleeve SVG string. `peek` adds the disc at the right; `back` draws the track list instead. */
export function sleeveSvg(record, { size = 240, peek = true, back = false, serial = '' } = {}) {
  const S = 240; const look = record.look || {}; const way = WAYS[look.colour ?? 0] || WAYS[0];
  const layout = look.layout ?? 0; const { hits, lanes, cells } = hitsOf(record);
  const id = `s${Math.abs(hash(record.id + (record.title || '')))}${peek ? 'p' : ''}${back ? 'b' : ''}`;
  const W = peek ? 320 : 240;
  const sn = serial || `BR-${String(Math.abs(hash(record.id)) % 99).padStart(3, '0')}`;
  let body = '';
  if (back) {
    const rows = (record.tracks || []).slice(0, 6).map((t, i) => `<text x="22" y="${92 + i * 20}" font-family="Andika, sans-serif" font-weight="700" font-size="14" fill="${way.letter}">${FRIEND_BY_ID[t.who]?.label || t.who}</text>`).join('');
    body = `<text x="22" y="48" font-family="Righteous, sans-serif" font-size="22" fill="${way.letter}">${esc(record.title || 'Record')}</text>${rows}<text x="22" y="${S - 40}" font-family="Andika, sans-serif" font-weight="700" font-size="13" fill="${way.letter}">Counted in by ${(record.credits?.countedIn?.length ? record.credits.countedIn : ['audrey']).map((c) => c[0].toUpperCase() + c.slice(1)).join(' and ')}</text>`;
    if (record.tiles) body += tilesLine(record.tiles, way);
  } else {
    // the shapes of her song
    const shapes = hits.map((h, i) => {
      const f = FRIEND_BY_ID[h.who] || FRIEND_BY_ID.audrey; const pos = layoutHit(layout, h, lanes.length, cells, S);
      const fill = way.inks[(h.lane + (i % 2)) % way.inks.length];
      const tint = f.tint ? ` opacity="0.78"` : '';
      if (pos.block) return `<g fill="${fill}" style="mix-blend-mode:${way.blend}"${tint}><rect x="${pos.x - pos.s / 2}" y="${pos.y - pos.s * 0.2}" width="${pos.s * 0.9 * Math.max(0.8, h.len / 2)}" height="${S - pos.y + pos.s * 0.2 - 2}"/></g>`;
      return `<g fill="${fill}" style="mix-blend-mode:${way.blend}"${tint}>${SHAPE(f.shape, pos.x, pos.y, pos.s)}</g>`;
    }).join('');
    const word = esc((look.word || 'Star').slice(0, 12));
    const fs = Math.min(S * 0.14, (S * 0.84) / Math.max(4, word.length) * 1.55);
    const friend = look.friend || 'audrey';
    const face = `<g transform="translate(${S - 112} ${S - 100}) scale(.84)" clip-path="url(#${id}c)"><g transform="translate(${-48 * 0.0} 0)">${figureSvg(friend, { state: 'idle', crop: 'face' }).replace('<svg', '<svg x="0" y="0" width="144" height="140"')}</g></g>`;
    body = `${shapes}${face}
      <text x="${15 + 3}" y="${S * 0.17 + 3}" font-family="Righteous, sans-serif" font-size="${fs}" fill="${INK}" opacity=".9">${word}</text>
      <text x="${15 + 1.5}" y="${S * 0.17 - 1.5}" font-family="Righteous, sans-serif" font-size="${fs}" fill="${MAGENTA}" style="mix-blend-mode:multiply">${word}</text>
      <text x="15" y="${S * 0.17}" font-family="Righteous, sans-serif" font-size="${fs}" fill="${way.letter}">${word}</text>
      <text x="${S - 12}" y="${S - 10}" text-anchor="end" font-family="Righteous, sans-serif" font-size="12" fill="${way.letter}">${sn}</text>`;
  }
  const disc = peek ? `<g><circle cx="${S - 10}" cy="${S / 2}" r="${S * 0.46}" fill="${INK}"/><circle cx="${S - 10}" cy="${S / 2}" r="${S * 0.36}" fill="none" stroke="${CREAM}" stroke-opacity=".25"/><circle cx="${S - 10}" cy="${S / 2}" r="${S * 0.27}" fill="none" stroke="${CREAM}" stroke-opacity=".2"/><circle cx="${S - 10}" cy="${S / 2}" r="${S * 0.16}" fill="${way.label}"/><circle cx="${S - 10}" cy="${S / 2}" r="${S * 0.025}" fill="${INK}"/></g>` : '';
  return `<svg class="sleeve-art" viewBox="0 0 ${W} ${S}" width="${size * W / S}" height="${size}" role="img" aria-label="${esc(record.title || 'Record')}" xmlns="http://www.w3.org/2000/svg"><defs><clipPath id="${id}c"><rect x="${S - 112}" y="${S - 100}" width="112" height="100"/></clipPath><clipPath id="${id}s"><rect width="${S}" height="${S}"/></clipPath></defs>${disc}<g clip-path="url(#${id}s)"><rect width="${S}" height="${S}" fill="${way.ground}"/>${body}</g><rect x="1.5" y="1.5" width="${S - 3}" height="${S - 3}" fill="none" stroke="${INK}" stroke-width="3"/></svg>`;
}
function tilesLine(tiles, way) {
  const NOTE = { ta: '♩', titi: '♫', rest: '𝄽', taa: '𝅗𝅥' };
  return `<text x="22" y="${240 - 62}" font-family="Andika, sans-serif" font-size="22" font-weight="700" fill="${way.letter}">${tiles.map((t) => NOTE[t] || '').join(' ')}</text>`;
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function hash(s) { let h = 7; for (let i = 0; i < s.length; i += 1) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
void COLOURWAYS;
