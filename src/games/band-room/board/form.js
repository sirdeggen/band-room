import { el, box, px } from './common.js';
import { dropCard, cardsLeft } from '../moves.js';

const NAMES = { V: 'Verse', C: 'Chorus', B: 'Bridge', A: "Audrey's tune", D: "Daddy's walk", E: 'Everybody' };
const NAMES16 = { A: "Audrey's tune", B: 'Duet', C: "Luke's break", D: "Daddy's walk", E: 'Everybody' };
const INK = { V: 'teal', C: 'magenta', B: 'mustard', A: 'magenta', D: 'teal', E: 'ink' };

const loudSvg = (n) => `<svg viewBox="0 0 28 20" aria-hidden="true"><path d="M2 7h5l6-5v16l-6-5H2z" fill="#17120F"/>${[0, 1, 2].slice(0, n).map((i) => `<path d="M${16 + i * 4} ${8 - i * 2}q3 ${2 + i * 2} 0 ${4 + i * 4}" fill="none" stroke="#17120F" stroke-width="2" stroke-linecap="round"/>`).join('')}</svg>`;

/** Section sleeves into a row of places: song form (puzzle 15) and the programme (the finale's second stage). */
export function formView(env, q, access) {
  const { p } = env;
  let board; let tray; let geom = { w: 800, h: 300 }; let geomT = { w: 600, h: 180 }; let last = null; let dnd = null;
  const names = q.cards.V ? NAMES : NAMES16;
  const cardEl = (id, { count = null, small = false } = {}) => {
    const c = q.cards[id];
    const e = el('div', `sleeve card-${id} ink-${INK[id]}${small ? ' small' : ''}`);
    const mark = c.loud ? ['loud', 3] : c.quiet ? ['quiet', 1] : ['medium', 2];
    e.innerHTML = `<span class="sl-letter">${id}</span><span class="sl-name">${names[id]}</span><span class="sl-vol">${loudSvg(mark[1])}<em>${mark[0]}</em></span>${count !== null ? `<b class="tile-count">${count}</b>` : ''}`;
    e.dataset.card = id;
    return e;
  };

  function render(state) {
    last = state; const s = access.get(state);
    board.innerHTML = ''; tray.innerHTML = '';
    const n = q.slots; const gx = env.compact ? 14 : 26; const rows = (geom.w - 24 - (n - 1) * gx) / n >= 88 || n <= 3 ? 1 : 2; const per = Math.ceil(n / rows);
    const gapX = gx; const cw = Math.min(170, Math.floor((geom.w - 24 - (per - 1) * gapX) / per)); const ch = Math.min(200, Math.floor((geom.h - 16 - (rows - 1) * 16) / rows));
    const x0 = (geom.w - (per * cw + (per - 1) * gapX)) / 2;
    const slotsEls = [];
    for (let i = 0; i < n; i += 1) {
      const r = Math.floor(i / per); const k = i % per;
      const x = x0 + k * (cw + gapX); const y = 8 + r * (ch + 16);
      const slot = el('div', `slot sleeve-slot${s[i] ? ' filled' : ''}`); box(slot, x, y, cw, ch); slot._slot = { id: i }; slot.dataset.slot = String(i); slot.dataset.c0 = String(8 * i); slot.dataset.c1 = String(8 * i + 8);
      slot.innerHTML = `<b class="slot-no">${i + 1}</b>`; board.append(slot); slotsEls.push({ id: i, el: slot });
      if (s[i]) {
        const c = cardEl(s[i]); box(c, x + 6, y + 6, cw - 12, ch - 12); c.classList.add('placed'); c.dataset.piece = `card${i}`; c.dataset.at = String(i); c.dataset.c0 = String(8 * i); c.dataset.c1 = String(8 * i + 8);
        c._piece = { id: `card:${s[i]}`, from: i, card: s[i], slots: () => slotsEls };
        board.append(c);
      }
      if (k < per - 1) { // the seam between neighbours
        const next = s[i + 1]; const mine = s[i];
        let ok = null;
        const has = (n) => q.rules.some((rr) => rr.r === n);
        if (mine && next) ok = !((has('noSameNeighbour') && mine === next) || (has('noTwoLoud') && q.cards[mine].loud && q.cards[next].loud) || (has('noTwoQuiet') && q.cards[mine].quiet && q.cards[next].quiet));
        const seam = el('div', `seam-glyph ${ok === null ? 'none' : ok ? 'good' : 'tangle'}`, ok === false ? '<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M4 18C2 8 14 4 14 12S6 22 10 24 24 18 22 8 12 14 16 22" fill="none" stroke="#17120F" stroke-width="3" stroke-linecap="round"/></svg>' : '');
        box(seam, x + cw + gapX / 2 - 14, y + ch / 2 - 14, 28, 28); board.append(seam);
      }
    }
    const row = el('div', 'card-tray');
    const ids = Object.keys(q.cards);
    let th = 86; let cwc = 92;
    for (const rows of [1, 2, 3]) {
      const t = Math.min(150, Math.floor((geomT.h - 12 - (rows - 1) * 12) / rows)); const w = Math.min(138, Math.max(92, Math.round(t * 0.92)));
      th = Math.max(86, t); cwc = w;
      if (Math.floor((geomT.w - 12 + 14) / (w + 14)) * rows >= ids.length) break;
    }
    row.classList.toggle('tight', th < 120);
    for (const id of ids) {
      const left = cardsLeft(q, s0(state), id);
      const c = cardEl(id, { count: Math.max(0, left), small: true }); c.style.height = px(th); c.style.width = px(cwc);
      c.classList.add('in-tray'); c.dataset.piece = `tray:${id}`; c.dataset.tray = id; if (left <= 0) c.classList.add('spent');
      c._piece = { id: `card:${id}`, from: null, card: id, locked: left <= 0, slots: () => slotsEls };
      row.append(c);
    }
    tray.append(row);
    dnd?.refresh();
  }
  const s0 = (state) => ({ slots: access.get(state) });

  return {
    mount(b, t, g, gt, d) { board = b; tray = t; geom = g; geomT = gt; dnd = d; },
    resize(g, gt) { geom = g; geomT = gt; if (last) render(last); },
    render,
    drop(piece, slotId, state) {
      const cur = s0(state);
      if (slotId === 'tray') { if (piece.from == null) return null; const n = JSON.parse(JSON.stringify(cur)); n.slots[piece.from] = null; return access.set(state, n.slots); }
      const next = dropCard(q, cur, piece.card, slotId, piece.from);
      return next ? access.set(state, next.slots) : null;
    },
    sound(state, piece, slotId) { return null; },
    playCard(id) { return id; },
    locate(op, state) {
      const s = access.get(state);
      const placed = s.indexOf(op.card);
      let from = tray.querySelector(`[data-tray="${op.card}"]:not(.spent)`);
      if (!from && placed >= 0) from = board.querySelector(`[data-at="${placed}"]`);
      return { from, to: board.querySelector(`[data-slot="${op.slot}"]`), why: `card ${op.card} to ${op.slot}` };
    },
    target(t) { return board.querySelector(`[data-slot="${t.at}"]`); },
    playAt(cell) { board.querySelectorAll('[data-c0]').forEach((e) => { e.classList.toggle('now', cell >= +e.dataset.c0 && cell < +e.dataset.c1); }); },
    clearPlay() { board.querySelectorAll('.now').forEach((e) => e.classList.remove('now')); },
    barFull() { return false; },
  };
}
