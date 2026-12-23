import { button, roundButton, ICONS } from '../render/ui-art.js';
import { mountScene } from '../render/stage.js';
import { mountFx } from '../render/fx.js';
import { stagingFor, figureEl, placeFigure, setState } from '../render/group.js';
import { listenerSvg } from '../render/cast-art.js';
import { cover, place, GAP } from '../layout.js';
import { CHAPTERS, stepsOf, captionOf, speakerOf, choiceLine, pickList } from '../story.js';
import { CAST } from '../../../cast.js';
import { el, px, hitEl } from '../board/common.js';
import { sfxFor, createBed } from '../sound-ui.js';
import { startSong } from '../sound.js';
import { tracksOf, toEvents, concertTracks } from '../arrange.js';
import { PUZZLE_BY_ID } from '../puzzles.js';
import { solutionState } from '../rules.js';
import { FRIENDS } from '../pitch.js';

const ORDER = ['daddy', 'luke', 'mommy', 'mia', 'audrey'];

/** Opening and closing panels of a chapter: one line at a time, over the chapter's room, with the band. */
// In the morning's muddle every friend talks at once: each has a bubble that points at them, with the mark of their own instrument
// (long wave for the bass, double wave for the cello, rising bars for the marimba, zigzag for the flute, big dots for the drum).
// The bubbles are wider than the gaps between friends, so they overlap and tangle.
const BUBBLE_OF = { daddy: ['teal', 'oval'], mommy: ['magenta', 'jag'], audrey: ['mustard', 'burst'], mia: ['cream', 'oval'], luke: ['mustard', 'jag'] };
const INK_HEX = { mustard: '#EFAE1F', magenta: '#DF1F78', teal: '#0C8087', cream: '#FFF6DC' };
function marks(who) {
  const k = '#17120F'; const st = `fill="none" stroke="${k}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"`;
  switch (who) {
    case 'daddy': return `<path d="M20 52q20-26 40 0t40 0" ${st}/>`;
    case 'mommy': return `<path d="M20 40q8-14 16 0t16 0t16 0t16 0" ${st}/><path d="M20 58q8-14 16 0t16 0t16 0t16 0" ${st}/>`;
    case 'audrey': return [0, 1, 2, 3, 4].map((i) => `<rect x="${24 + i * 15}" y="${58 - (i + 2) * 5}" width="11" height="${(i + 2) * 5 + 4}" fill="${k}"/>`).join('');
    case 'mia': return `<path d="M20 58L34 36L48 58L62 36L76 58L90 36" ${st}/>`;
    default: return [34, 60, 86].map((x, i) => `<circle cx="${x}" cy="${48 + (i % 2) * 6}" r="${7 + i}" fill="${k}"/>`).join('');
  }
}
function bubbleSvg(who) {
  const [ink, shape] = BUBBLE_OF[who]; const f = INK_HEX[ink]; const k = '#17120F';
  const body = shape === 'burst'
    ? '<path d="M60 4l10 12 15-7 5 15 17 3-7 15 12 11-15 8 1 17-17-3-9 15-12-12-14 11-6-16-17-3 6-16-13-12 17-7-1-17 16 5z" transform="translate(0 -4) scale(1 .9)"/>'
    : shape === 'oval' ? '<path d="M8 46Q8 8 60 8Q112 8 112 46Q112 82 76 82L62 106L54 82Q8 80 8 46Z"/>'
      : '<path d="M6 12L114 6L110 66L74 72L62 104L52 74L8 78Z"/>';
  return `<svg viewBox="0 0 120 110" aria-hidden="true"><g fill="${f}" stroke="${k}" stroke-width="5" stroke-linejoin="round" transform="translate(0 2)">${body}</g><g transform="translate(0 -2)">${marks(who)}</g></svg>`;
}
function paintClutter(host, view) {
  host.innerHTML = '';
  const c = cover(view.design, view.w, view.h);
  ['daddy', 'mommy', 'audrey', 'mia', 'luke'].forEach((who, i) => {
    const h = stagingFor(1, view.portrait, who);
    const bw = (view.portrait ? 170 : 210) * (who === 'audrey' ? 1.15 : 1); const bh = bw * 0.85;
    const e = el('div', 'bubble', bubbleSvg(who));
    const cx = h.x + (i % 2 ? 20 : -10); const bottom = h.y - 78 * h.k - 4;
    Object.assign(e.style, { left: px(c.ox + (cx - bw / 2) * c.s), top: px(c.oy + (bottom - bh) * c.s), width: px(bw * c.s), height: px(bh * c.s), transform: `rotate(${[-5, 4, -3, 6, -6][i]}deg)`, animationDelay: `${-i * 0.37}s`, zIndex: String(i === 2 ? 4 : i) });
    host.append(e);
  });
}

