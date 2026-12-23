/**
 * Pure geometry for every screen: where things go for a given viewport. Numbers come from
 * docs/DESIGN.md 3.1 and 6.4, scaled by `u` (1 at 1024 x 768, up to 1.3 on a big iPad) and kept
 * inside the safe area. Nothing here touches the page, so the test can check every iPad shape.
 */

export const IPAD_VIEWS = [[1024, 768], [768, 1024], [1366, 1024], [1024, 1366], [744, 1133], [1133, 744], [834, 1194], [1194, 834]];
export const EXTRA_VIEWS = [[390, 844], [844, 390]];

export const MIN_TARGET = 64;
/** The ten window shapes every screen must work on (docs/BIBLE.md, "Every window shape"). */
export const SHAPES = [[1024, 768], [768, 1024], [1180, 820], [1440, 900], [1920, 1080], [2560, 1080], [600, 1400], [390, 844], [844, 390], [667, 375]];
/** On a phone the stage is drawn at a larger logical size and scaled down, so the layout stays composed: 440 px on the short side. */
export const PHONE_SHORT = 440;
export const stageScale = (w, h) => { const short = Math.min(w, h); return short < PHONE_SHORT ? short / PHONE_SHORT : 1; };
/** The smallest a control may be on the glass: 60 px, or 56 on a phone on its side (the short side is then under 400). */
export const glassMin = (w, h) => (w > h && h < 400 ? 56 : 60);
/** A window as the page sees it after the stage scale: the logical view the layouts are given. */
export const logicalView = (w, h, insets = { top: 0, right: 0, bottom: 0, left: 0 }) => { const k = stageScale(w, h); return viewOf(w / k, h / k, { top: insets.top / k, right: insets.right / k, bottom: insets.bottom / k, left: insets.left / k }); };
export const GAP = 12;

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const NO_INSETS = { top: 0, right: 0, bottom: 0, left: 0 };

/** Scale from the 1024 x 768 reference. Phones shrink the art, never the touch targets. */
export function unit(w, h) {
  const portrait = h > w;
  const ref = portrait ? Math.min(w / 768, h / 1024) : Math.min(w / 1024, h / 768);
  return clamp(ref, 0.78, 1.3);
}

export function viewOf(w, h, insets = NO_INSETS) {
  const portrait = h > w;
  const u = unit(w, h);
  return { w, h, portrait, u, insets, design: portrait ? { w: 750, h: 1000 } : { w: 1000, h: 750 }, phone: Math.min(w, h) < 600, compact: !portrait && h < 520, standing: portrait && w < 700, frame: 'cover' };
}

/**
 * How a scene's design space sits on the screen. Most scenes cover the screen (the picture is cropped a little on a
 * window of another shape). The title is framed instead: its name and its five friends are tappable and must stay
 * whole, so a wide window shows the whole height and the scenery runs on at the sides, and a tall one shows the whole
 * width. A phone on its side shows the top of the picture (the floor is where the buttons stand).
 */
