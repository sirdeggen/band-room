import { FRIEND_BY_ID } from '../pitch.js';
import { figureSvg } from './cast-art.js';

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
    // the big overprinted motif of the layout, then the shapes of her song on top of it
    const motif = bigMotif(layout, way, S);
    const shapes = hits.map((h, i) => {
      const f = FRIEND_BY_ID[h.who] || FRIEND_BY_ID.audrey; const pos = layoutHit(layout, h, lanes.length, cells, S);
      const fill = way.inks[(h.lane + (i % 2)) % 2]; // two inks cross into a third; black stays for the keylines
      const tint = f.tint ? ` opacity="0.78"` : '';
      if (pos.block) return `<g fill="${fill}"${tint}><rect x="${pos.x - pos.s / 2}" y="${pos.y - pos.s * 0.2}" width="${pos.s * 0.9 * Math.max(0.8, h.len / 2)}" height="${S - pos.y + pos.s * 0.2 - 2}"/></g>`;
      return `<g fill="${fill}" stroke="${INK}" stroke-width="2"${tint}>${SHAPE(f.shape, pos.x, pos.y, pos.s * 1.3)}</g>`;
    }).join('');
    const word = esc((look.word || 'Star').slice(0, 12));
    const rows = titleRows(word);
    const longest = Math.max(...rows.map((r) => r.length));
    const fs = Math.min(S * 0.27, (S - 15 - 22) / (Math.max(3, longest) * 0.62));
    const shadow = way.letter === INK ? MAGENTA : INK;
    const title = rows.map((r, i) => {
      const y = 26 + fs * 0.86 + i * fs * 0.92;
      return `<text data-title="1" x="${19 + fs * 0.07}" y="${y + fs * 0.07}" font-family="Righteous, sans-serif" font-size="${fs}" fill="${shadow}">${r}</text><text data-title="1" x="19" y="${y}" font-family="Righteous, sans-serif" font-size="${fs}" fill="${way.letter}">${r}</text>`;
    }).join('');
    const friend = look.friend || 'audrey';
    // a big cropped bust that runs off the lower right edge: eyes and nose stay inside the frame
    const bust = figureSvg(friend, { state: 'glad', crop: 'bust', idPrefix: `${id}f` }).replace('<svg', `<svg x="${S * 0.36}" y="${S * 0.4}" width="${S * 0.82}" height="${S * 0.9}" overflow="hidden"`);
    body = `${motif}${shapes}<g clip-path="url(#${id}s)">${bust}</g>${title}${frame(look.colour ?? 0, way, S)}${spine(sn, way, S)}`;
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

/** Two short rows for a long title, one big row for a short one. */
function titleRows(word) {
  const parts = word.split(' ').filter(Boolean);
  if (parts.length <= 1) return [word];
  if (parts.length === 2) return parts;
  const half = Math.ceil(parts.length / 2);
  return [parts.slice(0, half).join(' '), parts.slice(half).join(' ')];
}

/** Big flat shapes in two inks that overprint, one set for each of the six layouts. */
function bigMotif(layout, way, S) {
  const [a, b] = way.inks; const m = `style="mix-blend-mode:${way.blend}" opacity=".82"`;
  switch (layout % 6) {
    case 0: return `<g ${m}><circle cx="${S * 0.3}" cy="${S * 0.62}" r="${S * 0.34}" fill="${a}"/><path d="M${S * 0.5} 0L${S * 0.78} 0L${S * 0.3} ${S}L${S * 0.02} ${S}Z" fill="${b}" opacity=".85"/></g>`;
    case 1: return `<g ${m}>${[0, 1, 2, 3].map((i) => `<rect x="${S * (0.1 + i * 0.24)}" y="0" width="${S * 0.13}" height="${S}" fill="${i % 2 ? b : a}"/>`).join('')}</g>`;
    case 2: return `<g ${m}>${Array.from({ length: 8 }, (_, i) => { const a0 = Math.PI + (i / 8) * Math.PI; const a1 = a0 + Math.PI / 16 * 1.6; return `<path d="M${S * 0.45} ${S * 0.98}L${S * 0.45 + Math.cos(a0) * S * 1.3} ${S * 0.98 + Math.sin(a0) * S * 1.3}L${S * 0.45 + Math.cos(a1) * S * 1.3} ${S * 0.98 + Math.sin(a1) * S * 1.3}Z" fill="${i % 2 ? b : a}"/>`; }).join('')}</g>`;
    case 3: return `<g ${m}><path d="M0 ${S * 0.55}A${S * 0.4} ${S * 0.4} 0 0 1 ${S * 0.8} ${S * 0.55}Z" fill="${a}"/><rect x="0" y="${S * 0.7}" width="${S}" height="${S * 0.12}" fill="${b}"/><rect x="${S * 0.3}" y="${S * 0.05}" width="${S * 0.5}" height="${S * 0.5}" fill="${b}" opacity=".7"/></g>`;
    case 4: return `<g ${m}>${[0.5, 0.38, 0.26, 0.14].map((r, i) => `<circle cx="${S * 0.32}" cy="${S * 0.66}" r="${S * r}" fill="${i % 2 ? b : a}"/>`).join('')}</g>`;
    default: return `<g ${m}><rect x="0" y="${S * 0.56}" width="${S * 0.3}" height="${S * 0.44}" fill="${a}"/><rect x="${S * 0.24}" y="${S * 0.36}" width="${S * 0.26}" height="${S * 0.64}" fill="${b}"/><rect x="${S * 0.46}" y="${S * 0.66}" width="${S * 0.3}" height="${S * 0.34}" fill="${a}"/><circle cx="${S * 0.8}" cy="${S * 0.2}" r="${S * 0.14}" fill="${b}"/></g>`;
  }
}

/** A different border for each colourway. */
function frame(c, way, S) {
  const r = (inset, w, col) => `<rect x="${inset}" y="${inset}" width="${S - 2 * inset}" height="${S - 2 * inset}" fill="none" stroke="${col}" stroke-width="${w}"/>`;
  switch (c % 4) {
    case 0: return r(7, 3, CREAM);
    case 1: return r(4, 8, INK) + r(13, 2, CREAM);
    case 2: return r(4, 4, INK) + r(11, 2, INK);
    default: return r(5, 6, MUSTARD);
  }
}

/** The catalogue number runs up the spine, never across a face. */
function spine(sn, way, S) {
  return `<rect x="0" y="0" width="15" height="${S}" fill="${INK}"/><text transform="translate(11 ${S - 8}) rotate(-90)" font-family="Righteous, sans-serif" font-size="10" letter-spacing="1.5" fill="${way.label}">STEREO  ${sn}</text>`;
}

/** The black disc of a record, for the shelf's player and the rest scene's stand. */
export function discSvg(record) {
  const lab = (WAYS[record.look?.colour ?? 0] || WAYS[0]).label;
  const rings = Array.from({ length: 12 }, (_, i) => `<circle cx="100" cy="100" r="${34 + i * 5.2}" fill="none" stroke="#FFF6DC" stroke-opacity="${i % 3 ? 0.08 : 0.16}"/>`).join('');
  return `<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="96" fill="#17120F"/>${rings}<circle cx="100" cy="100" r="30" fill="${lab}"/><circle cx="100" cy="100" r="4" fill="#17120F"/><path d="M76 100a24 24 0 0 1 24-24" stroke="#17120F" stroke-width="2" fill="none" opacity=".5"/></svg>`;
}
