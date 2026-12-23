import { button, roundButton, ICONS } from '../render/ui-art.js';
import { mountScene } from '../render/stage.js';

import { FRIEND_BY_ID, TUNES } from '../pitch.js';
import { askFriend, toEvents } from '../arrange.js';
import { startSong } from '../sound.js';
import { sfxFor } from '../sound-ui.js';
import { createDnd } from '../board/dnd.js';
import { el, box, px, bustEl, hitEl, pitchTile, SYL } from '../board/common.js';
import { GAP, chrome, playLayout } from '../layout.js';

const LANES = ['audrey', 'daddy', 'mommy', 'mia', 'luke'];
const TILES = ['ta', 'titi', 'rest', 'taa'];
const BEATS = 16;
const copy = (v) => JSON.parse(JSON.stringify(v));

function trackOf(draft, who) { let t = draft.tracks.find((x) => x.who === who); if (!t) { t = { who, inst: FRIEND_BY_ID[who].inst, ev: [] }; draft.tracks.push(t); } return t; }
function clearRange(t, c0, c1) { t.ev = t.ev.filter((e) => !(e.c < c1 && c0 < e.c + e.len)); }
export const drumHitFor = (c) => (c % 4 === 0 ? 'strong' : 'soft');

/** Free play: all five friends, sixteen beats, her own songs. The same board and the same moves as the story, but open. */
export function studioScreen(ctx, { replace = null } = {}) {
  const sfx = sfxFor(ctx);
  const root = el('section', 'screen studio'); root.dataset.screen = 'studio';
  const host = el('div', 'scene-host'); const scene = mountScene(host, 'studio', () => ctx.view());
  let draft = copy(ctx.session.free.draft); if (!Array.isArray(draft.tracks)) draft.tracks = [];
  const undo = []; let page = 0; let tpage = 0; let pitch = 3; let playing = null; let dead = false;
  const home = roundButton({ icon: 'home', label: 'Home', aria: 'Home', id: 'home', cls: 'home-btn' }, () => ctx.onHome());
  const sound = roundButton({ icon: ctx.session.settings.sound ? 'sound' : 'soundOff', label: 'Sound', aria: 'Sound', id: 'sound', cls: 'sound-btn' }, () => { ctx.session.settings.sound = !ctx.session.settings.sound; ctx.save(); sound.querySelector('.rbtn-ico').innerHTML = ICONS[ctx.session.settings.sound ? 'sound' : 'soundOff']('#FFF6DC'); });
  const shelf = roundButton({ icon: 'shelf', label: 'Shelf', aria: 'Shelf', id: 'shelf', cls: 'shelf-btn' }, () => ctx.go('shelf'));
  const line = el('div', 'press-line pn'); line.setAttribute('aria-live', 'polite');
  const boardPanel = el('div', 'board-panel studio-board'); const boardEl = el('div', 'board'); boardPanel.append(el('i', 'misprint'), boardEl);
  const trayPanel = el('div', 'tray-panel'); trayPanel.setAttribute('data-tray', 'area'); const trayEl = el('div', 'tray studio-tray'); trayPanel.append(el('i', 'rim'), trayEl);
  const bPlay = button({ label: 'Play', icon: 'play', ink: 'magenta', w: 84, h: 84, id: 'play', aria: 'Play' }, () => togglePlay());
  const bUndo = button({ label: 'Undo', icon: 'undo', ink: 'teal', w: 72, h: 72, id: 'undo', aria: 'Undo', repeat: true, cls: 'small' }, () => doUndo());
  const bPress = button({ label: 'Press', icon: 'press', ink: 'mustard', w: 84, h: 84, id: 'press', aria: 'Press it as a record' }, () => pressIt());
  const bNew = button({ label: 'New song', icon: 'plus', ink: 'ink', w: 124, h: 72, id: 'newSong', aria: 'New song', cls: 'small' }, () => askNew());
  const pagePrev = roundButton({ icon: 'prevPage', label: 'Bars', size: 72, aria: 'Earlier bars', id: 'prevPage', cls: 'page-btn', ink: 'teal' }, () => setPage(0));
  const pageNext = roundButton({ icon: 'nextPage', label: 'Bars', size: 72, aria: 'Later bars', id: 'nextPage', cls: 'page-btn', ink: 'teal' }, () => setPage(1));
  // a phone on its side: the crate shows one set of things at a time; two arrows turn the pages
  const trayPrev = roundButton({ icon: 'prevPage', label: 'Back', size: 72, aria: 'Earlier tools', id: 'trayPrev', cls: 'page-btn', ink: 'mustard' }, () => setTrayPage(tpage - 1));
  const trayNext = roundButton({ icon: 'nextPage', label: 'More', size: 72, aria: 'More tools', id: 'trayNext', cls: 'page-btn', ink: 'mustard' }, () => setTrayPage(tpage + 1));
  trayPrev.hidden = true; trayNext.hidden = true;
  const overlay = el('div', 'overlay'); overlay.hidden = true;
  root.append(host, boardPanel, trayPanel, line, bPlay, bUndo, bPress, bNew, pagePrev, pageNext, trayPrev, trayNext, home, sound, shelf, overlay);
  const compact = () => { const v = ctx.view(); return !!(v.compact || (v.standing)); }; const TRAY_PAGES = 5; // a phone, standing or on its side, turns the crate's pages
  function setTrayPage(n) { tpage = Math.max(0, Math.min(TRAY_PAGES - 1, n)); sfx.tick(); paintTray(); }
  let slotsEls = [];
  const dnd = createDnd({
    root, sfx, reduced: ctx.reduced,
    drop: (piece, slotId) => onDrop(piece, slotId),
    onHeld: (piece) => { if (piece?.id?.startsWith('pt:')) { pitch = piece.degree; paintTray(); } },
  });

  const cellsOf = () => 8 * Math.max(2, Math.min(4, draft.bars || 2));
  function commit(next, snd) {
    undo.push(draft); if (undo.length > 25) undo.shift();
    draft = next; ctx.session.free.draft = draft; ctx.saveSoon();
    if (snd) sfx.note(snd.inst, snd.degree, 0.55);
    paintBoard();
  }
  function doUndo() { if (!undo.length) { sfx.knock(); return; } draft = undo.pop(); ctx.session.free.draft = draft; ctx.saveSoon(); paintBoard(); sfx.tick(); }
  function setPage(n) { page = n; paintBoard(); sfx.tick(); }

  function onDrop(piece, slotId) {
    const d = copy(draft);
    if (slotId === 'tray') { if (piece.kind !== 'ev') return false; const t = trackOf(d, piece.who); clearRange(t, piece.c, piece.c + piece.len); commit(d); return true; }
    const [who, bs] = String(slotId).split(':'); const beat = +bs; const c = beat * 2; const t = trackOf(d, who); const drum = who === 'luke';
    if (piece.kind === 'rt') {
      const tile = piece.tile;
      const len = { ta: 2, titi: 2, rest: 2, taa: 4 }[tile];
      if (tile === 'taa' && beat === BEATS - 1) return false;
      clearRange(t, c, c + len);
      if (tile === 'ta') t.ev.push(drum ? { c, len: 2, hit: drumHitFor(c) } : { c, len: 2, p: pitch });
      if (tile === 'titi') { t.ev.push(drum ? { c, len: 1, hit: 'soft' } : { c, len: 1, p: pitch }); t.ev.push(drum ? { c: c + 1, len: 1, hit: 'soft' } : { c: c + 1, len: 1, p: pitch }); }
      if (tile === 'taa') t.ev.push(drum ? { c, len: 4, hit: 'strong' } : { c, len: 4, p: pitch });
      commit(d, drum ? null : { inst: FRIEND_BY_ID[who].inst, degree: pitch });
      if (drum) sfx.drum(true);
      return beat;
    }
    if (piece.kind === 'pt') {
      const e = t.ev.find((x) => x.c <= c + 1 && c < x.c + x.len);
      if (drum || !e) { pitch = piece.degree; paintTray(); return false; }
      t.ev.forEach((x) => { if (x.c < c + 2 && c < x.c + x.len) x.p = piece.degree; });
      commit(d, { inst: FRIEND_BY_ID[who].inst, degree: piece.degree });
      return beat;
    }
    if (piece.kind === 'dt') {
      if (!drum) return false;
      const e = t.ev.find((x) => x.c <= c + 1 && c < x.c + x.len);
      if (e) e.hit = piece.hit; else t.ev.push({ c, len: 2, hit: piece.hit });
      commit(d); sfx.drum(piece.hit === 'strong'); return beat;
    }
    if (piece.kind === 'ev') {
      if (piece.who !== who) return false;
      const from = trackOf(d, piece.who); const moving = from.ev.filter((x) => x.c >= piece.c && x.c < piece.c + piece.len);
      clearRange(from, piece.c, piece.c + piece.len);
      const dc = c - piece.c; clearRange(t, piece.c + dc, piece.c + dc + piece.len);
      for (const x of moving) from.ev.push({ ...x, c: x.c + dc });
      commit(d); return beat;
    }
    return false;
  }

  function lanesGeom() { return lg; }
  let lg = { x0: 100, cw: 70, lh: 60, y0: 30 };

  function paintBoard() {
    const g = { w: parseFloat(boardEl.style.width) || 700, h: parseFloat(boardEl.style.height) || 330 };
    boardEl.innerHTML = ''; slotsEls = [];
    const cmp = compact(); const labelW = cmp ? 56 : 84; const cw = Math.floor((g.w - labelW - 14) / 8); const lh = cmp ? Math.max(30, Math.min(76, Math.floor((g.h - 30) / 5))) : Math.max(66, Math.min(76, Math.floor((g.h - 36) / 5))); const y0 = cmp ? 26 : 34; lg = { x0: labelW + 6, cw, lh, y0 };
    for (let b = 0; b < 8; b += 1) { const n = el('div', 'beat-no', String(((8 * page + b) % 4) + 1 + (b % 4 === 0 ? 0 : 0))); box(n, labelW + 6 + b * cw, 4, cw, 24); boardEl.append(n); if (b % 4 === 0) { const bar = el('div', 'bar-no', `bar ${Math.floor((8 * page + b) / 4) + 1}`); box(bar, labelW + 6 + b * cw, 0, cw * 2, 14); bar.style.fontSize = '13px'; bar.hidden = true; } }
    LANES.forEach((who, i) => {
      const y = y0 + i * lh; const f = FRIEND_BY_ID[who];
      const row = el('div', `lane lane-${who}${i % 2 ? ' alt' : ''}`); box(row, 6, y, g.w - 12, lh); boardEl.append(row);
      if (cmp) { const sz = Math.min(lh - 2, 44); const lab = bustEl(who, 'idle', sz); box(lab, 10, y + (lh - sz) / 2, sz, sz); lab.classList.add('lane-bust'); boardEl.append(lab); } else {
      const ask = el('button', 'ask-btn', '', { type: 'button', 'aria-label': `Ask ${who[0].toUpperCase() + who.slice(1)} to play along` }); ask.dataset.id = `ask-${who}`;
      ask.append(bustEl(who, 'idle', Math.min(lh - 2, 64)), ...(who === 'audrey' ? [] : [el('span', 'ask-word', 'Ask')])); box(ask, 10, y + (lh - Math.min(lh - 2, 64)) / 2, Math.min(lh - 2, 64), Math.min(lh - 2, 64));
      ask.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); askLane(who); }); boardEl.append(ask); }
      const t = draft.tracks.find((x) => x.who === who);
      for (let b = 0; b < 8; b += 1) {
        const beat = 8 * page + b; const cell = el('div', 'slot cell studio-cell'); box(cell, labelW + 6 + b * cw, y, cw, lh); cell._slot = { id: `${who}:${beat}` }; cell.dataset.slot = `${who}:${beat}`; cell.dataset.c0 = String(beat * 2); cell.dataset.c1 = String(beat * 2 + 2);
        boardEl.append(cell); slotsEls.push({ id: `${who}:${beat}`, el: cell, who, beat });
      }
      for (const e of t?.ev || []) {
        const beat = Math.floor(e.c / 2); if (beat < 8 * page || beat >= 8 * page + 8) continue;
        const b = beat - 8 * page; const half = e.c % 2; const w = Math.min(cw * (e.len / 2) - 6, e.len >= 4 ? cw * 2 - 8 : cw - 8);
        const sz = Math.min(lh - (lh >= 66 ? 6 : 12), e.len === 1 ? cw / 2 - 4 : Math.min(cw - 8, lh - (lh >= 66 ? 6 : 12)));
        const h = hitEl(who, sz); h.classList.remove('hit'); h.classList.add('ev-hit');
        if (e.len >= 4) { Object.assign(h.style, { width: px(w), height: px(sz) }); const sv = h.querySelector('svg'); if (sv) { sv.setAttribute('preserveAspectRatio', 'none'); sv.removeAttribute('width'); sv.removeAttribute('height'); sv.style.width = '100%'; sv.style.height = '100%'; } }
        box(h, labelW + 6 + b * cw + half * (cw / 2) + (e.len >= 4 ? 4 : (cw * (e.len === 1 ? 0.5 : 1) - sz) / 2), y + (lh - sz) / 2 - (who !== 'luke' && e.p != null ? (e.p - 2) * 2 : 0), e.len >= 4 ? w : sz, sz);
        h.dataset.piece = `ev${who}${e.c}`; h.dataset.at = `${who}:${beat}`; h.dataset.c0 = String(e.c); h.dataset.c1 = String(e.c + e.len);
        h._piece = { id: `ev:${who}:${e.c}`, kind: 'ev', from: `${who}:${beat}`, who, c: e.c, len: e.len, slots: () => slotsEls.filter((s) => s.who === who) };
        if (e.p != null) h.insertAdjacentHTML('beforeend', `<span class="hit-letter">${['C', 'D', 'E', 'G', 'A', 'C'][e.p]}</span>`);
        boardEl.append(h);
      }
    });
    const ph = el('div', 'playhead'); box(ph, labelW + 6, 30, 6, 5 * lh + 8); ph.hidden = true; boardEl.append(ph);
    pagePrev.dataset.dim = page === 0 ? '1' : ''; pageNext.dataset.dim = page === 1 ? '1' : '';
    if (page === 0) pagePrev.setAttribute('data-dim', '1'); else pagePrev.removeAttribute('data-dim');
    if (page === 1) pageNext.setAttribute('data-dim', '1'); else pageNext.removeAttribute('data-dim');
    if (compact()) { pagePrev.hidden = page === 0; pageNext.hidden = page === 1; pagePrev.removeAttribute('data-dim'); pageNext.removeAttribute('data-dim'); } else { pagePrev.hidden = false; pageNext.hidden = false; }
    paintTray();
    dnd.refresh();
  }

  function paintTray() {
    trayEl.innerHTML = '';
    const w = parseFloat(trayEl.style.width) || 700; const h = parseFloat(trayEl.style.height) || 260;
    const wrap = el('div', 'studio-tray-in'); trayEl.append(wrap);
    if (compact()) { paintTrayCompact(wrap, w); return; }
    const row1 = el('div', 'trow'); const tw = Math.min(96, Math.floor((w - 40) / 8));
    for (const t of TILES) {
      const e = el('div', `tile tile-${t} ink-mustard mini`, `<span class="tile-syl">${SYL[t]}</span>`); e.style.width = px(t === 'taa' ? tw * 1.5 : tw * 1.1); e.style.height = '64px';
      e.dataset.piece = `rt-${t}`; e.dataset.tray = t; e._piece = { id: `rt:${t}`, kind: 'rt', tile: t, from: null, slots: () => slotsEls }; row1.append(e);
    }
    for (const hit of ['strong', 'soft']) {
      const e = el('div', `tile tile-drum ink-magenta mini`, `<span class="tile-syl">${hit}</span>`); e.style.width = px(tw * 1.5); e.style.height = '64px';
      e.dataset.piece = `dt-${hit}`; e.dataset.tray = `d${hit}`; e._piece = { id: `dt:${hit}`, kind: 'dt', hit, from: null, slots: () => slotsEls.filter((s) => s.who === 'luke') }; row1.append(e);
    }
    const row2 = el('div', 'trow');
    for (let d = 0; d < 6; d += 1) {
      const t = pitchTile('audrey', d, { w: Math.min(84, tw), h: 64 }); t.classList.add('in-tray'); if (d === pitch) t.classList.add('chosen');
      t.dataset.piece = `pt-${d}`; t.dataset.tray = `p${d}`; t._piece = { id: `pt:${d}`, kind: 'pt', degree: d, from: null, slots: () => slotsEls.filter((s) => s.who !== 'luke') }; row2.append(t);
    }
    const row3 = el('div', 'trow');
    for (const t of TUNES) {
      const b = el('button', 'icon-btn', `<span>${ICONS[t.picture] ? ICONS[t.picture]() : ''}</span><em>${t.name}</em>`, { type: 'button', 'aria-label': `Put ${t.name} in Audrey's lane` }); b.dataset.id = `tune-${t.id}`;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); useTune(t); }); row3.append(b);
    }
    [['turtle', 66, 'Slow'], ['walk', 72, 'Walk'], ['rabbit', 84, 'Quick']].forEach(([ic, bpm, name]) => {
      const b = el('button', `icon-btn pace${draft.pace === bpm ? ' on' : ''}`, `<span>${ICONS[ic]()}</span><em>${name}</em>`, { type: 'button', 'aria-label': `Pace: ${name}` }); b.dataset.id = `pace${bpm}`;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); const d = copy(draft); d.pace = bpm; draft = d; ctx.session.free.draft = draft; ctx.saveSoon(); paintTray(); sfx.tock(); }); row3.append(b);
    });
    wrap.append(row1, row2, row3);
    void h;
  }
  /** One page of the crate at a time: rhythm tiles, notes, the friends to ask, the tunes and the pace. */
  function paintTrayCompact(wrap, w) {
    wrap.classList.add('one-page'); const row = el('div', 'trow'); wrap.append(row);
    trayPrev.hidden = tpage === 0; trayNext.hidden = tpage === TRAY_PAGES - 1;
    const stand = !ctx.view().compact; const tw = stand ? 58 : Math.min(96, Math.floor((w - 40) / 8)); // standing up the crate is narrow: its things wrap into rows
    if (tpage === 0) {
      for (const t of TILES) {
        const e = el('div', `tile tile-${t} ink-mustard mini`, `<span class="tile-syl">${SYL[t]}</span>`); e.style.width = px(t === 'taa' ? tw * 1.9 : tw * 1.25); e.style.height = '68px';
        e.dataset.piece = `rt-${t}`; e.dataset.tray = t; e._piece = { id: `rt:${t}`, kind: 'rt', tile: t, from: null, slots: () => slotsEls }; row.append(e);
      }
      for (const hit of ['strong', 'soft']) {
        const e = el('div', 'tile tile-drum ink-magenta mini', `<span class="tile-syl">${hit}</span>`); e.style.width = px(tw * 1.3); e.style.height = '68px';
        e.dataset.piece = `dt-${hit}`; e.dataset.tray = `d${hit}`; e._piece = { id: `dt:${hit}`, kind: 'dt', hit, from: null, slots: () => slotsEls.filter((s) => s.who === 'luke') }; row.append(e);
      }
    } else if (tpage === 1) {
      for (let d = 0; d < 6; d += 1) {
        const t = pitchTile('audrey', d, { w: stand ? 72 : Math.min(90, Math.floor((w - 40 - 5 * 8) / 6)), h: 68 }); t.classList.add('in-tray'); if (d === pitch) t.classList.add('chosen');
        t.dataset.piece = `pt-${d}`; t.dataset.tray = `p${d}`; t._piece = { id: `pt:${d}`, kind: 'pt', degree: d, from: null, slots: () => slotsEls.filter((s) => s.who !== 'luke') }; row.append(t);
      }
    } else if (tpage === 2) {
      for (const who of ['daddy', 'mommy', 'mia', 'luke']) {
        const ask = el('button', 'ask-btn compact-ask', '', { type: 'button', 'aria-label': `Ask ${who[0].toUpperCase() + who.slice(1)} to play along` }); ask.dataset.id = `ask-${who}`;
        ask.append(bustEl(who, 'idle', 56), el('span', 'ask-word', 'Ask')); ask.style.width = '68px'; ask.style.height = '68px';
        ask.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); askLane(who); }); row.append(ask);
      }
    } else if (tpage === 3) {
      for (const t of TUNES) {
        const b = el('button', 'icon-btn', `<span>${ICONS[t.picture] ? ICONS[t.picture]() : ''}</span><em>${t.name}</em>`, { type: 'button', 'aria-label': `Put ${t.name} in Audrey's lane` }); b.dataset.id = `tune-${t.id}`;
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); useTune(t); }); row.append(b);
      }
    } else {
      [['turtle', 66, 'Slow'], ['walk', 72, 'Walk'], ['rabbit', 84, 'Quick']].forEach(([ic, bpm, name]) => {
        const b = el('button', `icon-btn pace${draft.pace === bpm ? ' on' : ''}`, `<span>${ICONS[ic]()}</span><em>${name}</em>`, { type: 'button', 'aria-label': `Pace: ${name}` }); b.dataset.id = `pace${bpm}`;
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); const d = copy(draft); d.pace = bpm; draft = d; ctx.session.free.draft = draft; ctx.saveSoon(); paintTray(); sfx.tock(); }); row.append(b);
      });
    }
    dnd.refresh();
  }
  function useTune(t) {
    const d = copy(draft); const tr = trackOf(d, 'audrey'); clearRange(tr, 0, 16);
    t.notes.forEach((p, i) => { if (p != null) tr.ev.push({ c: 2 * i, len: 2, p }); });
    commit(d, { inst: 'marimba', degree: t.notes[0] });
  }
  function askLane(who) {
    if (who === 'audrey') return;
    const d = copy(draft); const t = trackOf(d, who);
    if (t.ev.length) { t.ev = []; commit(d); return; }
    const mel = (d.tracks.find((x) => x.who === 'audrey')?.ev) || TUNES[0].notes.map((p, i) => ({ c: 2 * i, len: 2, p })).filter((e) => e.p != null);
    t.ev = askFriend(who, mel, BEATS * 2);
    commit(d, who === 'luke' ? null : { inst: FRIEND_BY_ID[who].inst, degree: t.ev[0]?.p ?? 0 });
    if (who === 'luke') sfx.drum(true);
  }

  function lengthCells() { let m = 0; for (const t of draft.tracks) for (const e of t.ev) m = Math.max(m, e.c + e.len); return Math.max(16, Math.ceil(m / 8) * 8); }
  function togglePlay() {
    if (playing) { playing(); playing = null; boardEl.querySelector('.playhead')?.setAttribute('hidden', ''); return; }
    const cells = lengthCells();
    const events = toEvents({ cells, loops: 1, tracks: draft.tracks });
    bPlay.classList.add('playing');
    playing = startSong(ctx.audio, { events, cells, tempo: draft.pace || 72, gain: 0.7, onProgress: (c) => { const ph = boardEl.querySelector('.playhead'); const b = c / 2 - 8 * page; if (ph) { ph.hidden = b < 0 || b > 8; ph.style.left = px(lg.x0 + b * lg.cw); } boardEl.querySelectorAll('[data-c0]').forEach((e) => e.classList.toggle('now', c >= +e.dataset.c0 && c < +e.dataset.c1 && e.classList.contains('ev-hit'))); }, onDone: () => { playing = null; bPlay.classList.remove('playing'); boardEl.querySelector('.playhead')?.setAttribute('hidden', ''); boardEl.querySelectorAll('.now').forEach((e) => e.classList.remove('now')); } });
  }
  function askNew() {
    overlay.hidden = false; overlay.innerHTML = '';
    const card = el('div', 'confirm-card pn'); card.innerHTML = '<p class="confirm-text">Start a new song? Your old one stays if you pressed it.</p>';
    const v = ctx.view(); const w = Math.min(560, v.w - 40); const h = 300;
    Object.assign(card.style, { left: px((v.w - w) / 2), top: px((v.h - h) / 2 - 30), width: px(w), height: px(h) });
    const keep = button({ label: 'Keep it', icon: 'back', ink: 'teal', w: 200, h: 84, id: 'keepSong', aria: 'Keep this song' }, () => { overlay.hidden = true; overlay.innerHTML = ''; });
    const fresh = button({ label: 'New song', icon: 'plus', ink: 'magenta', w: 200, h: 84, id: 'confirmNewSong', aria: 'Start a new song' }, () => { undo.push(draft); draft = { pace: 72, bars: 2, tracks: [], title: '' }; ctx.session.free.draft = draft; ctx.save(); overlay.hidden = true; overlay.innerHTML = ''; paintBoard(); });
    Object.assign(keep.style, { left: px(v.w / 2 - 200 - 6), top: px((v.h - h) / 2 - 30 + h - 108), width: '200px', height: '84px' });
    Object.assign(fresh.style, { left: px(v.w / 2 + 6), top: px((v.h - h) / 2 - 30 + h - 108), width: '200px', height: '84px' });
    overlay.append(el('div', 'dim'), card, keep, fresh);
  }
  function pressIt() {
    if (!draft.tracks.some((t) => t.ev.length)) { ctx.say('fp.open'); line.textContent = 'Add some notes first, then press it.'; return; }
    const cells = lengthCells();
    ctx.session.free.draft = draft; ctx.save();
    ctx.go('designer', { free: { cells, tracks: copy(draft.tracks), title: draft.title || 'My Song', replace }, from: 'studio' });
  }

  /** A phone standing up: the buttons in one row, the words under them, a tall board, a crate of two rows with arrows at its sides, the big buttons at the bottom. */
  function relayoutStanding(v) {
    const c = chrome(v); const put = (e, r) => Object.assign(e.style, { left: px(r.x), top: px(r.y), width: px(r.w), height: px(r.h) });
    const { left: L, top: T, right: R, bottom: B } = c;
    put(home, c.home); put(sound, c.sound); put(shelf, { x: c.sound.x - 8 - 72, y: T, w: 72, h: 72 }); put(bNew, { x: c.sound.x - 16 - 72 - 124, y: T, w: 124, h: 72 });
    Object.assign(line.style, { left: px(L), top: px(T + 80), width: px(R - L), height: '76px', right: 'auto' });
    const top = T + 80 + 76 + 10; const ay = B - 84;
    const tray = 190; const bh = Math.min(440, ay - 14 - tray - 10 - top);
    put(boardPanel, { x: L, y: top, w: R - L, h: bh });
    const ty = top + bh + 10; const trayX = L + 76; const trayW = R - L - 152; const th = ay - 12 - ty;
    put(trayPanel, { x: trayX, y: ty, w: trayW, h: th });
    put(trayPrev, { x: L, y: ty + (th - 72) / 2, w: 72, h: 72 }); put(trayNext, { x: R - 72, y: ty + (th - 72) / 2, w: 72, h: 72 });
    put(bPlay, { x: L, y: ay, w: 84, h: 84 }); put(bUndo, { x: L + 84 + 10, y: ay + 6, w: 72, h: 72 }); put(bPress, { x: L + 84 + 10 + 72 + 10, y: ay, w: 84, h: 84 });
    put(pagePrev, { x: R - 72, y: ay + 6, w: 72, h: 72 }); put(pageNext, { x: R - 72, y: ay + 6, w: 72, h: 72 });
    Object.assign(boardEl.style, { left: '8px', top: '8px', width: px(R - L - 16), height: px(bh - 16) });
    Object.assign(trayEl.style, { left: '8px', top: '6px', width: px(trayW - 16), height: px(th - 12) });
    paintBoard();
  }
  function relayoutCompact(v) {
    const c = chrome(v); const put = (e, r) => Object.assign(e.style, { left: px(r.x), top: px(r.y), width: px(r.w), height: px(r.h) });
    const { left: L, top: T, right: R, bottom: B } = c;
    put(home, c.home); put(sound, c.sound); put(shelf, { x: c.sound.x - 8 - 72, y: T, w: 72, h: 72 }); put(bNew, { x: c.sound.x - 8 - 72 - 8 - 124, y: T, w: 124, h: 72 });
    Object.assign(line.style, { left: px(L + 80), top: px(T), width: px(c.sound.x - 8 - 72 - 8 - 124 - 8 - (L + 80)), height: '72px', right: 'auto' });
    const top = T + 72 + 10; const railW = 84; const mainR = R - railW - 10;
    const bh = 232; const ty = top + bh + 8;
    put(boardPanel.querySelector ? boardPanel : boardPanel, { x: L, y: top, w: mainR - L, h: bh });
    const trayX = L + 76; const trayW = mainR - 76 - trayX;
    put(trayPanel, { x: trayX, y: ty, w: trayW, h: B - ty });
    put(trayPrev, { x: L, y: ty + (B - ty - 72) / 2, w: 72, h: 72 }); put(trayNext, { x: mainR - 72, y: ty + (B - ty - 72) / 2, w: 72, h: 72 });
    let y = top; for (const [b, k] of [[bPlay, 'play'], [bUndo, 'undo'], [bPress, 'press']]) { put(b, { x: R - railW, y, w: railW, h: 68 }); y += 74; }
    put(pagePrev, { x: R - railW + 6, y, w: 72, h: 68 }); put(pageNext, { x: R - railW + 6, y, w: 72, h: 68 });
    Object.assign(boardEl.style, { left: '8px', top: '6px', width: px(mainR - L - 16), height: px(bh - 12) });
    Object.assign(trayEl.style, { left: '8px', top: '6px', width: px(trayW - 16), height: px(B - ty - 12) });
    paintBoard();
  }

  return {
    el: root,
    relayout() {
      const v = ctx.view(); const m = Math.round(16 * v.u); const I = v.insets;
      if (v.compact) { relayoutCompact(v); return; }
      if (v.standing) { relayoutStanding(v); return; }
      trayPrev.hidden = true; trayNext.hidden = true;
      const L = playLayout(v, { cardRows: 0, boardWish: 340 });
      Object.assign(home.style, { left: px(m + I.left), top: px(m + I.top), width: '72px', height: '72px' });
      Object.assign(sound.style, { left: px(v.w - m - I.right - 72), top: px(m + I.top), width: '72px', height: '72px' });
      Object.assign(shelf.style, { left: px(v.w - m - I.right - 72 - GAP - 72), top: px(m + I.top), width: '72px', height: '72px' });
      Object.assign(line.style, { left: px(m + I.left + 84), top: px(m + I.top), right: px(m + I.right + 168), height: '76px' });
      const top = m + I.top + 76 + 12;
      if (!v.portrait) {
        const railW = 128; const mainR = v.w - m - I.right - railW - GAP;
        const bh = Math.min(380 * v.u, v.h - top - 250 - m); 
        Object.assign(boardPanel.style, { left: px(m + I.left), top: px(top), width: px(mainR - m - I.left), height: px(bh) });
        Object.assign(trayPanel.style, { left: px(m + I.left), top: px(top + bh + GAP), width: px(mainR - m - I.left), height: px(v.h - m - I.bottom - (top + bh + GAP)) });
        let y = top; const rx = v.w - m - I.right - railW + 14;
        for (const [b, h, w] of [[bPlay, 84, 84], [bUndo, 72, 72], [bPress, 84, 84], [bNew, 72, 124]]) { Object.assign(b.style, { left: px(v.w - m - I.right - railW + (railW - w) / 2), top: px(y), width: px(w), height: px(h) }); y += h + 14; }
        Object.assign(pagePrev.style, { left: px(rx - 4), top: px(y + 4), width: '72px', height: '72px' }); Object.assign(pageNext.style, { left: px(rx - 4), top: px(y + 90), width: '72px', height: '72px' });
        pagePrev.style.left = px(v.w - m - I.right - railW + 20); pageNext.style.left = pagePrev.style.left;
      } else {
        const bh = Math.min(400, Math.floor(v.h * 0.36));
        Object.assign(boardPanel.style, { left: px(m + I.left), top: px(top), width: px(v.w - 2 * m - I.left - I.right), height: px(bh) });
        const ty = top + bh + GAP; const th = v.h - m - I.bottom - 84 - GAP - ty;
        Object.assign(trayPanel.style, { left: px(m + I.left), top: px(ty), width: px(v.w - 2 * m - I.left - I.right), height: px(th) });
        const ay = v.h - m - I.bottom - 84; let x = m + I.left;
        for (const [b, h, w] of [[bPlay, 84, 84], [bUndo, 72, 72], [bPress, 84, 84], [bNew, 72, 124]]) { Object.assign(b.style, { left: px(x), top: px(h === 72 ? ay + 6 : ay), width: px(w), height: px(h) }); x += w + GAP; }
        Object.assign(pagePrev.style, { left: px(v.w - m - I.right - 72 - GAP - 72), top: px(ay + 6), width: '72px', height: '72px' }); Object.assign(pageNext.style, { left: px(v.w - m - I.right - 72), top: px(ay + 6), width: '72px', height: '72px' });
      }
      const bw = parseFloat(boardPanel.style.width); const bhh = parseFloat(boardPanel.style.height);
      Object.assign(boardEl.style, { left: '12px', top: '10px', width: px(bw - 24), height: px(bhh - 20) });
      const tw = parseFloat(trayPanel.style.width); const thh = parseFloat(trayPanel.style.height);
      Object.assign(trayEl.style, { left: '12px', top: '8px', width: px(tw - 24), height: px(thh - 16) });
      paintBoard();
    },
    enter() {
      // a first visit is never a blank grid: Audrey's lane starts with the tune she can already hear
      if (!draft.tracks.some((t) => t.ev.length) && !ctx.session.records.some((r) => r.kind === 'free')) { useTune(TUNES[0]); undo.length = 0; }
      ctx.say('fp.open'); line.textContent = ctx.text('fp.open');
    },
    destroy() { dead = true; playing?.(); dnd.destroy(); ctx.saver.flush(); scene.destroy(); },
    state: () => ({ screen: 'studio', line: line.textContent }),
  };
  void lanesGeom; void dead; }
