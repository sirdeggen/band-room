import { el, box, bustEl, px, SYL, hitEl } from './common.js';
import { TILE } from '../rules.js';
import { dropTile, liftTile, tilesLeft } from '../moves.js';
import { FRIEND_BY_ID } from '../pitch.js';
import { shapeSvg } from '../render/ui-art.js';

/** Notation glyphs for the dictation tiles: note head and stem, beamed pair, rest sign, open note. */
const NOTATION = {
  ta: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="14" cy="30" rx="8" ry="6" fill="#17120F" transform="rotate(-20 14 30)"/><path d="M21 28V6" stroke="#17120F" stroke-width="3"/></svg>',
  titi: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="9" cy="30" rx="6" ry="4.6" fill="#17120F" transform="rotate(-20 9 30)"/><ellipse cx="28" cy="30" rx="6" ry="4.6" fill="#17120F" transform="rotate(-20 28 30)"/><path d="M14 28V8M33 28V8M14 8H33" stroke="#17120F" stroke-width="3.4" fill="none"/></svg>',
  rest: '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M12 8h16v8H12zM16 16v8h12v8H12" fill="#17120F" stroke="#17120F" stroke-width="2"/></svg>',
  taa: '<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="14" cy="30" rx="8" ry="6" fill="none" stroke="#17120F" stroke-width="3.4" transform="rotate(-20 14 30)"/><path d="M21 28V6" stroke="#17120F" stroke-width="3"/></svg>',
};

function tileEl(p, tile, beatW, h, { count = null, notation = false } = {}) {
  const w = TILE[tile].beats * beatW - 6;
  const who = p.kind === 'dictate' ? 'mia' : p.who;
  const f = FRIEND_BY_ID[who];
  const e = el('div', `tile tile-${tile} ink-${f.ink}${f.tint ? ' tint' : ''}`);
  e.style.width = px(w); e.style.height = px(h);
  const sz = Math.min(h - 40, beatW * 0.62);
  let shapes = '';
  if (tile === 'ta') shapes = shapeSvg(f.shape, f.ink, f.tint, { w: sz, h: sz, id: `t${who}` });
  else if (tile === 'titi') shapes = shapeSvg(f.shape, f.ink, f.tint, { w: sz * 0.78, h: sz * 0.78, id: `t${who}` }).repeat(2);
  else if (tile === 'taa') shapes = `<span class="long-shape ink-${f.ink}${f.tint ? ' tint' : ''}" style="width:${px(w - 36)};height:${px(sz * 0.62)}"></span>`;
  else shapes = `<span class="rest-shape" style="width:${px(sz * 0.7)};height:${px(sz * 0.7)}"></span>`;
  e.innerHTML = `<span class="tile-shapes">${shapes}</span><span class="tile-syl">${SYL[tile]}</span>${notation ? `<span class="tile-note">${NOTATION[tile]}</span>` : ''}${count !== null ? `<b class="tile-count">${count}</b>` : ''}`;
  return e;
}