export function coverScale(design, w, h, mode = 'cover', inset = 0) {
  if (mode === 'title') return titleFrame(design, w, h, inset).s;
  // very tall screens (a phone) fit the width instead of cropping the sides off the lettering
  // (a phone takes a middle way: wide enough to keep the lettering, tall enough to fill most of the screen)
  return h / w > 1.45 ? Math.max(w / design.w, 0.72 * h / design.h) : Math.max(w / design.w, h / design.h);
}
/** The title's own frame: { s, ox, oy } of the design space on a w x h window. */
export function titleFrame(design, w, h, inset = 0) {
  const portrait = design.h > design.w;
  if (!portrait) {
    if (h < 520) { // a phone on its side: the name stands at the left, the band to its right, the buttons along the bottom
      const s = h / (design.h * 0.95);
      return { s, ox: 96 + inset - 116 * s, oy: 0 }; // the name stands clear of the Home button
    }
    const s = h / design.h;
    return { s, ox: (w - design.w * s) / 2, oy: 0 };
  }
  if (h / w > 1.45) { const s = w / design.w; return { s, ox: 0, oy: (h - design.h * s) * 0.5 }; }
  const s = Math.max(w / design.w, h / design.h);
  return { s, ox: (w - design.w * s) / 2, oy: (h - design.h * s) / 2 };
}
export function cover(design, w, h, mode = 'cover', inset = 0) {
  if (mode === 'title') return titleFrame(design, w, h, inset);
  const s = coverScale(design, w, h);
  return { s, ox: (w - design.w * s) / 2, oy: (h - design.h * s) / 2 };
}
/** The frame of a view: its own `frame` mode, 'cover' unless a screen says otherwise. */
export const frameOf = (view) => cover(view.design, view.w, view.h, view.frame, view.insets?.left || 0);
/** A design-space box as css pixels. */
export function place(view, box) {
  const c = frameOf(view);
  return { x: c.ox + box.x * c.s, y: c.oy + box.y * c.s, w: box.w * c.s, h: box.h * c.s, s: c.s };
}

const rect = (x, y, w, h) => ({ x, y, w, h });

/** Top-left Home, top-right sound, and the margin everything else respects. */
export function chrome(view) {
  const { u, insets: I } = view;
  const m = Math.round(16 * u);
  const left = m + I.left; const top = m + I.top; const right = view.w - m - I.right; const bottom = view.h - m - I.bottom;
  const home = rect(left, top, 72, 72);
  const sound = rect(right - 72, top, 72, 72);
  return { m, left, top, right, bottom, home, sound };
}

/** Title: the button strip on the black floor. */
export function titleLayout(view, { hasSave }) {
  const ch = chrome(view); const { u } = view;
  const about = rect(ch.sound.x - 34 - 72, ch.top, 72, 72); // room for the word under the disc
  const stripH = 84 + 28;
  const y = ch.bottom - 84 - Math.round(2 * u);
  let buttons;
  if (!view.portrait) {
    // a phone on its side is 783 to 952 wide in the scaled stage: the same four buttons, a little narrower
    const w1 = view.compact ? 236 : 300; const w2 = hasSave ? (view.compact ? 168 : 200) : 0; const w3 = view.compact ? 132 : 150; const w4 = w3;
    const total = w1 + (hasSave ? w2 + GAP : 0) + GAP + w3 + GAP + w4;
    let x = Math.max(ch.left, (view.w - total) / 2);
    buttons = { primary: rect(x, y, w1, 84) }; x += w1 + GAP;
    if (hasSave) { buttons.newGame = rect(x, y, w2, 84); x += w2 + GAP; }
    buttons.shelf = rect(x, y, w3, 84); x += w3 + GAP;
    buttons.studio = rect(x, y, w4, 84);
  } else {
    const rowW = Math.min(view.w - 2 * ch.m, 480);
    const x0 = (view.w - rowW) / 2;
    const y2 = ch.bottom - 84;
    const y1 = y2 - 84 - 14;
    const small = hasSave ? (rowW - 2 * GAP) / 3 : (rowW - GAP) / 2;
    buttons = { primary: rect(x0, y1, rowW, 84) };
    let x = x0;
    if (hasSave) { buttons.newGame = rect(x, y2, small, 84); x += small + GAP; }
    buttons.shelf = rect(x, y2, small, 84); x += small + GAP;
    buttons.studio = rect(x, y2, small, 84);
  }
  return { ...ch, about, buttons, stripH };
}

/**
 * The play screen. `rows` is how many lines of wish cards (1 or 2), `boardH` the board's own
 * height wish; the board takes what is left between the cards and the tray.
 */
