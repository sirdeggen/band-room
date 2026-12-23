import { el, box, bustEl, px, hitEl } from './common.js';
import { layerHits, tangles } from '../rules.js';

import { icon } from './common.js';

const STAR = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 2l4 12 12-4-8 10 10 8-13 1 1 13-9-10-9 10 1-13-13-1 10-8-8-10 12 4z" fill="#17120F"/></svg>';
const SCRIBBLE = '<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M4 18C2 8 14 4 14 12S6 22 10 24 24 18 22 8 12 14 16 22" fill="none" stroke="#17120F" stroke-width="2.6" stroke-linecap="round"/></svg>';

/** Stamps on lanes (puzzles 5 to 7 and the finale's first stage): slide a part until its shapes stand apart. */
export function layerView(env, q, access) {
  // q is the layer part ({ cells, lanes, rules }); access: { get(state) -> shifts, set(state, shifts) -> state }
  const N = q.cells; const lanes = q.lanes;
  let shown = false; let active = true; let board; let tray; let geom = { w: 800, h: 330 }; let last = null; let dnd = null; let selected = null; let preview = null;
  let cw = 90; let laneH = 64; let x0 = 100; let y0 = 40;
  const star = new Set((q.rules.find((r) => r.r === 'tutti') || { cells: [] }).cells);
  const free = new Set((q.rules.find((r) => r.r === 'keepFree') || { cells: [] }).cells);

  const shiftsOf = (state) => ({ ...access.get(state), ...(preview || {}) });

  function render(state) {
    last = state;
    board.innerHTML = '';
    const sh = shiftsOf(state);
    const cmp = env.compact; const labelW = cmp ? 72 : 92; x0 = labelW + 8; cw = Math.floor((geom.w - x0 - 14 - (cmp ? 48 : 56)) / N); // 56 px of gutter on the right for the slide arrows, so no hit ever sits under them
    y0 = cmp ? 30 : 42; // a phone on its side: a slimmer ruler and lanes that share the height
    laneH = cmp ? Math.max(26, Math.min(108, Math.floor((geom.h - y0 - 4) / lanes.length))) : Math.max(52, Math.min(108, Math.floor((geom.h - 50) / lanes.length)));
    // ruler
    for (let b = 0; b < N / 2; b += 1) { const n = el('div', 'beat-no', String(b + 1)); box(n, x0 + b * 2 * cw, cmp ? 0 : 4, 2 * cw, cmp ? 20 : 26); board.append(n); }
    for (let c = 0; c <= N; c += 1) { const t = el('i', c % 2 ? 'tick half' : 'tick'); box(t, x0 + c * cw - 1, cmp ? 20 : 28, 2, c % 2 ? 4 : 8); board.append(t); }
    const hits = layerHits({ cells: N, lanes }, sh); const tg = tangles({ cells: N, lanes, rules: q.rules }, sh);
    // lane rows
    lanes.forEach((l, i) => {
      const y = y0 + i * laneH;
      const row = el('div', `lane lane-${l.who}${i % 2 ? ' alt' : ''}${selected === l.who ? ' selected' : ''}${l.fixed ? ' fixed' : ''}`); box(row, 8, y, geom.w - 16, laneH); row.dataset.lane = l.who;
      board.append(row);
      const lab = bustEl(l.who, 'idle', Math.min(laneH - 8, 64)); box(lab, 14, y + (laneH - Math.min(laneH - 8, 64)) / 2, Math.min(laneH - 8, 64), Math.min(laneH - 8, 64)); lab.classList.add('lane-bust'); lab.dataset.who = l.who; board.append(lab);
      if (l.fixed) { const pin = el('span', 'pin', icon('lock')); box(pin, labelW - 18, y + laneH - 30, 24, 24); pin.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="9" r="6" fill="#DF1F78" stroke="#17120F" stroke-width="2.4"/><path d="M12 14v8" stroke="#17120F" stroke-width="3" stroke-linecap="round"/></svg>'; board.append(pin); }
      if (!l.fixed) { const ch = el('span', 'lane-chev', '<svg viewBox="0 0 44 28" aria-hidden="true"><path d="M14 4L4 14L14 24M30 4L40 14L30 24" fill="none" stroke="#17120F" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>'); box(ch, x0 + N * cw + 8, y + laneH / 2 - 14, 44, 28); board.append(ch); }
      // cells (the places a stamp's first hit can land)
      for (let c = 0; c < N; c += 1) {
        const cell = el('div', `slot cell${c % 2 ? ' off' : ''}`); box(cell, x0 + c * cw, y, cw, laneH); cell._slot = { id: `${l.who}:${c}` }; cell.dataset.slot = `${l.who}:${c}`; cell.dataset.c0 = String(c); cell.dataset.c1 = String(c + 1); row.after && board.append(cell);
      }
      // hits
      const cells = [...new Set(hits[l.who])].sort((a, b) => a - b);
      cells.forEach((c, k) => {
        const size = Math.min(cw, laneH) * 0.78;
        const h = hitEl(l.who, size, tg[c] ? 'knot' : '');
        const off = tg[c] ? (lanes.findIndex((x) => x.who === l.who) % 2 ? 3 : -3) : 0;
        box(h, x0 + c * cw + (cw - size) / 2 + off, y + (laneH - size) / 2 + (tg[c] ? -off * 0.6 : 0), size, size);
        h.dataset.c0 = String(c); h.dataset.c1 = String(c + 1); h.dataset.hit = `${l.who}:${c}`; h.dataset.first = k === 0 ? '1' : '0';
        if (c === (l.stamp[0] + (l.fixed ? 0 : sh[l.who] ?? 0)) % N) h.dataset.firstHit = '1';
        board.append(h);
      });
    });
    // star and kept-free columns
    for (const c of star) { const s = el('div', 'tutti-col'); box(s, x0 + c * cw, 8, cw, 34 + lanes.length * laneH); board.append(s); const st = el('div', 'tutti-star', STAR); box(st, x0 + c * cw + cw / 2 - 16, 2, 32, 32); board.append(st); }
    for (const c of free) { const s = el('div', 'free-col'); box(s, x0 + c * cw + 2, y0 + 2, cw - 4, lanes.length * laneH - 4); s.innerHTML = '<span>breath</span>'; board.append(s); }
    for (const c of Object.keys(tg)) { const band = el('div', 'clash-col'); box(band, x0 + c * cw, y0, cw, lanes.length * laneH); board.append(band); }
    for (const c of Object.keys(tg)) { const g = el('div', 'knot-glyph', SCRIBBLE); box(g, x0 + c * cw + cw / 2 - 22, 0, 44, 44); g.dataset.knot = c; board.append(g); }
    // the first time a lane board opens, the first part that can move gives one small wiggle: this is how it moves
    if (!shown) { shown = true; setTimeout(() => board.querySelector('.lane:not(.fixed)')?.classList.add('wiggle'), 900); }
    // playhead
    const ph = el('div', 'playhead'); box(ph, x0, 6, 6, 40 + lanes.length * laneH); ph.hidden = true; board.append(ph);
    // tray: arrows for the selected lane
    tray.innerHTML = '';
    if (selected) {
      const l = lanes.find((x) => x.who === selected); const step = l?.step || 1;
      const wrap = el('div', 'nudge-row');
      wrap.append(el('div', 'nudge-hint', `Slide ${selected[0].toUpperCase()}${selected.slice(1)}`));
      const mk = (dir) => { const b = el('button', 'nudge', icon(dir < 0 ? 'prevPage' : 'nextPage', '#FFF6DC'), { type: 'button', 'aria-label': dir < 0 ? 'Slide left' : 'Slide right' }); b.dataset.nudge = String(dir); b.dataset.keepHeld = '1'; b.setAttribute('data-keep-held', ''); b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); env.change(setShiftIn(last, selected, ((sh[selected] ?? 0) + dir * step + N) % N), { slot: 0, lane: selected }); }); return b; };
      wrap.append(mk(-1), mk(1));
      tray.append(wrap);
    } else {
      const wrap = el('div', 'legend');
      for (const l of lanes) {
        const chip = el('div', 'legend-chip'); const nm = l.who === 'rain' ? 'Rain' : l.who[0].toUpperCase() + l.who.slice(1);
        const h = hitEl(l.who, 36); h.classList.add('legend-shape'); h.style.position = 'relative'; h.style.mixBlendMode = 'normal';
        chip.append(h, el('span', 'legend-name', nm + (l.fixed ? ' stays' : '')));
        wrap.append(chip);
      }
      wrap.append(el('div', 'tray-hint', 'Slide each part along its lane.'));
      tray.append(wrap);
    }
  }
  const setShiftIn = (state, who, s) => access.set(state, { ...access.get(state), [who]: s });

  function laneAt(y) { const i = Math.floor((y - board.getBoundingClientRect().top - y0) / laneH); return lanes[i] || null; }

  // custom pointer handling: sliding a stamp live
  function attach() {
    let st = null;
    board.addEventListener('pointerdown', (e) => {
      if (!active || st) return; // another stage owns the board, or a finger is already sliding
      const r = board.getBoundingClientRect();
      const l = laneAt(e.clientY); if (!l || e.clientX - r.left < x0 - 70) return;
      if (e.target.closest('button')) return;
      if (l.fixed) { const lane = board.querySelector(`.lane-${l.who}`); lane?.classList.remove('wiggle'); void lane?.offsetWidth; lane?.classList.add('wiggle'); env.sfx.knock?.(); return; }
      st = { id: e.pointerId, x: e.clientX, who: l.who, s0: shiftsOf(last)[l.who] ?? 0, moved: false, lane: l, cell: Math.floor((e.clientX - r.left - x0) / cw) };
      try { board.setPointerCapture(e.pointerId); } catch { /* ok */ }
      e.stopPropagation();
    });
    board.addEventListener('pointermove', (e) => {
      if (!active || !st || e.pointerId !== st.id) return;
      const dx = e.clientX - st.x;
      if (!st.moved && Math.abs(dx) < 8) return;
      if (!st.moved) { st.moved = true; env.sfx.tick?.(); selected = null; }
      const step = st.lane.step;
      const dc = Math.round(dx / cw / step) * step;
      const s = (((st.s0 + dc) % N) + N) % N;
      if (!preview || preview[st.who] !== s) { preview = { [st.who]: s }; render(last); }
    });
    const end = (e) => {
      if (!active || !st || e.pointerId !== st.id) return;
      const s = st; st = null;
      try { board.releasePointerCapture(e.pointerId); } catch { /* ok */ }
      if (s.moved) {
        const to = preview?.[s.who] ?? s.s0; preview = null;
        const next = to === s.s0 ? null : setShiftIn(last, s.who, to);
        if (next) env.change(next, { slot: to, lane: s.who }); else render(last);
        return;
      }
      // a tap: select the lane, or if it is already selected move its first hit to the tapped cell
      if (selected === s.who) {
        const r = board.getBoundingClientRect(); const cell = Math.max(0, Math.min(N - 1, Math.floor((e.clientX - r.left - x0) / cw)));
        const want = ((cell - s.lane.stamp[0]) % N + N) % N;
        const snapped = Math.round(want / s.lane.step) * s.lane.step % N;
        selected = null;
        if (snapped !== s.s0) env.change(setShiftIn(last, s.who, snapped), { slot: cell, lane: s.who }); else render(last);
        return;
      }
      selected = s.who; env.sfx.tick?.(); render(last);
    };
    board.addEventListener('pointerup', end);
    board.addEventListener('pointercancel', (e) => { if (!active || (st && e.pointerId !== st.id)) return; st = null; preview = null; if (last) render(last); });
  }

  return {
    mount(b, t, g, gt, d) { board = b; tray = t; geom = g; dnd = d; attach(); },
    resize(g) { geom = g; if (last) render(last); },
    render,
    drop() { return null; },
    sound(state, piece, slotId) { return null; },
    locate(op, state) {
      const cur = access.get(state)[op.who] ?? 0; const l = lanes.find((x) => x.who === op.who);
      const first = board.querySelector(`[data-hit][data-first-hit="1"][data-hit^="${op.who}:"]`);
      const toCell = (l.stamp[0] + op.shift) % N;
      const target = board.querySelector(`[data-slot="${op.who}:${toCell}"]`);
      let diff = (((op.shift - cur) % N) + N) % N; if (diff > N / 2) diff -= N;
      return { from: first, to: target, dx: diff * cw, why: `slide ${op.who} ${diff} cells` };
    },
    target(t) { if (t.type === 'cell') return board.querySelector(`[data-knot="${t.cell}"]`) || board.querySelector(`[data-slot$=":${t.cell}"]`); return board.querySelector(`.lane-${t.at}`); },
    playAt(cell) { const c = cell % N; board.querySelectorAll('[data-hit]').forEach((e) => e.classList.toggle('now', +e.dataset.c0 === Math.floor(c))); const ph = board.querySelector('.playhead'); if (ph) { ph.hidden = false; ph.style.left = px(x0 + (cell % N) * cw); } lanes.forEach((l) => { const b = board.querySelector(`.lane-bust[data-who="${l.who}"]`); if (b) b.classList.toggle('now', (hitsNow(l, cell % N))); }); },
    clearPlay() { board.querySelectorAll('.now').forEach((e) => e.classList.remove('now')); const ph = board.querySelector('.playhead'); if (ph) ph.hidden = true; },
    deselect() { selected = null; },
    setActive(on) { active = on; if (!on) { selected = null; preview = null; } },
    barFull() { return false; },
  };
  function hitsNow(l, c) { const s = shiftsOf(last)[l.who] ?? 0; return l.stamp.some((x) => (x + (l.fixed ? 0 : s)) % N === Math.floor(c)); }
}
