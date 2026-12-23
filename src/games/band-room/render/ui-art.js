/**
 * Buttons, pictograms, panels and the printed hit shapes. Everything is flat ink on cream, the
 * same four inks as the scenes. A button is a cut-corner tab on a hard black shadow, with a
 * pictogram on its coloured face and its word on a cream label sticker.
 */
import { bindPress } from '../../../press.js';

const INK = '#17120F'; const CREAM = '#F3E8CE'; const TEAL = '#0C8087'; const MUSTARD = '#EFAE1F'; const MAGENTA = '#DF1F78'; const HI = '#FFF6DC';

export const INKS = { teal: TEAL, mustard: MUSTARD, magenta: MAGENTA, ink: INK, cream: CREAM };

const g = (inner) => `<svg viewBox="0 0 36 36" aria-hidden="true" focusable="false">${inner}</svg>`;
const S = `stroke="${INK}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;

/** 36 x 36 pictograms. `f` is the second ink (shapes on the face). */
export const ICONS = {
  home: (f = CREAM) => g(`<path d="M5 18L18 6L31 18" fill="none" ${S}/><path d="M9 17V30H27V17L18 9Z" fill="${f}" ${S}/><rect x="15" y="21" width="6" height="9" fill="${INK}"/>`),
  speaker: (f = CREAM) => g(`<path d="M5 14H11L19 7V29L11 22H5Z" fill="${f}" ${S}/><path d="M24 12Q29 18 24 24M27 8Q35 18 27 28" fill="none" ${S}/>`),
  mute: (f = CREAM) => g(`<path d="M5 14H11L19 7V29L11 22H5Z" fill="${f}" ${S}/><path d="M24 13L32 23M32 13L24 23" fill="none" ${S}/>`),
  sound: (f = CREAM) => g(`<path d="M12 27V9L28 6V24" fill="none" ${S}/><ellipse cx="9" cy="27" rx="5" ry="4" fill="${f}" ${S}/><ellipse cx="25" cy="24" rx="5" ry="4" fill="${f}" ${S}/>`),
  soundOff: (f = CREAM) => g(`<path d="M12 27V9L28 6V24" fill="none" ${S}/><ellipse cx="9" cy="27" rx="5" ry="4" fill="${f}" ${S}/><ellipse cx="25" cy="24" rx="5" ry="4" fill="${f}" ${S}/><path d="M3 31L33 5" ${S} stroke-width="3.4"/>`),
  play: (f = CREAM) => g(`<path d="M9 5L31 18L9 31Z" fill="${f}" ${S}/>`),
  stop: (f = CREAM) => g(`<rect x="8" y="8" width="20" height="20" fill="${f}" ${S}/>`),
  hint: (f = MUSTARD) => g(`<path d="M18 4Q28 4 28 14Q28 20 23 24V28H13V24Q8 20 8 14Q8 4 18 4Z" fill="${f}" ${S}/><path d="M14 32H22" ${S}/><path d="M15 12Q18 9 21 12" fill="none" ${S}/>`),
  undo: (f = CREAM) => g(`<path d="M12 6L5 13L12 20" fill="none" ${S}/><path d="M5 13H21Q31 13 31 23Q31 31 21 31H14" fill="none" ${S} stroke-width="3.4"/>`),
  press: (f = CREAM) => g(`<circle cx="18" cy="18" r="14" fill="${INK}"/><circle cx="18" cy="18" r="9" fill="none" stroke="${HI}" stroke-width="1" opacity=".5"/><circle cx="18" cy="18" r="5.5" fill="${f}"/><circle cx="18" cy="18" r="1.6" fill="${INK}"/>`),
  next: (f = CREAM) => g(`<path d="M5 18H27" ${S} stroke-width="3.6"/><path d="M19 8L29 18L19 28" fill="none" ${S} stroke-width="3.6"/>`),
  prev: (f = CREAM) => g(`<path d="M31 18H9" ${S} stroke-width="3.6"/><path d="M17 8L7 18L17 28" fill="none" ${S} stroke-width="3.6"/>`),
  look: (f = CREAM) => g(`<path d="M3 18Q18 4 33 18Q18 32 3 18Z" fill="${f}" ${S}/><circle cx="18" cy="18" r="6" fill="${INK}"/><circle cx="20" cy="16" r="1.8" fill="${f}"/>`),
  free: (f = CREAM) => g(`<path d="M18 3L22 14L33 18L22 22L18 33L14 22L3 18L14 14Z" fill="${f}" ${S}/>`),
  shelf: (f = CREAM) => g(`<rect x="4" y="7" width="7" height="20" fill="${f}" ${S}/><rect x="13" y="5" width="7" height="22" fill="${MUSTARD}" ${S}/><path d="M22 28L25 7L32 9L29 29Z" fill="${f}" ${S}/><path d="M2 31H34" ${S} stroke-width="3.4"/>`),
  studio: (f = CREAM) => g(`<path d="M4 9H32M4 18H32M4 27H32" ${S}/><circle cx="12" cy="9" r="4.2" fill="${f}" ${S}/><circle cx="24" cy="18" r="4.2" fill="${f}" ${S}/><circle cx="14" cy="27" r="4.2" fill="${f}" ${S}/>`),
  grownups: (f = CREAM) => g(`<circle cx="18" cy="18" r="14" fill="${f}" ${S}/><circle cx="18" cy="11" r="2.4" fill="${INK}"/><path d="M18 16V26" ${S} stroke-width="3.6"/>`),
  begin: (f = CREAM) => g(`<path d="M8 30L26 8" ${S} stroke-width="3.6"/><circle cx="28" cy="6" r="4" fill="${f}" ${S}/><path d="M4 32L10 26" ${S} stroke-width="3.6"/>`),
  baton: (f = CREAM) => g(`<path d="M5 31L27 9" ${S} stroke-width="3.6"/><circle cx="29" cy="7" r="4.4" fill="${f}" ${S}/><path d="M7 7Q10 13 5 17M13 4Q16 10 11 14" fill="none" ${S}/>`),
  rest: (f = CREAM) => g(`<path d="M24 4A14 14 0 1 0 32 24A11 11 0 0 1 24 4Z" fill="${f}" ${S}/>`),
  close: (f = CREAM) => g(`<path d="M8 8L28 28M28 8L8 28" ${S} stroke-width="4"/>`),
  check: (f = CREAM) => g(`<path d="M6 19L15 28L31 8" fill="none" ${S} stroke-width="4"/>`),
  plus: (f = CREAM) => g(`<path d="M18 6V30M6 18H30" ${S} stroke-width="4"/>`),
  turtle: (f = CREAM) => g(`<path d="M6 24Q6 10 18 10Q30 10 30 24Z" fill="${f}" ${S}/><path d="M12 24Q14 14 18 14M24 24Q22 14 18 14" fill="none" ${S}/><circle cx="31" cy="20" r="3.4" fill="${f}" ${S}/><path d="M9 24V29M25 24V29" ${S}/>`),
  walk: (f = CREAM) => g(`<circle cx="19" cy="7" r="4" fill="${f}" ${S}/><path d="M19 12L17 22L11 31M17 22L24 31M18 14L10 18M19 14L27 18" fill="none" ${S}/>`),
  rabbit: (f = CREAM) => g(`<ellipse cx="14" cy="26" rx="10" ry="6" fill="${f}" ${S}/><circle cx="26" cy="20" r="5" fill="${f}" ${S}/><path d="M24 15Q22 3 26 4Q29 6 28 15" fill="${f}" ${S}/><circle cx="27.5" cy="19" r="1.3" fill="${INK}"/>`),
  turntable: (f = CREAM) => g(`<rect x="3" y="8" width="30" height="22" fill="${f}" ${S}/><circle cx="14" cy="19" r="8" fill="${INK}"/><circle cx="14" cy="19" r="2.6" fill="${MAGENTA}"/><path d="M29 11L24 22" ${S} stroke-width="3"/>`),
  note: (f = CREAM) => g(`<path d="M14 26V6L28 9V29" fill="none" ${S}/><ellipse cx="10" cy="26" rx="5.4" ry="4.2" fill="${f}" ${S}/><ellipse cx="24" cy="29" rx="5.4" ry="4.2" fill="${f}" ${S}/>`),
  tile: (f = CREAM) => g(`<rect x="4" y="9" width="28" height="18" fill="${f}" ${S}/>`),
  turn: (f = CREAM) => g(`<path d="M6 18A12 12 0 1 1 18 30" fill="none" ${S}/><path d="M2 14L6 19L11 15" fill="none" ${S}/>`),
  back: (f = CREAM) => g(`<path d="M30 8H12Q5 8 5 15V16" fill="none" ${S}/><path d="M13 3L7 8L13 13" fill="none" ${S}/><rect x="5" y="19" width="24" height="12" fill="${f}" ${S}/>`),
  star: (f = CREAM) => g(`<path d="M18 3L22 13L33 14L25 21L27 32L18 26L9 32L11 21L3 14L14 13Z" fill="${f}" ${S}/>`),
  lamb: (f = CREAM) => g(`<circle cx="13" cy="16" r="8" fill="${f}" ${S}/><circle cx="21" cy="14" r="6" fill="${f}" ${S}/><circle cx="26" cy="22" r="5" fill="${INK}"/><path d="M10 24V31M20 24V31" ${S}/>`),
  bun: (f = CREAM) => g(`<ellipse cx="18" cy="22" rx="14" ry="9" fill="${MUSTARD}" ${S}/><path d="M10 22H26M18 15V29" fill="none" ${S}/>`),
  bell: (f = CREAM) => g(`<path d="M7 27Q9 21 9 14Q9 5 18 5Q27 5 27 14Q27 21 29 27Z" fill="${MUSTARD}" ${S}/><circle cx="18" cy="31" r="3" fill="${INK}"/>`),
  sun: (f = CREAM) => g(`<circle cx="18" cy="18" r="8" fill="${MUSTARD}" ${S}/><path d="M18 2V7M18 29V34M2 18H7M29 18H34M7 7L10 10M26 26L29 29M29 7L26 10M10 26L7 29" ${S}/>`),
  moon: (f = CREAM) => g(`<path d="M24 4A14 14 0 1 0 32 24A11 11 0 0 1 24 4Z" fill="${MUSTARD}" ${S}/>`),
  bird: (f = CREAM) => g(`<path d="M4 20Q10 8 20 12Q24 6 30 8Q28 14 30 16Q34 18 30 22Q22 32 10 28Z" fill="${TEAL}" ${S}/><circle cx="24" cy="12" r="1.6" fill="${HI}"/>`),
  leaf: (f = CREAM) => g(`<path d="M6 30Q4 10 28 6Q32 28 8 31Z" fill="${TEAL}" ${S}/><path d="M6 30Q16 20 24 12" fill="none" ${S}/>`),
  house: (f = CREAM) => g(`<path d="M4 17L18 5L32 17Z" fill="${MAGENTA}" ${S}/><rect x="8" y="17" width="20" height="14" fill="${f}" ${S}/><rect x="15" y="22" width="6" height="9" fill="${INK}"/>`),
  boat: (f = CREAM) => g(`<path d="M3 24H33L27 31H9Z" fill="${MAGENTA}" ${S}/><path d="M18 4V23L8 23Z" fill="${f}" ${S}/><path d="M20 10L28 23H20Z" fill="${MUSTARD}" ${S}/>`),
  flower: (f = CREAM) => g(`<g fill="${MAGENTA}" ${S}><circle cx="18" cy="9" r="6"/><circle cx="27" cy="18" r="6"/><circle cx="18" cy="27" r="6"/><circle cx="9" cy="18" r="6"/></g><circle cx="18" cy="18" r="5" fill="${MUSTARD}" ${S}/>`),
  lock: (f = CREAM) => g(`<rect x="8" y="16" width="20" height="14" fill="${f}" ${S}/>`),
  voice: (f = CREAM) => g(`<rect x="13" y="4" width="10" height="17" rx="5" fill="${f}" ${S}/><path d="M8 17Q8 27 18 27Q28 27 28 17M18 27V32" fill="none" ${S}/>`),
  prevPage: (f = CREAM) => g(`<path d="M22 6L10 18L22 30" fill="none" ${S} stroke-width="4"/>`),
  nextPage: (f = CREAM) => g(`<path d="M14 6L26 18L14 30" fill="none" ${S} stroke-width="4"/>`),
  eye: (f = CREAM) => g(`<path d="M3 18Q18 4 33 18Q18 32 3 18Z" fill="${f}" ${S}/><circle cx="18" cy="18" r="6" fill="${INK}"/>`),
};

/**
 * A button. opts: { label, icon, ink: 'magenta'|'teal'|'mustard'|'ink', w, h, id, cls, aria }.
 * `onPress` runs on pointerdown (see press.js); the face moves onto its shadow.
 */
export function button(opts, onPress) {
  const { label = '', icon = null, ink = 'teal', w = 160, h = 84, cls = '', aria = label, id = null, repeat = false } = opts;
  const el = document.createElement('button');
  el.type = 'button';
  el.className = `btn btn-${ink} ${w <= 96 ? 'btn-small ' : ''}${cls}`.trim();
  if (id) el.dataset.id = id;
  el.setAttribute('aria-label', aria);
  el.style.width = `${w}px`; el.style.height = `${h}px`;
  const face = icon && ICONS[icon] ? ICONS[icon](ink === 'teal' ? CREAM : ink === 'ink' ? MUSTARD : CREAM) : '';
  el.innerHTML = `<span class="btn-in"><span class="btn-face"><span class="btn-ico">${face}</span></span>${label ? `<span class="btn-sticker"><span>${label}</span></span>` : ''}</span>`;
  if (onPress) bindPress(el, onPress, { repeat });
  return el;
}

/** A round record button: black disc, groove ring, teal label, a pictogram and a word. */
export function roundButton(opts, onPress) {
  const { icon, label = '', size = 72, cls = '', aria = label, id = null, ink = 'teal', repeat = false } = opts;
  const el = document.createElement('button');
  el.type = 'button'; el.className = `rbtn ${cls}`.trim(); if (id) el.dataset.id = id;
  el.setAttribute('aria-label', aria);
  el.style.width = `${size}px`; el.style.height = `${size}px`;
  const lab = INKS[ink] || TEAL;
  el.innerHTML = `<span class="rbtn-in"><svg class="rbtn-disc" viewBox="0 0 72 72" aria-hidden="true"><circle cx="36" cy="36" r="35" fill="${INK}"/><circle cx="36" cy="36" r="29" fill="none" stroke="${HI}" stroke-opacity=".28" stroke-width="1.2"/><circle cx="36" cy="36" r="25" fill="none" stroke="${HI}" stroke-opacity=".2" stroke-width="1"/><circle cx="36" cy="36" r="21" fill="${lab}"/></svg><span class="rbtn-ico">${ICONS[icon] ? ICONS[icon](CREAM) : ''}</span>${label ? `<span class="rbtn-sticker"><span>${label}</span></span>` : ''}</span>`;
  if (onPress) bindPress(el, onPress, { repeat });
  return el;
}

/** The six hit shapes of docs/DESIGN.md 3.2 as SVG. `lift` 0..1 moves the shape up in its slot. */
export function shapeSvg(shape, ink, tint = false, { w = 100, h = 100, letter = '', id = '' } = {}) {
  const fill = tint ? `url(#ht${id}${ink})` : INKS[ink] || INK;
  const pat = tint ? `<defs><pattern id="ht${id}${ink}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="7" height="7" fill="${CREAM}"/><circle cx="3.5" cy="3.5" r="2.5" fill="${INKS[ink] || INK}"/></pattern></defs>` : '';
  let d = '';
  const L = 3;
  if (shape === 'square') d = `<rect x="12" y="12" width="76" height="76" fill="${fill}" stroke="${INK}" stroke-width="${L}"/>`;
  else if (shape === 'circle') d = `<circle cx="50" cy="50" r="40" fill="${fill}" stroke="${INK}" stroke-width="${L}"/>`;
  else if (shape === 'arch') d = `<path d="M10 80A40 40 0 0 1 90 80Z" fill="${fill}" stroke="${INK}" stroke-width="${L}" stroke-linejoin="round"/>`;
  else if (shape === 'diamond') d = `<path d="M50 6L72 50L50 94L28 50Z" fill="${fill}" stroke="${INK}" stroke-width="${L}" stroke-linejoin="round"/>`;
  else if (shape === 'pill') d = `<rect x="8" y="26" width="84" height="48" rx="24" fill="${fill}" stroke="${INK}" stroke-width="${L}"/>`;
  else if (shape === 'dashes') d = `<g stroke="${INK}" stroke-width="7" stroke-linecap="round" opacity=".62"><path d="M30 24V44M50 34V58M70 24V44"/></g>`;
  const txt = letter ? `<text x="50" y="${shape === 'arch' ? 70 : 56}" text-anchor="middle" font-family="Righteous, sans-serif" font-size="26" fill="${tint ? INK : CREAM}" ${tint ? '' : ''}>${letter}</text>` : '';
  return `<svg class="shape shape-${shape}" viewBox="0 0 100 100" width="${w}" height="${h}" aria-hidden="true" preserveAspectRatio="xMidYMid meet">${pat}${d}${txt}</svg>`;
}

/** Cut-corner panel: cream, 5 px ink border, hard shadow. Returns an element. */
export function panel(cls = '') {
  const el = document.createElement('div');
  el.className = `panel ${cls}`.trim();
  return el;
}
