import { button, roundButton } from '../render/ui-art.js';
import { mountScene } from '../render/stage.js';
import { sleeveSvg, WAYS } from '../render/sleeve.js';
import { PUZZLE_BY_ID } from '../puzzles.js';
import { CHAPTERS, stepOfPuzzle } from '../story.js';
import { singleFor, putRecord, titleWord } from '../records.js';
import { el, px } from '../board/common.js';
import { sfxFor } from '../sound-ui.js';
import { startSong } from '../sound.js';
import { toEvents } from '../arrange.js';
import { solutionState } from '../rules.js';
import { GAP } from '../layout.js';

/** Who counted the chapter in: Audrey, and whoever she handed the baton to. */
export function countedIn(story, ch) {
  const c = story.choices[ch];
  if (!c) return ['audrey'];
  if (c.pick === 'audrey') return c.mended && c.by ? ['audrey', c.by] : ['audrey'];
  return [c.pick];
}

/** The pressing room: pick a colourway, drop the needle, and the record goes on the shelf. */
export function pressScreen(ctx, { id, replay = false, from = null }) {
  const p = PUZZLE_BY_ID[id]; const story = ctx.session.story;
  const sfx = sfxFor(ctx);
  const root = el('section', 'screen press'); root.dataset.screen = 'press';
  const host = el('div', 'scene-host'); const scene = mountScene(host, CHAPTERS[p.ch].scene, () => ctx.view());
  const veil = el('div', 'veil dusk');
  const table = el('div', 'turntable');
  let choice = 0; let pressed = false; let stop = null; let dead = false; let leaving = false;
  const stateFor = () => solutionState(p, story.solved[id]?.s ?? p.solution);
  // the record exists from the moment she arrives, in the first colourway, so leaving is never a loss
  const existing = ctx.session.records.find((r) => r.id === `r-${id}`);
  const look = (c) => ({ colour: c, layout: (PUZZLE_BY_ID[id].ch + p.d) % 6, friend: p.who === 'audrey' ? 'audrey' : p.who, word: titleWord(p.name), motif: '' });
  function make(c) {
    const rec = singleFor(id, stateFor(), look(c), countedIn(story, p.ch), Math.floor(Date.now() / 1000));
    if (rec) { ctx.session.records = putRecord(ctx.session.records, rec); ctx.save(); }
    return rec;
  }
  if (!existing) make(0); else choice = existing.look.colour;
  const rec = () => ctx.session.records.find((r) => r.id === `r-${id}`);
  const ways = [0, 1, 2, 3].filter((c) => c !== (choice + 3) % 4 || true).slice(0, 3);
  const opts = [0, 1, 2].map((i) => (i + (p.ch % 2)) % 4);
  const tiles = el('div', 'colourways');
  opts.forEach((c, i) => {
    const b = el('button', `colourway${i === 0 ? ' on' : ''}`, '', { type: 'button', 'aria-label': `Colours: ${WAYS[c].name}` });
    b.dataset.id = `colourway${i}`; b.dataset.colour = String(c);
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); setColour(c, b); });
    tiles.append(b);
  });
  const titleEl = el('div', 'press-title');
  const pressIt = button({ label: 'Press it', icon: 'press', ink: 'magenta', w: 220, h: 84, id: 'pressIt', aria: 'Press it' }, () => doPress());
  const home = roundButton({ icon: 'home', label: 'Home', aria: 'Home', id: 'home', cls: 'home-btn' }, () => ctx.onHome());
  const line = el('div', 'press-line pn'); line.setAttribute('aria-live', 'polite');
  const shelfStrip = el('div', 'press-shelf');
  const sleeveHost = el('div', 'press-sleeve');
  table.innerHTML = '';
  root.append(host, veil, table, sleeveHost, tiles, titleEl, line, pressIt, home, shelfStrip);

  function paintTiles() {
    const r = rec();
    [...tiles.children].forEach((b, i) => { const c = opts[i]; b.innerHTML = sleeveSvg({ ...r, look: { ...r.look, colour: c } }, { size: 120, peek: false }); b.classList.toggle('on', c === choice); });
    sleeveHost.innerHTML = sleeveSvg(rec(), { size: 220, peek: true });
  }
  function setColour(c) {
    if (pressed) return;
    choice = c; const r = rec();
    ctx.session.records = putRecord(ctx.session.records, { ...r, look: { ...r.look, colour: c } }); ctx.save();
    sfx.tock(); paintTiles();
  }
  /** The pressing: a blob of black vinyl drops, a stamp comes down with a thump, the disc turns, the sleeve flies to the shelf. */
  function doPress() {
    if (pressed) return; pressed = true;
    pressIt.hidden = true; tiles.classList.add('done');
    const slow = ctx.reduced();
    const r = rec(); const events = toEvents({ cells: r.cells, loops: 1, tracks: r.tracks.map((t) => ({ ...t, ev: t.ev })) });
    const blob = table.querySelector('.blob'); const stamp = table.querySelector('.stamp');
    const at = (fn, ms) => setTimeout(() => { if (!dead) fn(); }, slow ? Math.min(ms, 300) : ms);
    root.classList.add('pressing');
    if (!slow) blob.animate([{ transform: 'translate(-50%, -78%) scale(.3)', opacity: 0 }, { transform: 'translate(-50%, -50%) scale(.5)', opacity: 1, offset: .62 }, { transform: 'translate(-50%, -50%) scale(.62, .4)', opacity: 1, offset: .75 }, { transform: 'translate(-50%, -50%) scale(.3)', opacity: 1 }], { duration: 650, easing: 'cubic-bezier(.5,0,.8,.6)', fill: 'forwards' });
    at(() => { sfx.tock(); if (!slow) stamp.animate([{ transform: 'translate(-50%, -66%)', opacity: 0 }, { transform: 'translate(-50%, -50%)', opacity: 1, offset: .5 }, { transform: 'translate(-50%, -54%) scale(1.02)', opacity: 1, offset: .62 }, { transform: 'translate(-50%, -50%)', opacity: 1, offset: .74 }, { transform: 'translate(-50%, -66%)', opacity: 0 }], { duration: 900, easing: 'ease-in-out', fill: 'forwards' }); table.classList.add('slammed'); }, 600);
    at(() => { sfx.thock?.(0); table.classList.add('thump'); }, 1000);
    at(() => { blob.hidden = true; table.classList.add('pressed'); sfx.needle(); table.classList.add('spinning'); stop = startSong(ctx.audio, { events, cells: r.cells, tempo: 72, gain: 0.7 }); }, 1250);
    at(() => {
      ctx.say('press.2', {}, {}); line.textContent = ctx.text('press.2');
      shelfStrip.innerHTML = sleeveSvg(r, { size: 90, peek: false });
      const from = sleeveHost.getBoundingClientRect(); const to = shelfStrip.getBoundingClientRect(); const o = root.getBoundingClientRect();
      shelfStrip.classList.add('in');
      if (!slow) sleeveHost.animate([{ transform: 'rotate(-4deg)', opacity: 1 }, { transform: `translate(${to.left + to.width / 2 - (from.left + from.width / 2)}px, ${to.top + to.height / 2 - (from.top + from.height / 2) - 30}px) rotate(14deg) scale(.4)`, opacity: 1, offset: .85 }, { transform: `translate(${to.left + to.width / 2 - (from.left + from.width / 2)}px, ${to.top + to.height / 2 - (from.top + from.height / 2)}px) rotate(8deg) scale(.38)`, opacity: 0 }], { duration: 900, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
      else sleeveHost.style.opacity = '0';
      void o;
    }, 1900);
    at(() => { if (!dead) leave(); }, 3600);
  }
  function leave() {
    if (leaving) return; leaving = true;
    if (from === 'shelf') { ctx.go('shelf'); return; }
    const ch = p.ch; const idx = stepOfPuzzle(id);
    ctx.setPos({ screen: 'opening', ch, step: idx + 1 });
    ctx.go('story', { ch, step: idx + 1 });
  }

  function relayout() {
    const v = ctx.view(); const m = Math.round(16 * v.u); const I = v.insets;
    const S = Math.min(v.w, v.h);
    const tsz = Math.round(Math.min(S * 0.56, v.portrait ? v.w * 0.7 : v.h * 0.66));
    const tx = v.portrait ? (v.w - tsz) / 2 : v.w * 0.6 - tsz / 2; const ty = v.portrait ? 120 + I.top : (v.h - tsz) / 2 - 20;
    Object.assign(table.style, { left: px(tx), top: px(ty), width: px(tsz), height: px(tsz) });
    table.innerHTML = `${turntableSvg(rec().look.colour)}<i class="blob"></i><i class="stamp"></i>`;
    if (pressed) { table.classList.add('pressed'); table.querySelector('.blob').hidden = true; }
    Object.assign(sleeveHost.style, { left: px(v.portrait ? Math.max(m + I.left + 16, v.w * 0.08) : m + I.left + 44), top: px(v.portrait ? ty + tsz * 0.66 : v.h * 0.27), width: '320px', height: '230px' });
    // colourway tiles in a fan beneath
    const tw = Math.min(140, Math.floor((v.w - 2 * m - I.left - I.right - 28) / 3)); const th = tw; // three tiles always fit the width
    const ty2 = v.portrait ? v.h - m - I.bottom - 84 - GAP - th - 20 : v.h - m - I.bottom - th - 16;
    const tx2 = v.portrait ? (v.w - (3 * tw + 2 * 14)) / 2 : m + I.left + 8;
    Object.assign(tiles.style, { left: px(tx2), top: px(ty2), width: px(3 * tw + 28), height: px(th) });
    [...tiles.children].forEach((b, i) => Object.assign(b.style, { left: px(i * (tw + 14)), top: '0', width: px(tw), height: px(th) }));
    Object.assign(pressIt.style, v.portrait ? { left: px((v.w - 220) / 2), top: px(v.h - m - I.bottom - 84), width: '220px', height: '84px' } : { left: px(v.w - m - I.right - 240), top: px(v.h - m - I.bottom - 84), width: '220px', height: '84px' });
    Object.assign(home.style, { left: px(m + I.left), top: px(m + I.top), width: '72px', height: '72px' });
    Object.assign(line.style, { left: px(m + I.left + 84), top: px(m + I.top), right: px(m + I.right), height: '72px' });
    Object.assign(shelfStrip.style, { left: px(v.portrait ? v.w - 120 - m : v.w - 130 - m - I.right), top: px(v.portrait ? ty2 : v.h * 0.18), width: '100px', height: '100px' });
    paintTiles();
    titleEl.hidden = true;
  }

  return {
    el: root, relayout,
    enter() { ctx.say('press.1'); line.textContent = ctx.text('press.1'); if (from !== 'shelf') ctx.setPos({ screen: 'press', puzzle: id, ch: p.ch }); },
    destroy() { dead = true; stop?.(); scene.destroy(); },
    state: () => ({ screen: 'press', line: line.textContent, puzzleId: id, pressed }),
  };
}

function turntableSvg(c) {
  const lab = WAYS[c]?.label || '#DF1F78';
  const rings = Array.from({ length: 14 }, (_, i) => `<circle cx="150" cy="150" r="${52 + i * 6.4}" fill="none" stroke="#FFF6DC" stroke-opacity="${i % 3 ? 0.1 : 0.18}" stroke-width="1"/>`).join('');
  // the plinth, a strobe-dotted platter with a felt mat and a spindle (all there before the record drops), then the record, then the arm
  const strobe = Array.from({ length: 72 }, (_, k) => { const a = (k / 72) * Math.PI * 2; return `<circle cx="${(150 + Math.cos(a) * 131).toFixed(1)}" cy="${(150 + Math.sin(a) * 131).toFixed(1)}" r="${k % 6 === 0 ? 2.6 : 1.6}" fill="#FFF6DC"/>`; }).join('');
  const feet = [[20, 20], [280, 20], [20, 280], [280, 280]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="9" fill="#EFAE1F" stroke="#17120F" stroke-width="3"/>`).join('');
  const mat = Array.from({ length: 9 }, (_, k) => `<circle cx="150" cy="150" r="${30 + k * 11}" fill="none" stroke="#17120F" stroke-opacity=".28" stroke-width="1.5"/>`).join('');
  return `<svg viewBox="0 0 300 300" aria-hidden="true"><defs><pattern id="ttdots" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="3.5" cy="3.5" r="1.6" fill="#17120F" fill-opacity=".35"/></pattern></defs><rect x="14" y="14" width="288" height="288" rx="10" fill="#17120F" opacity=".55"/><rect x="6" y="6" width="288" height="288" rx="10" fill="#0C8087" stroke="#17120F" stroke-width="5"/><rect x="6" y="6" width="288" height="288" rx="10" fill="url(#ttdots)"/><rect x="14" y="14" width="272" height="272" rx="6" fill="none" stroke="#FFF6DC" stroke-opacity=".5" stroke-width="2"/>${feet}<circle cx="150" cy="150" r="141" fill="#17120F"/><circle cx="150" cy="150" r="137" fill="#E9DFC6" stroke="#17120F" stroke-width="3"/>${strobe}<circle cx="150" cy="150" r="120" fill="#DF1F78" stroke="#17120F" stroke-width="4"/><circle cx="150" cy="150" r="120" fill="url(#ttdots)"/>${mat}<g class="platter"><circle cx="150" cy="150" r="124" fill="#17120F"/>${rings}<circle cx="150" cy="150" r="42" fill="${lab}"/><path d="M110 150a40 40 0 0 1 40-40" stroke="#17120F" stroke-width="2" fill="none" opacity=".5"/></g><circle cx="150" cy="150" r="9" fill="#E9DFC6" stroke="#17120F" stroke-width="3"/><circle cx="150" cy="150" r="3" fill="#17120F"/><g transform="translate(34 252) rotate(-4)"><rect width="50" height="26" fill="#FFF6DC" stroke="#17120F" stroke-width="3"/><text x="25" y="20" text-anchor="middle" font-family="Righteous, sans-serif" font-size="17" fill="#17120F">33</text></g><g class="arm"><circle cx="264" cy="40" r="14" fill="#EFAE1F" stroke="#17120F" stroke-width="3"/><path d="M264 40L196 168" stroke="#EFAE1F" stroke-width="8" stroke-linecap="round"/><path d="M264 40L196 168" stroke="#17120F" stroke-width="2" opacity=".5"/><rect x="186" y="164" width="22" height="14" fill="#EFAE1F" stroke="#17120F" stroke-width="3" transform="rotate(28 196 170)"/></g></svg>`;
}
