import { button, roundButton, ICONS } from '../render/ui-art.js';
import { mountScene } from '../render/stage.js';
import { mountFx } from '../render/fx.js';
import { figureEl, setState } from '../render/group.js';
import { playLayout } from '../layout.js';
import { PUZZLE_BY_ID } from '../puzzles.js';
import { CHAPTERS } from '../story.js';
import { cardStates, isSolved, normalise, placedCount, stateSolution, wishCards, solutionState } from '../rules.js';
import { nextHint, plan as hintPlan } from '../hints.js';

import { tracksOf, toEvents } from '../arrange.js';
import { startSong } from '../sound.js';
import { sfxFor, createBed } from '../sound-ui.js';
import { createDnd } from '../board/dnd.js';
import { el, box, px } from '../board/common.js';
import { fillView } from '../board/fill.js';
import { layerView } from '../board/layer.js';
import { pitchView } from '../board/pitch-kinds.js';
import { formView } from '../board/form.js';
import { concertView } from '../board/concert.js';
import { FRIEND_BY_ID } from '../pitch.js';

import { chapterOf } from '../save.js';

const IDLE_THINK = 10000; const IDLE_WIGGLE = 25000;
const BED = { 1: 'ch1', 2: 'ch2', 3: 'ch3', 4: 'ch4', 5: 'ch5' };

function viewFor(env) {
  const { p } = env;
  switch (p.kind) {
    case 'fill': case 'dictate': return fillView(env);
    case 'layer': return layerView(env, p, { get: (s) => s.shifts, set: (s, sh) => ({ ...s, shifts: sh }) });
    case 'form': return formView(env, p, { get: (s) => s.slots, set: (s, sl) => ({ ...s, slots: sl }) });
    case 'concert': return concertView(env);
    default: return pitchView(env);
  }
}

