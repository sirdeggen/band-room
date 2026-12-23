import { cover } from '../layout.js';
import { figureSvg } from './cast-art.js';

/**
 * Where the band stands when it is shown as a group (the title, the story, the resting scenes).
 * Heads are placed in design units: {x, y} is the head centre, k the size of a figure unit.
 */
export const GROUPS = {
  title: {
    land: { daddy: { x: 135, y: 452, k: 1.3 }, mommy: { x: 345, y: 448, k: 1.28 }, mia: { x: 755, y: 442, k: 1.28 }, luke: { x: 885, y: 496, k: 1.12 }, audrey: { x: 530, y: 372, k: 1.66 } },
    port: { daddy: { x: 128, y: 520, k: 1.05 }, luke: { x: 640, y: 480, k: 0.94 }, mommy: { x: 130, y: 650, k: 0.95 }, mia: { x: 625, y: 590, k: 1.06 }, audrey: { x: 378, y: 540, k: 1.52 } },
  },
  stage: {
    land: { daddy: { x: 120, y: 520, k: 1.12 }, mommy: { x: 300, y: 530, k: 1.1 }, mia: { x: 700, y: 530, k: 1.1 }, luke: { x: 870, y: 540, k: 1.04 }, audrey: { x: 500, y: 480, k: 1.5 } },
    port: { daddy: { x: 110, y: 600, k: 1.0 }, mommy: { x: 250, y: 640, k: 0.95 }, mia: { x: 540, y: 640, k: 0.95 }, luke: { x: 660, y: 590, k: 0.9 }, audrey: { x: 380, y: 570, k: 1.34 } },
  },
};

/**
 * How the band stands in each chapter's opening, so no two rooms show the same lineup: everyone at once in the
 * morning, two pushed to the corners of the stage, sitting up the steps, side by side on the tram seats, and a half
 * circle round Mrs. Wren. Heads sit above the caption (design y < 600); the caption only ever covers the floor.
 * Portrait keeps one row (there is no room for more) and varies the heights per chapter.
 */
export const STAGING = {
  1: { daddy: { x: 120, y: 455, k: 1.25 }, mommy: { x: 300, y: 405, k: 1.1 }, audrey: { x: 505, y: 400, k: 1.52 }, mia: { x: 712, y: 430, k: 1.1 }, luke: { x: 890, y: 470, k: 1.12 } },
  2: { daddy: { x: 92, y: 440, k: 1.2 }, luke: { x: 232, y: 485, k: 1.0 }, audrey: { x: 505, y: 395, k: 1.55 }, mommy: { x: 790, y: 440, k: 1.1 }, mia: { x: 918, y: 430, k: 1.1 } },
  3: { daddy: { x: 100, y: 505, k: 1.05 }, luke: { x: 250, y: 462, k: 1.05 }, mommy: { x: 395, y: 418, k: 1.05 }, audrey: { x: 610, y: 425, k: 1.55 }, mia: { x: 860, y: 385, k: 1.08 } },
  4: { luke: { x: 118, y: 405, k: 1.02 }, mommy: { x: 295, y: 395, k: 1.02 }, audrey: { x: 520, y: 380, k: 1.5 }, mia: { x: 745, y: 398, k: 1.02 }, daddy: { x: 905, y: 405, k: 1.08 } },
  5: { daddy: { x: 90, y: 480, k: 0.95 }, luke: { x: 215, y: 470, k: 0.9 }, mommy: { x: 335, y: 450, k: 0.95 }, mia: { x: 455, y: 465, k: 0.92 }, audrey: { x: 620, y: 420, k: 1.35 }, wren: { x: 838, y: 410, k: 1.05 } },
};
const PORT_LIFT = { 1: [0, 0, 0, 0, 0], 2: [0, 40, 0, 0, 0], 3: [50, 25, 0, -15, 0], 4: [0, 0, 0, 0, 0], 5: [0, 0, 0, 0, 0] };
/** Portrait staging: the landscape one, repacked into the narrower room and lifted above the shorter caption. */
export function stagingFor(ch, portrait, who) {
  const land = STAGING[ch]?.[who] || { x: 900, y: 450, k: 1.0 };
  if (!portrait) return land;
  const base = ch === 5
    ? { daddy: { x: 90, y: 535, k: 0.85 }, luke: { x: 200, y: 570, k: 0.8 }, mommy: { x: 290, y: 580, k: 0.85 }, mia: { x: 470, y: 590, k: 0.85 }, audrey: { x: 380, y: 520, k: 1.15 }, wren: { x: 640, y: 570, k: 0.95 } }[who]
    : GROUPS.stage.port[who];
  const i = ['daddy', 'luke', 'mommy', 'mia', 'audrey'].indexOf(who);
  return { ...base, y: base.y - 70 + (PORT_LIFT[ch]?.[i] || 0) };
}

/** CSS box for a figure whose head centre sits at `head` (design units) on this view. */
export function figureBox(view, head) {
  const c = cover(view.design, view.w, view.h);
  const k = head.k * c.s;
  return { left: c.ox + head.x * c.s - (120 + 34) * k, top: c.oy + head.y * c.s - (100 + 20) * k, width: 308 * k, height: 356 * k };
}

/** A positioned figure element. `who` is a cast id; the wrapper keeps its own idle sway. */
export function figureEl(who, state = 'idle', { title = '', cls = '' } = {}) {
  const el = document.createElement('div');
  el.className = `figure ${cls}`.trim();
  el.dataset.who = who;
  el.dataset.state = state;
  el.innerHTML = figureSvg(who, { state, title });
  return el;
}
export function setState(el, who, state, title = '') {
  if (el.dataset.state === state) return;
  el.dataset.state = state;
  el.innerHTML = figureSvg(who, { state, title, crop: el.dataset.crop || null });
  if (!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) el.firstElementChild?.animate?.([{ transform: 'translateY(6px) scale(.985)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.3,1.4,.5,1)' });
}
export function placeFigure(el, view, head, z = 0) {
  const b = figureBox(view, head);
  Object.assign(el.style, { left: `${b.left}px`, top: `${b.top}px`, width: `${b.width}px`, height: `${b.height}px`, zIndex: String(z) });
}