export function storyScreen(ctx, { ch, step = 0 }) {
  const story = ctx.session.story;
  const steps = stepsOf(ch);
  let idx = Math.max(0, Math.min(step, steps.length - 1));
  const sfx = sfxFor(ctx);
  const root = el('section', `screen story ch-${ch}`); root.dataset.screen = 'opening';
  const host = el('div', 'scene-host'); const scene = mountScene(host, CHAPTERS[ch].scene, () => ctx.view()); const fx = mountFx(host, `ch${ch}`, () => ctx.view());
  const figs = el('div', 'figs');
  const fig = {};
  const keptBaton = () => story.choices[ch]?.pick === 'audrey' && !story.choices[ch]?.mended;
  const who5 = ch === 5 ? [...ORDER, 'wren'] : ORDER;
  who5.forEach((w, i) => { const f = figureEl(w, 'idle', { title: w === 'wren' ? 'Mrs. Wren' : CAST[w].name }); f.style.animationDelay = `${-i * 0.6}s`; f.classList.add('idle-sway'); fig[w] = f; figs.append(f); });
  const listeners = ch === 5 ? [0, 1].map((k) => { const l = el('div', 'listener-wrap', listenerSvg(k)); figs.prepend(l); return l; }) : [];
  const caption = el('div', 'caption-panel pn'); const capName = el('div', 'cap-name'); const capText = el('div', 'cap-text-big'); capText.setAttribute('aria-live', 'polite');
  caption.append(capName, capText);
  const speaker = roundButton({ icon: 'speaker', label: 'Hear', size: 64, aria: 'Hear it again', id: 'speaker', cls: 'speak-btn' }, () => ctx.speak(ctx.line.text, whoNow));
  const home = roundButton({ icon: 'home', label: 'Home', aria: 'Home', id: 'home', cls: 'home-btn' }, () => ctx.onHome());
  const sound = roundButton({ icon: ctx.session.settings.sound ? 'sound' : 'soundOff', label: 'Sound', aria: 'Sound', id: 'sound', cls: 'sound-btn' }, () => { ctx.session.settings.sound = !ctx.session.settings.sound; ctx.save(); sound.querySelector('.rbtn-ico').innerHTML = ICONS[ctx.session.settings.sound ? 'sound' : 'soundOff']('#FFF6DC'); applyBed(); });
  const next = button({ label: 'Next', icon: 'next', ink: 'magenta', w: 150, h: 84, id: 'next', aria: 'Next' }, () => advance());
  const choiceRow = el('div', 'choice-row');
  const extra = el('div', 'extra-layer');
  const clutter = ch === 1 ? el('div', 'clutter') : null;
  root.append(host, extra, ...(clutter ? [clutter] : []), figs, caption, speaker, home, sound, next, choiceRow);
  let whoNow = 'narrator'; let bed = null; let stopMuddle = null; let dead = false; const timers = []; let stopSong = null;
  const later = (fn, ms) => { const t = setTimeout(() => { if (!dead) fn(); }, ms); timers.push(t); };
  function applyBed() { bed?.stop(); bed = createBed(ctx.audio, `ch${ch}`, { on: ctx.session.settings.sound }); }

  function relayout() {
    const view = ctx.view(); const c = cover(view.design, view.w, view.h);
    who5.forEach((w, i) => {
      const head = stagingFor(ch, view.portrait, w);
      placeFigure(fig[w], view, head, 10 + (w === 'audrey' ? 6 : i));
    });
    listeners.forEach((l, k) => { const b = place(view, view.portrait ? { x: 220 + k * 150, y: 740, w: 120, h: 150 } : { x: 745 + k * 70, y: 440 + k * 12, w: 80, h: 100 }); Object.assign(l.style, { left: px(b.x), top: px(b.y), width: px(b.w), height: px(b.h) }); });
    if (clutter) paintClutter(clutter, view);
    const m = Math.round(16 * view.u); const I = view.insets;
    if (view.phone && view.portrait) {
      // a phone standing up: the words take the whole width and grow upward, Next stands below them at the right
      const capW = view.w - 2 * m - I.left - I.right; const nextTop = view.h - m - I.bottom - 84;
      Object.assign(caption.style, { left: px(m + I.left), top: 'auto', bottom: px(view.h - nextTop + 10), width: px(capW), height: 'auto', minHeight: '132px' });
      if (speaker.parentNode !== caption) caption.append(speaker);
      Object.assign(speaker.style, { left: '12px', top: '50%', transform: 'translateY(-50%)', width: '72px', height: '72px' });
      Object.assign(next.style, { left: px(view.w - m - I.right - 150), top: px(nextTop), width: '150px', height: '84px' });
    } else {
      if (speaker.parentNode === caption) root.append(speaker);
      speaker.style.transform = ''; caption.style.bottom = ''; caption.style.minHeight = '';
      const capH = view.portrait ? 176 : 132; const capW = view.w - 2 * m - I.left - I.right - 150 - GAP;
      Object.assign(caption.style, { left: px(m + I.left), top: px(view.h - m - I.bottom - capH), width: px(capW), height: px(capH) });
      Object.assign(speaker.style, { left: px(m + I.left + 12), top: px(view.h - m - I.bottom - capH / 2 - 36), width: '72px', height: '72px' });
      Object.assign(next.style, { left: px(view.w - m - I.right - 150), top: px(view.h - m - I.bottom - 84 - (capH - 84) / 2), width: '150px', height: '84px' });
    }
    speaker.querySelector('.rbtn-sticker').style.display = 'block';
    Object.assign(home.style, { left: px(m + I.left), top: px(m + I.top), width: '72px', height: '72px' });
    Object.assign(sound.style, { left: px(view.w - m - I.right - 72), top: px(m + I.top), width: '72px', height: '72px' });
    // the three sleeves hang from the top of the stage, above every head: nothing covers a face
    Object.assign(choiceRow.style, { left: px(m + I.left), right: px(m + I.right), top: px(m + I.top + 84), height: '196px' });
    root.style.setProperty('--u', view.u);
  }

  /** Faces follow the line: the one who speaks is glad, a question makes two others think, and the morning's muddle is a different face on each. */
  function pose(speaking, text = '') {
    const quiet = who5.filter((w) => w !== speaking);
    const asks = /\?\s*$/.test(text);
    const muddle = ch === 1 && idx >= 2 && idx < steps.findIndex((x) => x.k === 'puzzle');
    const excited = /!\s*$/.test(text);
    quiet.forEach((w, k) => {
      let st = 'idle';
      if (keptBaton() && w !== 'audrey' && w !== 'wren') st = 'shy';
      else if (muddle) st = ['playing', 'glad', 'muddled', 'thinking'][(k + idx) % 4];
      else if (asks && k % 2 === 0) st = 'thinking';
      else if (excited && k % 2 === 1) st = 'glad';
      fig[w].dataset.mood = st;
    });
    for (const w of who5) {
      const st = w === speaking ? 'glad' : fig[w].dataset.mood || 'idle';
      setState(fig[w], w, st);
      fig[w].classList.toggle('speaking', w === speaking);
    }
  }

  function show(id, text, who) {
    const cp = id ? captionOf(id) : { name: null, text };
    const speaking = who === 'wren' ? 'wren' : (who && who !== 'narrator' ? who : null);
    capName.textContent = cp.name || (speaking && speaking !== 'wren' ? CAST[speaking].name : '');
    capName.hidden = !capName.textContent;
    capText.textContent = cp.text;
    ctx.line = { id: id || '', text: cp.text };
    whoNow = who && who !== 'wren' ? who : 'narrator';
    ctx.speak(id ? (LINES_TEXT(id)) : text, whoNow);
    pose(speaking, cp.text);
    root.dataset.line = id || '';
  }
  const LINES_TEXT = (id) => ctx.text(id);

  function persistPos() { ctx.setPos({ screen: 'opening', ch, step: idx }); if (!story.seen.chapters.includes(ch)) { story.seen.chapters.push(ch); ctx.save(); } }

  function render() {
    choiceRow.innerHTML = ''; choiceRow.hidden = true; extra.innerHTML = ''; next.hidden = false; caption.hidden = false; speaker.hidden = false;
    stopMuddle?.(); stopMuddle = null; stopSong?.(); stopSong = null;
    const s = steps[idx];
    if (!s) { ctx.go('rest', { ch }); return; }
    persistPos();
    if (clutter) clutter.hidden = idx >= steps.findIndex((x) => x.k === 'puzzle');
    if (s.k === 'line') {
      show(s.id, null, speakerOf(s.id) || 'narrator');
      root.dataset.screen = 'opening';
    } else if (s.k === 'puzzle') {
      ctx.setPos({ screen: 'puzzle', ch, step: idx, puzzle: s.id }); ctx.go('puzzle', { id: s.id }); return;
    } else if (s.k === 'choice') {
      if (story.choices[ch]) { idx += 1; render(); return; }
      choice();
    } else if (s.k === 'muddle') muddle();
    else if (s.k === 'concert') concert();
    else if (s.k === 'designer') { ctx.setPos({ screen: 'designer', ch, step: idx }); ctx.go('designer', { ch, from: 'story' }); }
    else if (s.k === 'rest') { ctx.setPos({ screen: 'rest', ch, step: idx }); ctx.go('rest', { ch }); }
  }
  function advance() {
    if (ctx.busy) return;
    ctx.speech.cancel();
    idx += 1;
    // a panel slides out and the next arrives
    if (!ctx.reduced()) { caption.animate([{ transform: 'translateX(0)', opacity: 1 }, { transform: 'translateX(-40px)', opacity: 0 }, { transform: 'translateX(40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260 }); }
    render();
  }

  /* ---- who counts us in */
  function choice() {
    root.dataset.screen = 'choice';
    const { friends } = pickList(story.led);
    const cl = choiceLine(story.led);
    const text = ctx.text(cl.id, cl.vars);
    capName.hidden = true; capText.textContent = text; ctx.line = { id: cl.id, text }; whoNow = 'narrator'; ctx.speak(text); pose(null);
    next.hidden = true; speaker.hidden = false;
    const opts = [...friends, 'audrey'];
    choiceRow.hidden = false;
    opts.forEach((who, i) => {
      const b = el('button', `choice choice-${who}`, `<span class="ch-fig"></span><span class="ch-name">${CAST[who].name}</span>`, { type: 'button', 'aria-label': who === 'audrey' ? 'Audrey keeps the baton' : `${CAST[who].name} counts us in` });
      b.dataset.id = `choice${i}`;
      b.querySelector('.ch-fig').append(figureEl(who, 'idle'));
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); pick(who); });
      choiceRow.append(b);
    });
    caption.hidden = false;
  }
  function pick(who) {
    if (ctx.busy || root.dataset.picked) return;
    root.dataset.picked = '1'; root.dataset.screen = 'opening';
    story.choices[ch] = { pick: who, mended: false };
    if (who !== 'audrey') story.led[who] = Math.min(9, (story.led[who] || 0) + 1);
    ctx.save();
    choiceRow.hidden = true; caption.hidden = false;
    if (who === 'audrey') {
      show('ci.me', null, 'narrator');
      for (const w of ['daddy', 'luke', 'mommy', 'mia']) setState(fig[w], w, 'shy');
      later(() => { ctx.say('ci.maybe'); capText.textContent = ctx.text('ci.maybe'); }, 3200);
      later(() => { delete root.dataset.picked; idx += 1; render(); }, 5600);
    } else {
      show('ci.go', null, who);
      setState(fig[who], who, 'glad');
      sfx.tock();
      later(() => { delete root.dataset.picked; idx += 1; render(); }, 2400);
    }
    next.hidden = true;
  }

  /* ---- the muddle that ends chapter one */
  function muddle() {
    root.dataset.screen = 'opening';
    const text = ctx.text('c1.e1'); capName.hidden = true; capText.textContent = text; ctx.line = { id: 'c1.e1', text }; ctx.speak(text);
    for (const w of ORDER) setState(fig[w], w, 'muddled');
    // shapes pile up in the middle
    const view = ctx.view();
    const pile = el('div', 'pile');
    FRIENDS.forEach((f, i) => { for (let k = 0; k < 4; k += 1) { const s = hitEl(f.id, 70 + ((i * 7 + k * 11) % 40)); const a = ((i * 4 + k) / 20) * Math.PI * 2; Object.assign(s.style, { left: px(view.w / 2 + Math.cos(a) * (60 + (k * 23) % 90) - 40), top: px(view.h * 0.36 + Math.sin(a) * (40 + (i * 31) % 70) - 40), transform: `rotate(${(i * 37 + k * 71) % 90 - 45}deg)`, animationDelay: `${-(i + k) * 0.13}s` }); s.classList.add('jitter'); pile.append(s); } });
    extra.append(pile);
    const songs = ['c1p1', 'c1p2', 'c1p3', 'c1p4'].map((pid, i) => ({ pid, tempo: [66, 70, 75, 81][i] }));
    const stops = songs.map((s) => { const p = PUZZLE_BY_ID[s.pid]; const pl = tracksOf(p, solutionState(p, story.solved[s.pid]?.s ?? p.solution)); const ev = toEvents({ ...pl, loops: Math.ceil((7 * s.tempo * 2 / 60) / pl.cells) }); return startSong(ctx.audio, { events: ev, cells: pl.cells * Math.ceil((7 * s.tempo * 2 / 60) / pl.cells), tempo: s.tempo, gain: 0.8, drive: 1.6 }); });
    // fourteen extra notes, the same every time
    const extraEv = []; let seed = 7;
    const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const insts = ['marimba', 'flute', 'cello', 'bass'];
    for (let i = 0; i < 14; i += 1) extraEv.push({ c: Math.floor(rnd() * 14), len: 2, inst: insts[i % 4], degree: Math.floor(rnd() * 6), gain: 0.5, freq: 0 });
    stops.push(startSong(ctx.audio, { events: extraEv.map((e) => ({ ...e, freq: undefined })), cells: 16, tempo: 72, gain: 0.8, drive: 1.6 }));
    const stopAll = () => { stops.forEach((s) => s()); pile.remove(); };
    stopMuddle = stopAll;
    later(() => { if (stopMuddle) { ctx.say('c1.e2'); capText.textContent = ctx.text('c1.e2'); } }, 3600);
    later(() => { stopAll(); stopMuddle = null; }, 7200);
    root.addEventListener('pointerdown', function once(e) { if (e.target.closest('button')) return; if (stopMuddle) { stopMuddle(); stopMuddle = null; } root.removeEventListener('pointerdown', once); });
  }

  /* ---- the concert at Maple House */
  function concert() {
    root.dataset.screen = 'opening';
    const p = PUZZLE_BY_ID.c5p16;
    const st = story.solved.c5p16 ? solutionState(p, story.solved.c5p16.s) : solutionState(p);
    const text = ctx.text('c5.e1'); capName.hidden = true; capText.textContent = text; ctx.line = { id: 'c5.e1', text }; ctx.speak(text);
    for (const w of who5) setState(fig[w], w, 'idle');
    next.hidden = false;
    const plan = concertTracks(p, st);
    const events = toEvents(plan);
    const bywho = { A: ['audrey'], B: ['mia', 'audrey'], C: ['luke'], D: ['daddy'], E: ['audrey', 'daddy', 'mommy', 'mia', 'luke'] };
    const strip = el('div', 'programme');
    st.form.slots.forEach((c, i) => { const b = el('span', 'prog-card', c); b.dataset.i = String(i); strip.append(b); });
    extra.append(strip);
    // the room dims and a spotlight beam finds each friend in turn
    const layer = el('div', 'beam-layer'); root.insertBefore(layer, figs); const beams = {};
    const rb = root.getBoundingClientRect();
    for (const w of who5) { const r = fig[w].getBoundingClientRect(); const b = el('i', 'spot-beam'); Object.assign(b.style, { left: px(r.left - rb.left + r.width / 2 - 120), top: '0px', width: '240px', height: px(r.top - rb.top + r.height * 0.7) }); layer.append(b); beams[w] = b; }
    root.classList.add('concert');
    const light = (who) => { for (const w of who5) { beams[w].classList.toggle('on', who.includes(w)); fig[w].classList.toggle('lit', who.includes(w)); } };
    later(() => {
      capText.textContent = ctx.text('c5.e2'); ctx.say('c5.e2');
      let lastSec = -1;
      stopSong = startSong(ctx.audio, {
        events, cells: plan.cells, tempo: 72, gain: 0.8,
        onProgress: (cell) => {
          const sec = Math.floor(cell / 8);
          if (sec !== lastSec) {
            lastSec = sec; strip.querySelectorAll('.prog-card').forEach((c, i) => c.classList.toggle('now', i === sec));
            const who = bywho[st.form.slots[sec]] || [];
            for (const w of who5) setState(fig[w], w, who.includes(w) ? 'playing' : 'idle');
            light(who);
            scene.pan?.(sec / 6);
          }
        },
        onDone: () => { light(who5); root.classList.remove('concert'); for (const w of ORDER) setState(fig[w], w, 'glad'); setState(fig.wren, 'wren', 'glad'); next.hidden = false; strip.querySelectorAll('.now').forEach((x) => x.classList.remove('now')); },
      });
    }, 3200);
    later(() => { next.hidden = false; }, 3200 + plan.cells * (60 / 72 / 2) * 1000 + 2500);
  }

  render0();
  function render0() { /* the first panel is shown on enter */ }
  return {
    el: root,
    relayout,
    enter() { applyBed(); relayout(); render(); ctx.speech.prepare?.(steps.filter((x) => x.k === 'line').map((x) => ctx.text(x.id))); },
    destroy() { dead = true; timers.forEach(clearTimeout); stopMuddle?.(); stopSong?.(); bed?.stop(); fx.destroy(); scene.destroy(); },
    pause() { bed?.stop(); },
    resume() { applyBed(); },
    state: () => ({ screen: root.dataset.screen || 'opening', line: ctx.line.text, chapter: ch, step: idx }),
  };
}