export function playLayout(view, { cardRows = 1, boardWish = 330, trayWish = 9999, listen = false, tabs = false, stage = 1 } = {}) {
  if (view.compact) return compactPlay(view, { cardRows, boardWish, trayWish, listen, tabs, stage });
  const ch = chrome(view); const { u } = view;
  const L = ch.left; const T = ch.top; const R = ch.right; const B = ch.bottom;
  const barH = view.phone ? 124 : 76; // a phone's instruction may need a third line
  const instr = rect(L + 72 + GAP, T, R - L - 72 - GAP - 72 - GAP, barH);
  const spd = view.phone ? 72 : 64; const speaker = rect(instr.x + 6, T + (barH - spd) / 2, spd, spd);
  const cardH = view.phone ? 44 : 54; const cardGap = 8;
  const cardsH = cardRows * cardH + (cardRows - 1) * cardGap;
  const cardsY = T + barH + 8;
  let out;
  if (!view.portrait) {
    const railW = 112;
    const mainR = R - railW - GAP;
    const cards = rect(L, cardsY, mainR - L, cardsH);
    const boardY = cardsY + cardsH + 8;
    const trayH = Math.round(Math.max(176, Math.min(210, view.h * 0.255)));
    const trayY = B - trayH;
    const board = rect(L, boardY, mainR - L, Math.min(boardWish * u, trayY - GAP - boardY));
    const boardBottom = board.y + board.h;
    // Audrey is big and stands free; the tray starts to her right so her marimba shows whole
    const audH = Math.round(Math.min(B - boardBottom + 4, 400 * u));
    const audrey = rect(L - 8, B - audH, Math.round(audH * 0.88), audH);
    const trayLeft = audrey.x + audrey.w + 4;
    const trayTop = Math.max(boardBottom + GAP, B - trayWish * u);
    const tray = rect(trayLeft, trayTop, mainR - trayLeft, B - trayTop);
    // the band stands in the gap between the board and the crate, behind the crate's rim
    const band = rect(trayLeft, boardBottom + 4, mainR - trayLeft, Math.max(0, trayTop - boardBottom - 4 + 36));
    // rail: Play, Hint, Undo, Press stacked from the top of the board area
    const rx = R - railW + (railW - 84) / 2;
    let y = cardsY;
    const rail = {};
    for (const [k, h] of [['play', 84], ['hint', 84], ['undo', 72], ['press', 84]]) { rail[k] = rect(k === 'undo' ? R - railW + (railW - 72) / 2 : rx, y, k === 'undo' ? 72 : 84, h); y += h + 14; }
    out = { ...ch, instr, speaker, cards, board, tray, audrey, rail, band };
  } else {
    const cards = rect(L, cardsY, R - L, cardsH);
    const boardY = cardsY + cardsH + 8;
    const actionsH = 84;
    const lowerTop = Math.max(boardY + 300, B - actionsH - GAP - Math.round(224 * u));
    const board = rect(L, boardY, R - L, Math.min(boardWish * u * 1.3, lowerTop - GAP - boardY));
    const boardBottom = board.y + board.h;
    // a phone standing up has no room for Audrey beside the crate: the crate takes the whole width
    const audH = view.standing ? 0 : Math.round(Math.min(400 * u, B - boardBottom - 2));
    const audrey = view.standing ? rect(0, 0, 0, 0) : rect(L - 6, B - audH, Math.round(audH * 0.9), audH);
    const rx = view.standing ? L : audrey.x + audrey.w + 2;
    const trayBottom = B - actionsH - GAP;
    const trayTop = Math.max(boardBottom + GAP, trayBottom - Math.max(view.standing ? 200 : 0, trayWish * u * 1.15)); // a phone's finger-sized tiles need two rows of 68
    const tray = rect(rx, trayTop, R - rx, trayBottom - trayTop);
    const band = view.standing ? rect(0, 0, 0, 0) : rect(rx, boardBottom + 4, R - rx, Math.max(0, trayTop - boardBottom - 4 + 36));
    const ay = B - actionsH;
    const rail = {}; let x = R; let listenR = null;
    if (view.standing) { // five buttons of one width always fit, side by side
      const n = listen ? 5 : 4; const bw = Math.min(84, Math.floor((R - L - (n - 1) * GAP) / n));
      for (const k of ['press', 'undo', 'hint', 'play', ...(listen ? ['listen'] : [])]) { x -= bw; const r = rect(x, k === 'undo' ? ay + 6 : ay, bw, k === 'undo' ? 72 : 84); if (k === 'listen') listenR = r; else rail[k] = r; x -= GAP; }
    } else for (const [k, w] of [['press', 84], ['undo', 72], ['hint', 84], ['play', 84]]) { x -= w; rail[k] = rect(x, k === 'undo' ? ay + 6 : ay, w, k === 'undo' ? 72 : 84); x -= GAP; }
    out = { ...ch, instr, speaker, cards, board, tray, audrey, rail, band, listen: listenR };
  }
  return out;
}