/** Rhythm tiles into bars (puzzles 1 to 4) and the heard rhythm of puzzle 14. */
export function fillView(env) {
  const { p } = env; const dict = p.kind === 'dictate';
  let board; let tray; let geom = { w: 800, h: 300 }; let last = null; let dnd = null; let geomT = { w: 600, h: 180 };
  const nameOf = (tile, beat) => `${SYL[tile]} to beat ${(beat % 4) + 1}`;
  let lamps = null; let beatW = 100; let rowH = 90;

  function render(state) {
    last = state;
    board.innerHTML = ''; tray.innerHTML = '';
    const narrow = env.narrow; const bars = p.bars; const labelW = narrow ? 60 : 88; const innerW = geom.w - labelW - 28; beatW = innerW / 4;
    const slotsEls = [];
    const cmp = env.compact; const gapH = cmp ? 28 : 38; const y0 = cmp ? 6 : 12; // a phone on its side: shorter rows, labels tucked closer
    rowH = Math.max(cmp ? 56 : 64, Math.min(bars === 1 ? 190 : 126, (geom.h - 2 * y0 - 8 - bars * gapH) / bars));
    const cover = Array(4 * bars).fill(false);
    state.tiles.forEach((t, b) => { if (t) for (let k = 0; k < TILE[t].beats; k += 1) cover[b + k] = true; });
    for (let k = 0; k < bars; k += 1) {
      const y = y0 + k * (rowH + gapH);
      board.append(box(el('div', 'row-bg'), 8, y - 6, geom.w - 16, rowH + 12));
      const bz = narrow ? 52 : 72; const lab = bustEl(dict ? 'mia' : p.who, 'idle', bz); box(lab, 8, y + (rowH - bz) / 2, bz, bz); lab.classList.add('lane-bust'); board.append(lab);
      for (let i = 0; i < 4; i += 1) {
        const b = 4 * k + i;
        const s = el('div', `slot slot-beat${cover[b] ? ' covered' : ''}`); box(s, labelW + 12 + i * beatW + 2, y, beatW - 4, rowH);
        s._slot = { id: b }; s.dataset.slot = String(b); s.dataset.beatNo = String((b % 4) + 1); s.dataset.c0 = String(2 * b); s.dataset.c1 = String(2 * b + 2);
        board.append(s); slotsEls.push({ id: b, el: s });
        const n = el('div', 'beat-no', String(i + 1)); box(n, labelW + 12 + i * beatW, y + rowH + 1, beatW, cmp ? 20 : 24); board.append(n);
        const dot = el('i', `meter${cover[b] ? ' on' : ''}`); dot.style.animationDelay = `${i * 0.75}s`; box(dot, labelW + 12 + i * beatW + beatW / 2 - 6, y + rowH + (cmp ? 21 : 26), 12, 8); board.append(dot);
      }
      if (dict) {
        for (let i = 0; i < 4; i += 1) { const lamp = el('i', 'lamp'); lamp.dataset.lamp = String(4 * k + i); box(lamp, labelW + 12 + i * beatW + beatW / 2 - 9, y - 3, 18, 18); board.append(lamp); }
      }
    }
    // tiles on the board
    state.tiles.forEach((t, b) => {
      if (!t) return;
      const k = Math.floor(b / 4);
      const e = tileEl(p, t, beatW, rowH - 8, { notation: dict });
      box(e, labelW + 12 + (b % 4) * beatW + 3, y0 + k * (rowH + gapH) + 4, TILE[t].beats * beatW - 6, rowH - 8);
      e.dataset.piece = `${t}@${b}`; e.dataset.at = String(b); e.dataset.c0 = String(2 * b); e.dataset.c1 = String(2 * (b + TILE[t].beats)); e.classList.add('placed');
      e._piece = { id: `tile:${t}`, from: b, tile: t, slots: () => slotsEls };
      board.append(e);
    });
    // the tray
    const types = dict ? ['ta', 'titi', 'taa', 'rest'] : Object.keys(p.rack).filter((t) => p.rack[t] > 0);
    const trayRow = el('div', 'tray-row');
    // standing up on a phone the tiles keep the board's width and wrap into two rows rather than shrink
    const beatsAll = types.reduce((a, x) => a + TILE[x].beats, 0);
    const twoRows = narrow && beatsAll * beatW + types.length * 14 > geomT.w - 24;
    const th = Math.max(64, Math.min(110, twoRows ? Math.floor((geomT.h - 28 - 12) / 2) : geomT.h - 28));
    const tw = beatW;
    for (const t of types) {
      const left = tilesLeft(p, state, t);
      const e = tileEl(p, t, tw * (twoRows ? 1 : Math.min(1, (geomT.w - 24) / (beatsAll * tw + types.length * 14))), th, { count: dict ? null : Math.max(0, left), notation: dict });
      e.dataset.piece = `tray:${t}`; e.dataset.tray = t; e.classList.add('in-tray'); if (!dict && left <= 0) e.classList.add('spent');
      e._piece = { id: `tile:${t}`, from: null, tile: t, locked: !dict && left <= 0, slots: () => slotsEls };
      trayRow.append(e);
    }
    tray.append(trayRow);
    if (dict) lamps = null;
    dnd?.refresh();
    last = state;
  }

  return {
    mount(b, t, g, gt, d) { board = b; tray = t; geom = g; geomT = gt; dnd = d; },
    resize(g, gt) { geom = g; geomT = gt; if (last) render(last); },
    render,
    drop(piece, slotId, state) {
      if (slotId === 'tray') return piece.from != null ? liftTile(state, piece.from) : null;
      const next = dropTile(p, state, piece.tile, slotId, piece.from);
      if (!next) { // a tile that does not fit: the empty gap glows once
        const bar = Math.floor(slotId / 4);
        board.querySelectorAll('.slot-beat').forEach((s) => { if (Math.floor(+s.dataset.slot / 4) === bar) { s.classList.add('flash'); setTimeout(() => s.classList.remove('flash'), 600); } });
        return null;
      }
      return next;
    },
    sound(state, piece, slotId) { return slotId === 'tray' ? null : { inst: FRIEND_BY_ID[dict ? 'mia' : p.who].inst, degree: 2, slot: slotId }; },
    locate(op, state) {
      const slot = board.querySelector(`[data-slot="${op.beat}"]`);
      const from = tray.querySelector(`[data-tray="${op.tile}"]`);
      return { from, to: slot, why: nameOf(op.tile, op.beat) };
    },
    target(t) { return board.querySelector(`[data-slot="${t.at}"]`); },
    barFull(prev, next) {
      const full = (s) => s.tiles.reduce((a, t, b) => (t ? a + TILE[t].beats : a), 0);
      for (let k = 0; k < p.bars; k += 1) {
        const cnt = (s) => s.tiles.reduce((a, t, b) => (t && Math.floor(b / 4) === k ? a + TILE[t].beats : a), 0);
        if (cnt(prev) < 4 && cnt(next) === 4) return true;
      }
      void full; return false;
    },
    lamps(state, target) {
      // lamps light where a beat sounds the same as the hummed one
      const sound = (tiles) => { const o = Array(4 * p.bars).fill(''); let b = 0; for (const t of tiles.filter(Boolean)) { const w = TILE[t].beats; o[b] = t === 'rest' ? '-' : t; for (let k = 1; k < w; k += 1) o[b + k] = '~'; b += w; } return o; };
      const mine = sound(state.tiles); const theirs = sound(target);
      board.querySelectorAll('[data-lamp]').forEach((l) => { const i = +l.dataset.lamp; l.classList.toggle('lit', mine[i] === theirs[i] && mine[i] !== ''); l.classList.add('shown'); });
    },
    clearLamps() { board.querySelectorAll('[data-lamp]').forEach((l) => l.classList.remove('lit', 'shown')); },
    playAt(cell) { board.querySelectorAll('[data-c0]').forEach((e) => { const on = cell >= +e.dataset.c0 && cell < +e.dataset.c1; e.classList.toggle('now', on); }); },
    clearPlay() { board.querySelectorAll('.now').forEach((e) => e.classList.remove('now')); },
    hitEl,
  };
}
