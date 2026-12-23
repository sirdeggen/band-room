import { figureSvg } from '../render/cast-art.js';
import { shapeSvg, ICONS } from '../render/ui-art.js';
import { FRIEND_BY_ID } from '../pitch.js';

export const el = (tag, cls = '', html = '', attrs = null) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html) e.innerHTML = html;
  if (attrs) for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
};
export const px = (v) => `${Math.round(v * 10) / 10}px`;
export const box = (e, x, y, w, h) => { Object.assign(e.style, { left: px(x), top: px(y), width: px(w), height: px(h) }); return e; };

/** A friend's head, cropped, for a lane label. */
export function bustEl(who, state = 'idle', size = 72) {
  const e = el('div', 'bust', figureSvg(who === 'rain' ? 'audrey' : who, { state, crop: 'face', title: '' }));
  e.dataset.who = who; e.dataset.crop = 'face'; // setState redraws it as a face again, never a full figure
  e.style.width = px(size); e.style.height = px(size);
  if (who === 'rain') e.innerHTML = `<svg viewBox="0 0 72 72" aria-hidden="true"><rect width="72" height="72" fill="#17120F"/><g stroke="#F3E8CE" stroke-width="5" stroke-linecap="round" opacity=".8"><path d="M20 18v14M36 28v18M52 18v14M26 44v10M46 44v10"/></g></svg>`;
  return e;
}

export const shapeOf = (who) => FRIEND_BY_ID[who] || FRIEND_BY_ID.audrey;
export function hitEl(who, size, extra = '') {
  const f = shapeOf(who);
  const e = el('div', `hit hit-${who} ${extra}`, shapeSvg(f.shape, f.ink, f.tint, { w: size, h: size, id: who }));
  e.style.width = px(size); e.style.height = px(size);
  return e;
}

/** Pitch tile: a rounded bar in the instrument's ink with its letter name. */
export function pitchTile(who, degree, { w = 64, h = 36, ghost = false } = {}) {
  const f = shapeOf(who);
  const e = el('div', `ptile ink-${f.ink}${f.tint ? ' tint' : ''}${ghost ? ' ghost-tile' : ''}`, `<span>${['C', 'D', 'E', 'G', 'A', 'C'][degree]}</span>`);
  e.style.width = px(w); e.style.height = px(h); e.dataset.degree = String(degree);
  return e;
}

export const SYL = { ta: 'ta', titi: 'ti-ti', rest: 'rest', taa: 'ta-a' };
export function icon(name, f) { return ICONS[name] ? ICONS[name](f) : ''; }
