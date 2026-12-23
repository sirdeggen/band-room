import { el, box, bustEl, px, pitchTile } from './common.js';

const LADDER = 6;
const arrowSvg = (m) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${m === 'U' ? 'M12 20V5M5 12l7-7 7 7' : m === 'D' ? 'M12 4v15M5 12l7 7 7-7' : 'M4 12h16'}" fill="none" stroke="#17120F" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/**
 * Pitch tiles into tall columns: call and response, passing a tune round, the tram's pattern and
 * a tune's contour (puzzles 8 to 13). A column is one drop target; the tile inside it sits at the
 * height of its note, over a faint six-line ladder, and a thin skyline joins the tiles of a phrase.
 */
export function pitchView(env) {
  const { p } = env;
  let board; let tray; let geom = { w: 800, h: 330 }; let last = null; let geomT = { w: 600, h: 180 }; let dnd = null;
  const trayPiece = (d) => ({ id: `pitch:${d}`, from: null, degree: d });

  // each kind describes its groups of columns: { part, key, who, n, given[] }
  const groups = (state) => {
    switch (p.kind) {
      case 'callresp': return [{ part: 'call', who: 'mia', label: 'Mia', cells: state.call, given: p.call.map((d) => d !== 'free'), off: 0 }, { part: 'answer', who: 'audrey', label: 'Audrey', cells: state.answer, given: [false, false, false, false], off: 8 }];
      case 'chain': return [{ part: `bar${state.open}`, bar: state.open, who: ['daddy', 'mia', 'mommy', 'audrey'][state.open], label: ['Daddy', 'Mia', 'Mommy', 'Audrey'][state.open], cells: state.bars[state.open], given: p.bars[state.open] ? [true, true, true, true] : [false, false, false, false], off: 8 * state.open }];
      case 'loop': return [{ part: 'lane', who: 'audrey', label: '', cells: state.lane, given: state.lane.map((_, i) => p.known[i] != null), off: 0 }];
      case 'contour': return [{ part: 'mel', who: 'audrey', label: 'Tune', cells: state.mel, given: state.mel.map(() => false), off: 0 }];
      default: return [];
    }
  };
  const slotId = (g, i) => (p.kind === 'chain' ? `bar${g.bar}:${i}` : `${g.part}:${i}`);
  const isHome = (d) => d === 0 || d === 5;

  function column(cells, g, i, x, y, w, h, slotsEls, opts = {}) {
    const id = slotId(g, i); const d = cells[i];
    const col = el('div', `col slot${g.given[i] ? ' given' : ''}${d == null ? ' empty' : ''}`); box(col, x, y, w, h);
    col._slot = { id }; col.dataset.slot = id; col.dataset.c0 = String(g.off + 2 * i); col.dataset.c1 = String(g.off + 2 * i + 2);
    let lines = ''; for (let k = 0; k < LADDER; k += 1) lines += `<i style="top:${(k + 0.5) * (100 / LADDER)}%"></i>`;
    col.innerHTML = `<span class="ladder">${lines}</span>`;
    if (d == null) col.insertAdjacentHTML('beforeend', '<span class="rest-ring"></span>');
    // a note stands at the height of its pitch; in a short column (a phone on its side) the tile keeps its size and the ladder is spread over what is left
    const tileH = env.compact ? 30 : Math.min(34, h / LADDER - 2);
    const centreOf = (deg) => (env.compact ? tileH / 2 + ((5 - deg) / 5) * (h - tileH) : (5 - deg + 0.5) * (h / LADDER));
    if (opts.ghost != null && d == null) { const gt = pitchTile(g.who, opts.ghost, { w: Math.min(w - 8, 64), h: 30, ghost: true }); gt.style.top = px(env.compact ? centreOf(opts.ghost) - 15 : Math.max(8, (5 - opts.ghost + 0.5) * (h / LADDER) - 15)); gt.style.left = px((w - Math.min(w - 8, 64)) / 2); col.append(gt); }
    board.append(col);
    slotsEls.push({ id, el: col });
    let tileEl = null;
    if (d != null) {
      const tw = Math.min(w - 8, 68); const th = tileH;
      tileEl = pitchTile(g.who, d, { w: tw, h: th });
      box(tileEl, x + (w - tw) / 2, y + centreOf(d) - th / 2, tw, th);
      tileEl.dataset.piece = `${g.part}${i}`; tileEl.dataset.at = id; tileEl.classList.add('placed'); tileEl.dataset.c0 = col.dataset.c0; tileEl.dataset.c1 = col.dataset.c1;
      if (g.given[i]) tileEl.classList.add('given');
      else tileEl._piece = { id: `pitch:${d}`, from: id, degree: d, slots: () => slotsEls.filter((s) => !s.given) };
      board.append(tileEl);
    }
    return { cx: x + w / 2, cy: tileEl ? y + centreOf(d) : null, d, col, tile: tileEl };
  }

  function skyline(pts) {
    const ps = pts.filter((q) => q.cy != null);
    if (ps.length < 2) return;
    const svg = `<svg class="skyline" width="${geom.w}" height="${geom.h}" aria-hidden="true"><polyline points="${ps.map((q) => `${q.cx},${q.cy}`).join(' ')}" fill="none" stroke="#17120F" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
    board.insertAdjacentHTML('beforeend', svg);
  }

  function render(state) {
    last = state;
    board.innerHTML = ''; tray.innerHTML = '';
    const slotsEls = [];
    const gs = groups(state);
    if (p.kind === 'callresp') {
      const labelH = env.compact ? 34 : 40; const gap = 28; const colW = Math.min(112, Math.floor((geom.w - 2 * 14 - gap) / 8)); const colH = Math.min(260, geom.h - labelH - 22);
      const totalW = 8 * colW + gap; const x0 = (geom.w - totalW) / 2;
      gs.forEach((g, gi) => {
        const gx = x0 + gi * (4 * colW + gap);
        const lab = el('div', 'grp-label', `${gi === 0 ? 'Call' : 'Answer'}`); box(lab, gx, 6, 4 * colW, 30); board.append(lab);
        const bus = bustEl(g.who, 'idle', 40); box(bus, gx + 4 * colW - 44, 2, 40, 40); bus.classList.add('mini-bust'); board.append(bus);
        const pts = [];
        for (let i = 0; i < 4; i += 1) pts.push(column(g.cells, g, i, gx + i * colW, labelH + 6, colW - 4, colH, slotsEls));
        skyline(pts);
      });
      slotsEls.forEach((s) => { s.given = s.el.classList.contains('given'); });
    } else if (p.kind === 'chain') {
      const g = gs[0]; const thumbH = env.compact ? 68 : 76; const gap = 8; const rib = env.narrow ? 18 : 34; const tw = Math.floor((geom.w - 24 - 3 * rib) / 4);
      // thumbnails with ribbons between them
      const lastNote = (b) => [...b].reverse().find((d) => d != null);
      for (let b = 0; b < 4; b += 1) {
        const tx = 12 + b * (tw + rib);
        const th = el('button', `thumb${b === state.open ? ' open' : ''}`, `<span class="thumb-who">${['Daddy', 'Mia', 'Mommy', 'Audrey'][b]}</span><svg viewBox="0 0 80 36" aria-hidden="true">${state.bars[b].map((d, i) => (d == null ? '' : `<rect x="${4 + i * 19}" y="${30 - d * 5.2}" width="15" height="5" rx="2.5" fill="#17120F"/>`)).join('')}</svg>`, { type: 'button', 'aria-label': `Open turn ${b + 1}` });
        box(th, tx, 4, tw, thumbH); th.dataset.thumb = String(b); th.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); env.open(b); }); board.append(th);
        if (b < 3) {
          const a = lastNote(state.bars[b]); const nb = state.bars[b + 1][0];
          const ok = a != null && nb != null && a === nb;
          board.insertAdjacentHTML('beforeend', `<svg class="ribbon ${ok ? 'taut' : 'slack'}" style="left:${px(tx + tw)};top:${px(4 + thumbH / 2 - 10)}" width="${rib}" height="30" aria-hidden="true"><path d="${ok ? `M0 12H${rib}` : `M0 12Q${rib / 2} 30 ${rib} 12`}" fill="none" stroke="${ok ? '#0C8087' : '#17120F'}" stroke-width="${ok ? 6 : 3}" ${ok ? '' : 'stroke-dasharray="5 5"'} stroke-linecap="round"/></svg>`);
        }
      }
      const top = thumbH + (env.compact ? 8 : 16); const colH = Math.min(230, geom.h - top - (env.compact ? 4 : 10)); const colW = Math.min(120, Math.floor((geom.w - 40) / 4)); const x0 = (geom.w - 4 * colW) / 2;
      const pts = [];
      for (let i = 0; i < 4; i += 1) pts.push(column(g.cells, g, i, x0 + i * colW, top, colW - 6, colH, slotsEls, { ghost: i === 0 && state.bars[state.open][0] == null && state.open > 0 ? lastNote(state.bars[state.open - 1]) : null }));
      skyline(pts);
      slotsEls.forEach((s) => { s.given = s.el.classList.contains('given'); });
      void gap;
    } else if (p.kind === 'loop') {
      const g = gs[0]; const n = p.n; const per = p.period === 'hidden' ? null : p.period;
      const rows = !env.narrow && geom.w >= geom.h * 1.2 ? 1 : 2; const perRow = Math.ceil(n / rows);
      const colW = Math.min(76, Math.floor((geom.w - 24) / perRow)); const colH = Math.min(220, Math.floor((geom.h - 20 - (rows - 1) * 22) / rows) - 10);
      const x0 = (geom.w - perRow * colW) / 2;
      for (let r = 0; r < rows; r += 1) {
        const pts = [];
        for (let k = 0; k < perRow; k += 1) {
          const i = r * perRow + k; if (i >= n) break;
          const ghost = per && i >= per && g.cells[i] == null ? g.cells[i % per] : null;
          pts.push(column(g.cells, g, i, x0 + k * colW, 10 + r * (colH + 28), colW - 4, colH, slotsEls, { ghost }));
          if (per && i % per === 0 && i > 0) { // carriage seam
            const seam = el('i', `seam${g.cells.slice(i, i + per).every((d, j) => d != null && d === g.cells[j]) ? ' closed' : ''}`); box(seam, x0 + k * colW - 5, 10 + r * (colH + 28) - 4, 5, colH + 8); board.append(seam);
          }
          if (!per && i % 4 === 0 && i > 0) { const snow = el('i', 'snow-seam'); box(snow, x0 + k * colW - 5, 10 + r * (colH + 28), 6, colH); board.append(snow); }
        }
        skyline(pts);
      }
      slotsEls.forEach((s) => { s.given = s.el.classList.contains('given'); });
    } else if (p.kind === 'contour') {
      const g = gs[0]; const n = p.under.length;
      const shape = p.rules.find((r) => r.r === 'shape')?.moves || '';
      const colW = Math.min(100, Math.floor((geom.w - 30) / n)); const x0 = (geom.w - n * colW) / 2;
      const arrowsH = env.compact ? 36 : 40; const underH = env.compact ? 62 : 70; const colH = Math.min(230, geom.h - arrowsH - underH - 20);
      for (let i = 0; i < shape.length; i += 1) {
        // each arrow sits on a bracket that joins the two columns it speaks about
        const br = el('i', 'arrow-brk', `<svg viewBox="0 0 ${colW} 12" preserveAspectRatio="none" aria-hidden="true"><path d="M2 11V3H${colW - 2}V11" fill="none" stroke="#17120F" stroke-width="3" stroke-linejoin="round"/></svg>`); box(br, x0 + i * colW + colW / 2, 30, colW, 12); board.append(br);
        const a = el('span', 'arrow', arrowSvg(shape[i])); box(a, x0 + (i + 1) * colW - 17, 2, 34, 28); board.append(a);
      }
      const pts = [];
      for (let i = 0; i < n; i += 1) pts.push(column(g.cells, g, i, x0 + i * colW, arrowsH + 6, colW - 4, colH, slotsEls));
      skyline(pts);
      p.under.forEach((d, i) => {
        const u = pitchTile('mommy', d, { w: Math.min(colW - 14, 54), h: 24 }); u.classList.add('under'); box(u, x0 + i * colW + (colW - Math.min(colW - 14, 54)) / 2 - 2, arrowsH + colH + 14, Math.min(colW - 14, 54), 24); board.append(u);
        if (g.cells[i] != null && ((g.cells[i] === 5 ? 0 : g.cells[i]) === (d === 5 ? 0 : d))) { const k = el('i', 'same-knot'); box(k, x0 + i * colW + colW / 2 - 10, arrowsH + colH - 4, 20, 20); k.innerHTML = '<svg viewBox="0 0 28 28" aria-hidden="true"><path d="M4 18C2 8 14 4 14 12S6 22 10 24 24 18 22 8 12 14 16 22" fill="none" stroke="#17120F" stroke-width="3" stroke-linecap="round"/></svg>'; board.append(k); }
      });
      const lab = el('div', 'under-label', 'The tram plays'); box(lab, x0, arrowsH + colH + 14 + 28, 200, 22); board.append(lab);
      slotsEls.forEach((s) => { s.given = s.el.classList.contains('given'); });
    }
    // the tray: six pitch tiles, as many as she wants
    const who = p.kind === 'callresp' ? 'audrey' : p.kind === 'chain' ? ['daddy', 'mia', 'mommy', 'audrey'][state.open] : 'audrey';
    const per = geomT.w < 440 ? 3 : 6; const th = env.compact ? Math.max(56, Math.min(68, geomT.h - 20)) : per === 3 ? Math.max(56, Math.min(env.narrow ? 70 : 64, Math.floor((geomT.h - 40) / 2))) : Math.max(56, Math.min(64, geomT.h - 40)); const tw = Math.min(96, Math.floor((geomT.w - 20 - (per - 1) * 10) / per));
    const row = el('div', 'pitch-tray');
    for (let d = 0; d < 6; d += 1) {
      const t = pitchTile(who, d, { w: tw, h: th });
      t.classList.add('in-tray'); t.dataset.piece = `tray:${d}`; t.dataset.tray = `p${d}`;
      t._piece = { ...trayPiece(d), slots: () => slotsEls.filter((s) => !s.given) };
      row.append(t);
    }
    tray.append(row);
    dnd?.refresh();
  }

  const setAt = (state, slotId, d) => {
    const s = JSON.parse(JSON.stringify(state));
    const [part, ix] = slotId.split(':'); const i = +ix;
    if (p.kind === 'callresp') s[part][i] = d;
    else if (p.kind === 'chain') s.bars[+part.slice(3)][i] = d;
    else if (p.kind === 'loop') s.lane[i] = d;
    else s.mel[i] = d;
    return s;
  };
  const instOf = (state) => (p.kind === 'callresp' ? { call: 'flute', answer: 'marimba' } : p.kind === 'chain' ? ['bass', 'flute', 'cello', 'marimba'][state.open] : 'marimba');

  return {
    mount(b, t, g, gt, d) { board = b; tray = t; geom = g; geomT = gt; dnd = d; },
    resize(g, gt) { geom = g; geomT = gt; if (last) render(last); },
    render,
    drop(piece, slotId, state) {
      if (slotId === 'tray') return piece.from != null ? setAt(state, piece.from, null) : null;
      let s = state;
      if (piece.from != null) s = setAt(s, piece.from, null);
      return setAt(s, slotId, piece.degree);
    },
    sound(state, piece, slotId) { if (slotId === 'tray') return null; const part = slotId.split(':')[0]; const inst = p.kind === 'callresp' ? instOf(state)[part] : instOf(state); return { inst, degree: piece.degree, slot: +slotId.split(':')[1] }; },
    locate(op, state) {
      const id = op.type === 'callresp' ? `${op.part}:${op.i}` : op.type === 'chain' ? `bar${op.bar}:${op.i}` : op.type === 'loop' ? `lane:${op.i}` : `mel:${op.i}`;
      return { from: tray.querySelector(`[data-tray="p${op.p}"]`), to: board.querySelector(`[data-slot="${id}"]`), why: `note ${op.p} to ${id}`, openBar: op.type === 'chain' ? op.bar : null };
    },
    target(t) {
      const a = String(t.at);
      const id = t.type === 'callresp' ? a.replace(/(call|answer)(\d)/, '$1:$2') : t.type === 'chain' ? a.replace('bar', 'bar').replace('-', ':') : t.type === 'loop' ? `lane:${a}` : `mel:${a}`;
      return board.querySelector(`[data-slot="${id}"]`);
    },
    playAt(cell) { board.querySelectorAll('[data-c0]').forEach((e) => { e.classList.toggle('now', cell >= +e.dataset.c0 && cell < +e.dataset.c1); }); },
    clearPlay() { board.querySelectorAll('.now').forEach((e) => e.classList.remove('now')); },
    barFull() { return false; },
  };
}
void isHomeUnused;
function isHomeUnused() {}