/** The puzzle screen: backdrop, instruction, wish cards, the board, the tray, Audrey, and the four big buttons. */
export function puzzleScreen(ctx, { id, replay = false, from = null, fresh = false }) {
  const p = PUZZLE_BY_ID[id];
  const story = ctx.session.story;
  const el0 = document.createElement('section');
  el0.className = `screen puzzle kind-${p.kind} ch-${p.ch}`; el0.dataset.screen = 'puzzle'; el0.dataset.puzzle = id;
  const sfx = sfxFor(ctx);
  const saved = story.board && story.board.puzzle === id ? story.board : null;
  let state = normalise(p, replay ? (fresh ? null : solutionState(p, story.solved[id]?.s ?? p.solution)) : saved?.state);
  let stage = p.kind === 'concert' ? state.stage : 1;
  let hintLevel = saved && !replay ? saved.hint : 0;
  const undo = [];
  let prevCards = null; let solvedNow = false; let playing = null; let lastInput = performance.now(); let thinking = false; let wiggled = false;
  let hintOverlay = null; let busy = false; let dead = false;
  const timers = [];
  const later = (fn, ms) => { const t = setTimeout(() => { if (!dead) fn(); }, ms); timers.push(t); return t; };

  const host = el('div', 'scene-host'); const scene = mountScene(host, CHAPTERS[p.ch].scene, () => ctx.view()); const fx = mountFx(host, `ch${p.ch}`, () => ctx.view());
  const veil = el('div', 'veil');
  const home = roundButton({ icon: 'home', label: 'Home', aria: 'Home', id: 'home', cls: 'home-btn' }, () => ctx.onHome());
  const sound = roundButton({ icon: ctx.session.settings.sound ? 'sound' : 'soundOff', label: 'Sound', aria: 'Sound', id: 'sound', cls: 'sound-btn' }, () => { ctx.session.settings.sound = !ctx.session.settings.sound; ctx.save(); sound.querySelector('.rbtn-ico').innerHTML = ICONS[ctx.session.settings.sound ? 'sound' : 'soundOff']('#FFF6DC'); applyBed(); });
  const instr = el('div', 'instr'); const instrText = el('div', 'instr-text'); instrText.setAttribute('aria-live', 'polite'); instr.append(instrText);
  // a tap says the line again; a long press (DESIGN 3.7) switches the voice off or on, for a grown-up beside her
  let heldLong = false; let holdT = 0;
  const speaker = roundButton({ icon: 'speaker', label: 'Hear', size: ctx.view().phone ? 72 : 64, aria: 'Hear it again. Hold to switch the voice off or on', id: 'speaker', cls: 'speak-btn' }, () => { if (heldLong) { heldLong = false; return; } ctx.speak(ctx.line.text); });
  const voiceNote = el('div', 'voice-note', ''); voiceNote.setAttribute('aria-live', 'polite'); voiceNote.hidden = true;
  const showVoice = () => {
    const st = ctx.session.settings; st.voice = !st.voice; ctx.save(); if (!st.voice) ctx.speech.cancel();
    speaker.querySelector('.rbtn-ico').innerHTML = ICONS[st.voice ? 'speaker' : 'mute']('#FFF6DC');
    voiceNote.textContent = st.voice ? 'Voice on' : 'Voice off'; voiceNote.hidden = false; later(() => { voiceNote.hidden = true; }, 1800);
  };
  speaker.addEventListener('pointerdown', () => { heldLong = false; clearTimeout(holdT); holdT = setTimeout(() => { heldLong = true; showVoice(); }, 600); });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) speaker.addEventListener(ev, () => clearTimeout(holdT));
  instr.addEventListener('pointerdown', (e) => { if (!e.target.closest('button')) { e.preventDefault(); ctx.speak(ctx.line.text); } });
  const cardsEl = el('div', 'cards');
  const boardPanel = el('div', 'board-panel'); const boardEl = el('div', 'board'); boardPanel.append(el('i', 'misprint'), boardEl);
  // the band waits behind the crate: whoever's part is being placed leans in, the rest rest their instruments
  const band = el('div', 'band-strip'); const bandFigs = {};
  ['luke', 'mia', 'mommy', 'daddy'].forEach((w, i) => { const f = figureEl(w, w === p.who ? 'playing' : 'idle', { title: '', cls: 'band-fig' }); f.style.zIndex = String(i); bandFigs[w] = f; band.append(f); });
  const tabs = el('div', 'stage-tabs');
  const trayPanel = el('div', 'tray-panel'); trayPanel.setAttribute('data-tray', 'area'); const trayEl = el('div', 'tray');
  trayPanel.append(el('i', 'misprint'), el('i', 'rim'), trayEl);
  const audrey = figureEl('audrey', 'idle', { title: 'Audrey', cls: 'aud-bust' });
  audrey.addEventListener('pointerdown', () => ctx.speak(ctx.line.text));
  audrey.style.pointerEvents = 'auto';
  const bPlay = button({ label: 'Play', icon: 'play', ink: 'magenta', w: 84, h: 84, id: 'play', aria: 'Play' }, () => togglePlay());
  const bHint = button({ label: 'Hint', icon: 'hint', ink: 'mustard', w: 84, h: 84, id: 'hint', aria: 'Hint' }, () => hint());
  const bUndo = button({ label: 'Undo', icon: 'undo', ink: 'teal', w: 72, h: 72, id: 'undo', aria: 'Undo', repeat: true, cls: 'small' }, () => doUndo());
  const bPress = button({ label: 'Press', icon: 'press', ink: 'magenta', w: 84, h: 84, id: 'press', aria: 'Press the record' }, () => { ctx.go('press', { id, replay, from, fresh }); });
  bPress.hidden = true;
  const listen = p.kind === 'dictate' ? button({ label: 'Listen', icon: 'ear' in ICONS ? 'ear' : 'speaker', ink: 'teal', w: 84, h: 84, id: 'listen', aria: 'Listen to the hum' }, () => listenHum()) : null;
  el0.append(host, veil, band, boardPanel, trayPanel, cardsEl, instr, speaker, voiceNote, audrey, home, sound, bPlay, bHint, bUndo, bPress, ...(listen ? [listen] : []));
  if (p.kind === 'concert') boardPanel.append(tabs);

  const dnd = createDnd({
    root: el0, sfx, reduced: ctx.reduced,
    drop: (piece, slotId) => {
      const next = kv.drop(piece, slotId, state);
      if (!next) return false;
      const snd = kv.sound?.(state, piece, slotId);
      commit(next, { player: true, snd });
      return typeof snd?.slot === 'number' ? snd.slot : true;
    },
    onHeld: () => {},
    sfx,
  });
  const env = {
    p, sfx,
    change: (next, info) => { commit(next, { player: true, snd: info?.lane ? null : null, info }); sfx.thock(info?.slot || 0); },
    open: (b) => { state = { ...state, open: b }; commit(state, { player: false, keep: true }); },
  };
  const kv = viewFor(env);
  const trayRect = () => trayPanel.getBoundingClientRect();
  kv.mount(boardEl, trayEl, { w: 800, h: 300 }, { w: 600, h: 180 }, dnd);

  /* ------------------------------------------------------------- layout */
  const cardTexts = () => wishCards(p, stage).map((c) => c.text);
  let cardW = null;
  /** One row if the words fit; otherwise two rows of equal cards, so the cards never need a third. */
  function cardRowsFor(width) {
    const t = cardTexts();
    if (ctx.view().compact) { // a phone on its side: small chips, in one row if the words fit
      const need = t.map((x) => Math.ceil(x.length * 8 + 36));
      if (need.reduce((a, x) => a + x + 6, -6) <= width) { cardW = null; return 1; }
      // two rows of natural width: greedily fill the first row, the rest fall to the second
      let used = 0; let first = 0; for (const n of need) { if (used + n + 6 > width) break; used += n + 6; first += 1; }
      const second = need.slice(first).reduce((a, x) => a + x + 6, -6);
      if (second <= width) { cardW = null; return 2; }
      const k = Math.ceil(t.length / 2); cardW = Math.floor((width - 6 * (k - 1)) / k); return 2;
    }
    if (ctx.view().phone) { cardW = Math.floor((width - 8) / 2); return Math.ceil(t.length / 2); } // a phone: two cards a row, one line each
    const w = t.reduce((a, x) => a + Math.min(300, x.length * 9.6 + 64) + 8, 0);
    if (w <= width) { cardW = null; return 1; }
    const k = Math.ceil(t.length / 2);
    cardW = Math.floor((width - 8 * (k - 1)) / k);
    return 2;
  }
  let L = null;
  function relayout() {
    const view = ctx.view();
    const first = playLayout(view, { cardRows: 1, boardWish: 330, listen: !!listen, tabs: p.kind === 'concert', stage });
    const rows = cardRowsFor(first.cards.w);
    const wish = p.kind === 'concert' ? (stage === 2 ? 250 : 400) : { fill: p.bars === 1 ? 200 : 270, dictate: 250, layer: Math.min(380, 120 + (p.lanes?.length || 4) * 66), callresp: 260, chain: 280, loop: 260, contour: 270, form: 250 }[p.kind] || 330;
    const trayWish = p.kind === 'concert' ? 250 : { fill: 176, dictate: 176, layer: 200, callresp: 170, chain: 210, loop: 176, contour: 190, form: 220 }[p.kind] || 220;
    L = playLayout(view, { cardRows: rows, boardWish: wish, trayWish, listen: !!listen, tabs: p.kind === 'concert', stage });
    el0.style.setProperty('--u', view.u); el0.dataset.phone = view.phone ? '1' : ''; el0.dataset.compact = view.compact ? '1' : ''; env.compact = !!view.compact; env.narrow = !!(view.phone && view.portrait);
    const put = (e, r) => Object.assign(e.style, { left: px(r.x), top: px(r.y), width: px(r.w), height: px(r.h) });
    put(home, L.home); put(sound, L.sound); put(instr, L.instr); put(speaker, L.speaker); put(cardsEl, L.cards);
    put(boardPanel, L.board); put(trayPanel, L.tray);
    for (const [k, r] of Object.entries(L.rail)) { const b = { play: bPlay, hint: bHint, undo: bUndo, press: bPress }[k]; put(b, r); }
    if (listen) put(listen, L.listen || (view.portrait ? { x: Math.max(8, L.rail.play.x - 96), y: L.rail.play.y, w: 84, h: 84 } : { x: L.rail.press.x, y: L.rail.press.y + 98, w: 84, h: 84 }));
    // the band strip: heads and instruments above the crate's rim, if the gap is deep enough
    const bd = L.band; band.hidden = !bd || bd.h < 96 || view.compact || view.phone;
    if (!band.hidden) {
      Object.assign(band.style, { left: px(bd.x), top: px(bd.y), width: px(bd.w), height: px(bd.h) });
      const k = Math.min((bd.h - 36) / 200, bd.w / (2.5 * 308)); const bw = 308 * k; const ids = Object.keys(bandFigs); const step = Math.min(bw * 0.78, (bd.w - bw) / (ids.length - 1));
      const x0 = (bd.w - (bw + step * (ids.length - 1))) / 2;
      ids.forEach((w, i) => Object.assign(bandFigs[w].style, { left: px(x0 + i * step), top: px(Math.max(-8, (bd.h - 36) - 200 * k + 6)), width: px(bw), height: px(356 * k) }));
    }
    // audrey: head and shoulders at the lower left
    audrey.hidden = !!view.compact || !!(view.phone && view.portrait);
    const a = L.audrey; Object.assign(audrey.style, { left: px(a.x), top: px(a.y), width: px(a.w), height: px(a.h) });
    instr.style.setProperty('--sp', '78px');
    const th = p.kind === 'concert' && !view.compact ? (view.phone ? 78 : 66) : 0;
    const pad = view.compact ? 8 : 12;
    const bg = { w: Math.floor(L.board.w - 2 * pad), h: Math.floor(L.board.h - 2 * pad - th) };
    Object.assign(boardEl.style, { left: px(pad), top: px(pad + th), width: px(bg.w), height: px(bg.h) });
    const tg = { w: Math.floor(L.tray.w - 24), h: Math.floor(L.tray.h - 20) };
    Object.assign(trayEl.style, { left: '12px', top: '10px', width: px(tg.w), height: px(tg.h) });
    if (p.kind === 'concert') renderTabs(th);
    kv.resize(bg, tg);
    renderAll();
    renderCards();
  }

  function renderTabs(th) {
    tabs.innerHTML = '';
    [['1', 'Big finish'], ['2', 'Programme']].forEach(([n, label]) => {
      const b = el('button', `stage-tab${+n === stage ? ' on' : ''}`, `<b>${n}</b><span>${label}</span>`, { type: 'button', 'aria-label': `Stage ${n}: ${label}` });
      b.dataset.id = `stage${n}`;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); setStage(+n); });
      tabs.append(b);
    });
    if (L.tabs) { // on a phone on its side the tabs stand in the top row, outside the board
      el0.append(tabs); Object.assign(tabs.style, { left: '0', top: '0', width: '0', height: '0' });
      [...tabs.children].forEach((b, i) => Object.assign(b.style, { position: 'absolute', left: px(L.tabs[i].x), top: px(L.tabs[i].y), width: px(L.tabs[i].w), height: px(L.tabs[i].h), zIndex: '6' }));
      return;
    }
    boardPanel.append(tabs);
    Object.assign(tabs.style, { left: '12px', top: '8px', height: px(th - 6), right: '12px' });
  }
  function setStage(n) {
    if (n === stage) return;
    stage = n; state = { ...state, stage: n }; hintLevel = 0; persist();
    dnd.release(); stopPlay();
    relayout();
  }

  /* ------------------------------------------------------------- state */
  function renderAll() { kv.render(state); renderTabsOn(); updateRail(); }
  function renderTabsOn() { tabs.querySelectorAll('.stage-tab').forEach((b, i) => b.classList.toggle('on', i + 1 === stage)); }
  function cardStatesNow() { return cardStates(p, state, stage); }
  function renderCards(flash = null) {
    const cs = wishCards(p, stage); const st = cardStatesNow();
    cardsEl.innerHTML = '';
    const ink = FRIEND_BY_ID[p.who === 'audrey' ? 'audrey' : p.who]?.ink || 'teal';
    cs.forEach((c, i) => {
      const e = el('div', `wish ${st[i] ? 'met' : 'hollow'} ink-${ink}`, `<i class="dot"></i><span>${c.text}</span>`);
      if (cardW) { e.style.width = `${cardW}px`; e.style.maxWidth = 'none'; }
      e.dataset.card = String(i); e.setAttribute('aria-label', `${c.text}: ${st[i] ? 'done' : 'not yet'}`);
      if (st[i] && prevCards && !prevCards[i]) e.classList.add('fill-in');
      cardsEl.append(e);
    });
    if (p.kind === 'dictate') cardsEl.append(el('div', 'wish-aside', ''));
  }
  function updateRail() {
    bPress.hidden = !solvedNow;
    bUndo.toggleAttribute('data-dim', undo.length === 0);
  }
  function persist() {
    if (replay) return; // a record made again on the shelf never touches her story or her unfinished board
    story.board = { puzzle: id, state, hint: hintLevel };
    story.pos = { ...story.pos, screen: 'puzzle', puzzle: id, ch: p.ch, stage };
    ctx.save();
  }
  function commit(next, { player = true, snd = null, keep = false } = {}) {
    if (!keep) { undo.push(state); if (undo.length > 50) undo.shift(); }
    const before = state;
    state = next;
    if (player) { lampsOn = false; hintLevel = 0; clearHintOverlay(); lastInput = performance.now(); thinking = false; wiggled = false; setAud('glad', 650); setHelperState(p.who, 'glad', 650); }
    if (snd?.inst) sfx.note(snd.inst, snd.degree, 0.55);
    if (kv.barFull?.(before, state)) sfx.barFull();
    kv.render(state);
    const cs = cardStatesNow();
    const newly = cs.some((m, i) => m && prevCards && !prevCards[i]);
    renderCards();
    if (newly && !allMet(cs)) sfx.cardMet();
    prevCards = cs;
    persist();
    if (p.kind === 'dictate') updateLamps();
    checkSolve(cs);
    updateRail();
  }
  const allMet = (cs) => (p.kind === 'concert' ? isSolved(p, state) : cs.every(Boolean) && isSolved(p, state));
  function checkSolve(cs) {
    const ok = isSolved(p, state);
    if (ok && !solvedNow) {
      solvedNow = true;
      const first = !story.solved[id];
      if (!replay) { story.solved[id] = { s: stateSolution(p, state), at: Math.floor(Date.now() / 1000) }; story.chapter = chapterOf(story.solved); }
      persist();
      sfx.solved();
      setAud('glad', 3000);
      el0.classList.add('is-solved');
      if (!replay || first) { ctx.say('react', {}, { text: p.react, who: p.who === 'audrey' ? 'audrey' : p.who }); later(() => ctx.say('done', {}, { text: p.done, who: 'narrator' }), 1500); }
      setHelperState(p.who, 'glad', 2500);
      busy = false;
    } else if (!ok && solvedNow) { solvedNow = false; el0.classList.remove('is-solved'); }
  }
  function doUndo() {
    if (!undo.length) { sfx.knock(); return; }
    stopPlay(); dnd.release(); lampsOn = false;
    state = undo.pop();
    hintLevel = 0; clearHintOverlay();
    kv.render(state); const cs = cardStatesNow(); prevCards = cs; renderCards(); persist(); checkSolve(cs); updateRail(); sfx.tick();
    if (p.kind === 'dictate') updateLamps();
  }

  /* ------------------------------------------------------------- Audrey and friends */
  let audTimer = 0;
  function setAud(st, ms = 0) { clearTimeout(audTimer); setState(audrey, 'audrey', st, 'Audrey'); if (ms) audTimer = later(() => { setState(audrey, 'audrey', solvedNow ? 'glad' : 'idle', 'Audrey'); }, ms); }
  function bustsOf(who) { return [...boardEl.querySelectorAll(`.lane-bust[data-who="${who}"],.mini-bust[data-who="${who}"]`)]; }
  function setHelperState(who, st, ms) { if (bandFigs[who]) { setState(bandFigs[who], who, st); if (ms) later(() => setState(bandFigs[who], who, who === p.who ? 'playing' : 'idle'), ms); } for (const b of bustsOf(who)) { setState(b, who === 'rain' ? 'audrey' : who, st); if (ms) later(() => setState(b, who, 'idle'), ms); } }

  /* ------------------------------------------------------------- hints */
  function clearHintOverlay() { hintOverlay?.remove(); hintOverlay = null; el0.querySelectorAll('.helping').forEach((e) => e.classList.remove('helping')); }
  function rectIn(e) { const r = e.getBoundingClientRect(); const o = el0.getBoundingClientRect(); return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height }; }
  function hint() {
    stopPlay(); lastInput = performance.now();
    if (isSolved(p, state)) { ctx.say('h1.rule', {}, { text: 'Press the record when you are ready.' }); return; }
    hintLevel = Math.min(3, hintLevel + 1);
    sfx.hint();
    const h = nextHint(p, state, hintLevel, stage);
    clearHintOverlay();
    const text = ctx.text(h.line.id, h.line.vars);
    const spoken = hintLevel === 1 && h.clue && h.line.id === 'h1.rule' ? `${h.clue} ${text}` : text;
    ctx.say(h.line.id, h.line.vars, { text: spoken });
    setLine(spoken); lateAsk = false;
    if (h.ops === 0 && h.line.id === 'h1.done') {
      const other = tabs.querySelector(`[data-id="stage${stage === 1 ? 2 : 1}"]`);
      if (other) spotlight(other);
    } else if (hintLevel === 1) {
      const t = h.target && kv.target?.(h.target);
      if (t) spotlight(t);
      else spotlightRule();
    } else if ((hintLevel === 2 || h.last) && h.ghost) {
      const op = h.ghost; const loc = kv.locate(op, state);
      if (loc?.openBar != null && state.open !== loc.openBar) { state = { ...state, open: loc.openBar }; kv.render(state); }
      const loc2 = kv.locate(op, state);
      if (loc2?.from && loc2?.to) ghost(loc2.from, loc2.to);
      point(op);
    } else if (h.place && h.op) {
      const op = h.op; const loc = kv.locate(op, state);
      if (op.type !== 'shift' && loc?.openBar != null && state.open !== loc.openBar) { state = { ...state, open: loc.openBar }; }
      commit(h.place, { player: false, snd: null });
      hintLevel = 3; persist();
      setHelperState(p.who, 'glad', 900);
      const placed = op.type === 'tile' ? boardEl.querySelector(`[data-at="${op.beat}"]`) : null;
      placed?.animate([{ transform: 'translateY(-40px) scale(1.1)' }, { transform: 'none' }], { duration: 500, easing: 'cubic-bezier(.3,1.4,.5,1)' });
      sfx.thock(0);
    }
    persist();
  }
  function point(op) { const who = p.kind === 'concert' && stage === 2 ? 'audrey' : p.who; for (const b of bustsOf(who === 'audrey' ? 'audrey' : who)) b.classList.add('helping'); }
  function spotlight(target) {
    const r = rectIn(target);
    hintOverlay = el('div', 'spot'); box(hintOverlay, r.x + r.w / 2 - 110, r.y + r.h / 2 - 110, 220, 220); el0.append(hintOverlay);
    hintOverlay.animate([{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 800, fill: 'forwards', easing: 'ease-out' });
  }
  function spotlightRule() {
    const st = cardStatesNow(); const i = st.findIndex((m) => !m); const c = cardsEl.children[Math.max(0, i)];
    if (c) { const r = rectIn(c); hintOverlay = el('div', 'spot'); box(hintOverlay, r.x + r.w / 2 - 110, r.y + r.h / 2 - 90, 220, 180); el0.append(hintOverlay); }
  }
  function ghost(from, to) {
    const g = from.cloneNode(true); g.classList.remove('is-held', 'placed', 'in-tray', 'spent'); g.classList.add('hint-ghost');
    const fr = from.getBoundingClientRect(); const tr = to.getBoundingClientRect(); const o = el0.getBoundingClientRect();
    const w = Math.min(fr.width, tr.width + 40); const h = Math.min(fr.height, Math.max(tr.height, 40));
    Object.assign(g.style, { position: 'absolute', left: px(tr.left - o.left + (tr.width - w) / 2), top: px(tr.top - o.top + (tr.height - h) / 2 - 16), width: px(w), height: px(h), margin: 0, pointerEvents: 'none', zIndex: 60 });
    hintOverlay = g; el0.append(g);
  }

  /* ------------------------------------------------------------- playing */
  function stopPlay() { if (playing) { playing.stop(); playing = null; } kv.clearPlay?.(); bPlay.classList.remove('playing'); ctx.bedMute?.(false); }
  function togglePlay() {
    if (playing) { stopPlay(); return; }
    sfx.tock();
    if (p.kind === 'dictate') { lampsOn = true; updateLamps(); }
    const pl = tracksOf(p, state, stage);
    const events = toEvents(pl);
    const cells = pl.cells * (pl.loops || 1);
    const whoAt = {}; for (const e of events) (whoAt[e.c] ||= new Set()).add(e.who);
    bPlay.classList.add('playing'); ctx.bedMute?.(true);
    lastInput = performance.now(); dnd.release();
    playing = { stop: startSong(ctx.audio, { events, cells, tempo: pl.tempo || 72, gain: 0.7, onCell: (c) => { for (const who of whoAt[c] || []) bob(who); }, onProgress: (c) => kv.playAt?.(c), onDone: () => { playing = null; kv.clearPlay?.(); bPlay.classList.remove('playing'); ctx.bedMute?.(false); } }) };
  }
  function bob(who) { const bf = bandFigs[who]; if (bf) { bf.classList.remove('bob'); void bf.offsetWidth; bf.classList.add('bob'); } for (const b of bustsOf(who)) { b.classList.remove('bob'); void b.offsetWidth; b.classList.add('bob'); } if (who === 'audrey') { audrey.classList.remove('hit-rock'); void audrey.offsetWidth; audrey.classList.add('hit-rock'); } }
  function listenHum() {
    stopPlay();
    const tiles = p.target;
    const pl = tracksOf({ ...p, kind: 'dictate' }, { tiles }, 1);
    const events = toEvents(pl);
    listen?.classList.remove('breathe');
    playing = { stop: startSong(ctx.audio, { events, cells: pl.cells, tempo: 72, gain: 0.7, onDone: () => { playing = null; } }) };
    sfx.tock();
  }
  /** The lamps answer only after she presses Play, and go dark again on her next piece. */
  let lampsOn = false;
  function updateLamps() {
    if (!kv.lamps) return;
    if (!lampsOn) { kv.clearLamps?.(); return; }
    kv.lamps(state, (function seqToBoard() { const t = Array(4 * p.bars).fill(null); let b = 0; for (const x of p.target) { t[b] = x; b += { ta: 1, titi: 1, rest: 1, taa: 2 }[x]; } return t; })());
  }

  /* ------------------------------------------------------------- the bed */
  let bed = null;
  function applyBed() { bed?.stop(); bed = createBed(ctx.audio, BED[p.ch], { on: ctx.session.settings.sound }); ctx.bedMute = (m) => bed?.mute(m); }

  /* ------------------------------------------------------------- idle */
  const tick = setInterval(() => {
    if (dead || playing) return;
    const idle = performance.now() - lastInput;
    if (idle > IDLE_THINK && !thinking && !solvedNow) { thinking = true; setAud('thinking'); }
    if (idle > IDLE_WIGGLE && !wiggled && !solvedNow) { wiggled = true; for (const b of bustsOf(p.who)) { b.classList.remove('wiggle'); void b.offsetWidth; b.classList.add('wiggle'); } bHint.classList.add('breathe'); later(() => bHint.classList.remove('breathe'), 1800); }
  }, 1000);

  /* ------------------------------------------------------------- opening lines */
  let lateAsk = true;
  function begin() {
    const word = p.word; const first = !story.seen.words.includes(id);
    // the task first, then (once, if she has not started) the word it teaches
    ctx.say('ask', {}, { text: p.ask, who: 'narrator' }); setLine(p.ask);
    if (first) {
      story.seen.words.push(id);
      const ms = Math.max(4200, p.ask.split(' ').length * 420 + 2400);
      later(() => { if (!lateAsk || solvedNow || placedCount(p, state) > 0 || playing) return; ctx.say('word', {}, { text: word, who: 'narrator' }); setLine(word); }, ms);
    }
    if (p.kind === 'dictate') {
      listen?.classList.add('breathe');
      later(() => { if (placedCount(p, state) === 0 && !playing && !solvedNow) listenHum(); }, 2600);
    }
  }
  function setLine(t) { instrText.textContent = t; ctx.line = { id: 'ask', text: t }; fitText(); }
  function fitText() {
    instrText.style.fontSize = '';
    const max = parseFloat(getComputedStyle(instr).getPropertyValue('--fs')) || 26;
    let fs = max; instrText.style.fontSize = `${fs}px`;
    for (let i = 0; i < 10 && (instrText.scrollHeight > instr.clientHeight - 8 || instrText.scrollWidth > instrText.clientWidth + 1) && fs > (ctx.view().phone ? 16 : 24); i += 1) { fs -= 1; instrText.style.fontSize = `${fs}px`; }
  }

  persist();
  prevCards = cardStatesNow();
  if (isSolved(p, state)) { solvedNow = true; el0.classList.add('is-solved'); }

  return {
    el: el0,
    relayout() { relayout(); fitText(); },
    enter() { applyBed(); prepareChapter(); begin(); updateRail(); if (p.kind === 'dictate') updateLamps(); ctx.sitting.puzzleStart = performance.now(); },
    destroy() { dead = true; clearInterval(tick); timers.forEach(clearTimeout); stopPlay(); bed?.stop(); fx.destroy(); scene.destroy(); dnd.destroy(); clearHintOverlay(); },
    pause() { stopPlay(); bed?.stop(); },
    resume() { applyBed(); },
    state: () => ({ screen: 'puzzle', puzzleId: id, kind: p.kind, stage, ready: isSolved(p, state), placed: placedCount(p, state), line: instrText.textContent || ctx.line.text, busy: !!playing === false ? false : false, hint: hintLevel, held: !!dnd.held(), dragging: dnd.dragging() }),
    plan: () => makePlan(),
    kv, getState: () => state, dnd,
  };

  function prepareChapter() {
    const lines = wishCards(p, stage).map((c) => c.text); void lines;
    ctx.speech.prepare?.([p.ask, p.word, p.done, p.react]);
  }

  /** The remaining steps to solve, as real pointer work: for the test hook and the play script. */
  function makePlan() {
    const steps = [];
    if (isSolved(p, state)) return steps;
    const hp = hintPlan(p, state, stage);
    const op = hp.ops[0];
    if (!op && p.kind === 'concert') { const other = tabs.querySelector(`[data-id="stage${stage === 1 ? 2 : 1}"]`); if (other) { const r = other.getBoundingClientRect(); steps.push({ op: 'tap', at: { x: r.left + r.width / 2, y: r.top + r.height / 2 }, why: 'go to the other stage' }); } return steps; }
    if (!op) return steps;
    const loc = kv.locate(op, state);
    if (!loc) return steps;
    if (loc.openBar != null && state.open !== loc.openBar) {
      const th = boardEl.querySelector(`[data-thumb="${loc.openBar}"]`);
      if (th) { const r = th.getBoundingClientRect(); steps.push({ op: 'tap', at: { x: r.left + r.width / 2, y: r.top + r.height / 2 }, why: `open turn ${loc.openBar + 1}` }); return steps; }
    }
    if (!loc.from || !loc.to) return steps;
    const a = loc.from.getBoundingClientRect(); const b = loc.to.getBoundingClientRect();
    const from = { x: a.left + a.width / 2, y: a.top + a.height / 2 };
    const to = loc.dx !== undefined ? { x: from.x + loc.dx, y: from.y } : { x: b.left + b.width / 2, y: b.top + b.height / 2 };
    steps.push({ op: 'drag', from, to, why: loc.why });
    return steps;
  }
}
void trayRectUnused;
function trayRectUnused() {}
