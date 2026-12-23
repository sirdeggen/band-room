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
  el.innerHTML = figureSvg(who, { state, title });
  if (!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches) el.firstElementChild?.animate?.([{ transform: 'translateY(6px) scale(.985)' }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.3,1.4,.5,1)' });
}
export function placeFigure(el, view, head, z = 0) {
  const b = figureBox(view, head);
  Object.assign(el.style, { left: `${b.left}px`, top: `${b.top}px`, width: `${b.width}px`, height: `${b.height}px`, zIndex: String(z) });
}
