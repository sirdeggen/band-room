import { chrome, frameOf, place, titleLayout } from './layout.js';
import { GROUPS, figureBox } from './render/group.js';

/**
 * Where everything on the title goes. The picture (scenery and the five friends' art) belongs to the picture; the
 * buttons, the words and the friends' tap targets belong to the window, so none of them leaves it (docs/BIBLE.md,
 * "Every window shape"). Pure: no page, so test/title-geom.test.js can check every window shape.
 */
export const ORDER = ['daddy', 'luke', 'mommy', 'mia', 'audrey'];
/** The title's view: the same window, framed so that the name and the friends stay whole. */
export const titleView = (view) => ({ ...view, frame: 'title' });

const R = (x, y, w, h) => ({ x, y, w, h });
const apart = (a, b) => a.x < b.x + b.w - 0.01 && b.x < a.x + a.w - 0.01 && a.y < b.y + b.h - 0.01 && b.y < a.y + a.h - 0.01;
export const overlaps = apart;
/** Cut `r` clear of `o` (plus a gap), on the side that leaves the most of it. */
function carve(r, o, gap = 6) {
  if (!apart(r, { x: o.x - gap, y: o.y - gap, w: o.w + 2 * gap, h: o.h + 2 * gap })) return r;
  const opts = [
    R(r.x, r.y, r.w, o.y - gap - r.y), // keep what is above
    R(r.x, o.y + o.h + gap, r.w, r.y + r.h - (o.y + o.h + gap)), // below
    R(r.x, r.y, o.x - gap - r.x, r.h), // left
    R(o.x + o.w + gap, r.y, r.x + r.w - (o.x + o.w + gap), r.h), // right
  ].filter((q) => q.w > 0 && q.h > 0);
  if (!opts.length) return R(r.x, r.y, 0, 0);
  return opts.reduce((a, b) => (a.w * a.h >= b.w * b.h ? a : b));
}

/**
 * The friends' tap targets: a box on each face, cut apart from each other, from the window's edge and from every
 * button and word. The art keeps its place in the picture; only the target moves.
 */
export function figureHits(view, avoid, grp, min = 70) {
  const boxes = ORDER.map((who) => {
    const b = figureBox(view, grp[who]); const k = grp[who].k * frameOf(view).s;
    const cx = b.left + b.width / 2;
    return { who, cx, cy: b.top + 120 * k, r: R(cx - 100 * k, b.top + 30 * k, 200 * k, 280 * k) };
  });
  for (const a of boxes) { a.r = clipTo(a.r, R(0, 0, view.w, view.h)); for (const o of avoid) a.r = carve(a.r, o); }
  // where two overlap, cut between their faces, but never so as to leave either smaller than a finger
  for (let pass = 0; pass < 6; pass += 1) {
    for (let i = 0; i < boxes.length; i += 1) for (let j = i + 1; j < boxes.length; j += 1) {
      const a = boxes[i]; const b = boxes[j];
      if (!apart(a.r, b.r)) continue;
      const ox = Math.min(a.r.x + a.r.w, b.r.x + b.r.w) - Math.max(a.r.x, b.r.x); const oy = Math.min(a.r.y + a.r.h, b.r.y + b.r.h) - Math.max(a.r.y, b.r.y);
      if (ox <= oy) {
        const [l, r] = a.cx <= b.cx ? [a, b] : [b, a];
        const at = Math.min(Math.max((l.cx + r.cx) / 2, l.r.x + min), r.r.x + r.r.w - min); // l keeps [x, at), r keeps [at, end)
        l.r = clipTo(l.r, R(-1e5, -1e5, at + 1e5 - 1, 2e5)); r.r = clipTo(r.r, R(at + 1, -1e5, 2e5, 2e5));
      } else {
        const [t, u] = a.cy <= b.cy ? [a, b] : [b, a];
        const at = Math.min(Math.max((t.cy + u.cy) / 2, t.r.y + min), u.r.y + u.r.h - min);
        t.r = clipTo(t.r, R(-1e5, -1e5, 2e5, at + 1e5 - 1)); u.r = clipTo(u.r, R(-1e5, at + 1, 2e5, 2e5));
      }
    }
  }
  const out = {};
  for (const a of boxes) out[a.who] = a.r;
  return out;
}
function clipTo(r, c) { const x0 = Math.max(r.x, c.x); const y0 = Math.max(r.y, c.y); const x1 = Math.min(r.x + r.w, c.x + c.w); const y1 = Math.min(r.y + r.h, c.y + c.h); return R(x0, y0, Math.max(0, x1 - x0), Math.max(0, y1 - y0)); }