/**
 * The play screen on a phone on its side (the stage is 440 high). Everything that is a control keeps its size; what
 * gives way is the picture: Audrey and the band step out, the wish cards become one row of small chips, the board
 * and the crate share what is left. Home, Hear and Sound make one row at the top, the four big buttons one column.
 */
function compactPlay(view, { cardRows, boardWish, trayWish, listen, tabs, stage }) {
  const ch = chrome(view); const { left: L, top: T, right: R, bottom: B } = ch;
  const home = ch.home; const sound = ch.sound;
  const speaker = rect(L + 72 + 8, T, 72, 72);
  const listenR = listen ? rect(sound.x - 8 - 84, T, 84, 72) : null;
  const instrR = (listenR ? listenR.x : sound.x) - 8;
  // the finale's two stages are two round buttons at the top, so that the board keeps all its height
  const tabRects = tabs ? [rect(speaker.x + 72 + 8, T, 72, 72), rect(speaker.x + 2 * (72 + 8), T, 72, 72)] : null;
  const instrX = tabs ? tabRects[1].x + 72 + 8 : speaker.x + 72 + 8;
  const instr = rect(instrX, T, instrR - instrX, 72);
  const railW = 84; const railH = 68;
  const rail = {}; let y = T + 72 + 8;
  for (const k of ['play', 'hint', 'undo', 'press']) { rail[k] = rect(R - railW, y, railW, railH); y += railH + 6; }
  const mainR = R - railW - 10;
  const cardH = 30; const cardsH = cardRows * cardH + (cardRows - 1) * 6;
  const cards = rect(L, T + 72 + 8, mainR - L, cardsH);
  const boardY = cards.y + cardsH + 8;
  const trayH = tabs ? (stage === 1 ? 100 : 124) : 112; void trayWish;
  const trayY = B - trayH;
  const board = rect(L, boardY, mainR - L, Math.min(boardWish, trayY - 6 - boardY));
  const tray = rect(L, trayY, mainR - L, trayH);
  const none = rect(0, 0, 0, 0);
  return { ...ch, home, sound, instr, speaker, cards, board, tray, audrey: none, rail, band: none, listen: listenR, tabs: tabRects };
}

/** Cell width for a board of `cells` cells in `width` px with a label column. */
export function cellWidth(width, cells, label = 96) { return Math.floor((width - label) / cells); }

/** A list of every control rectangle of a layout (for the layout test). */
export function controlRects(l) {
  const out = [];
  const add = (name, r, min = MIN_TARGET) => { if (r) out.push({ name, ...r, min }); };
  add('home', l.home, 72); add('sound', l.sound, 64);
  if (l.speaker) add('speaker', l.speaker, l.speaker.w);
  if (l.listen) add('listen', l.listen, 68);
  if (l.rail) for (const [k, r] of Object.entries(l.rail)) add(k, r, r.h < 84 ? 68 : k === 'undo' ? 72 : 84);
  if (l.buttons) for (const [k, r] of Object.entries(l.buttons)) add(k, r, 84);
  if (l.about) add('about', l.about, 64);
  return out;
}