/** On a phone on its side the five stand in a row at the right of the name, in the space between the note and the buttons. */
function compactHeads(view, c) {
  const pitch = Math.min(130, (view.w - 24 - 140) / 4); const mid = view.w / 2;
  const at = (n, y, k) => ({ x: (mid + n * pitch - c.ox) / c.s, y: (y - c.oy) / c.s, k: k / c.s });
  return { daddy: at(-2, 278, 0.62), mommy: at(-1, 274, 0.62), audrey: at(0, 268, 0.8), mia: at(1, 274, 0.62), luke: at(2, 280, 0.58) };
}

/** `tabH`: the measured height of the note with the caption (it depends on how the words wrap). */
export function titleGeometry(rawView, { hasSave, tabH = hasSave ? 104 : 62 }) {
  const view = rawView.frame === 'title' ? rawView : titleView(rawView);
  const L = titleLayout(view, { hasSave }); const c = frameOf(view); const B = L.buttons;
  const portrait = view.portrait; const m = Math.round(12 * view.u);
  const speakSize = view.phone ? 68 : 64;
  // the Hear button stands on the note, so the note is at least as tall as the button and its row
  if (!view.compact) tabH = Math.max(tabH, speakSize + (hasSave ? (view.phone ? 36 : 38) : 4) + 6);
  // the game's name, whole in the window: its box in the picture, and the press-and-hold target on it
  const nameBox = place(view, portrait ? { x: 70, y: 96, w: 560, h: 290 } : { x: 116, y: 20, w: 520, h: 250 });
  const glyphs = place(view, portrait ? { x: 72, y: 100, w: 490, h: 268 } : { x: 116, y: 20, w: 430, h: 230 });
  const beat = place(view, portrait ? { x: 380, y: 500, w: 340, h: 70 } : { x: 600, y: 112, w: 400, h: 86 });
  const dd = 190 * c.s; const dcen = portrait ? { x: 440, y: 575 } : { x: 770, y: 300 };
  const disc = { x: c.ox + dcen.x * c.s - dd / 2, y: c.oy + dcen.y * c.s - dd / 2, d: dd, hidden: portrait || view.compact };
  // the caption note
  let tab; let speak; let hearTop = null;
  if (view.compact) {
    const x = nameBox.x + nameBox.w + 16; const w = Math.min(640, view.w - x - L.m - view.insets.right);
    tab = R(x, L.top + 72 + 12, w, tabH);
    const hx = L.about.x - 12 - speakSize; speak = R(hx, L.top, speakSize, speakSize); hearTop = true;
  } else if (view.phone) {
    const tw = view.w - 2 * m - view.insets.left - view.insets.right; const ty = Math.max(0, B.primary.y - tabH - 8);
    tab = R(m + view.insets.left, ty, tw, tabH);
    speak = R(tab.x + tab.w - 76, ty + (hasSave ? 36 : 4), speakSize, speakSize);
  } else {
    const t = place(view, portrait ? { x: 40, y: 374, w: 490, h: 100 } : { x: 44, y: 258, w: 340, h: 100 });
    const tw = Math.min(t.w, view.w - t.x - 90);
    tab = R(t.x, t.y, tw, tabH);
    speak = R(t.x + tw - 76, t.y + (hasSave ? 38 : 4), speakSize, speakSize);
  }
  const controls = { home: L.home, sound: L.sound, about: L.about, speak, ...Object.fromEntries(Object.entries(B).map(([k, r]) => [k, r])) };
  const words = { tab, name: glyphs };
  const heads = view.compact ? compactHeads(view, c) : portrait ? GROUPS.title.port : GROUPS.title.land;
  const hits = figureHits(view, [...Object.values(controls), tab, nameBox], heads);
  return { view, L, frame: c, controls, words, hits, heads, nameBox, beat, disc, tab, speak, hearTop, hold: nameBox };
}
