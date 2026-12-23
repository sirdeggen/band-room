import { PUZZLES } from './puzzles.js';
import { counts } from './records.js';

/**
 * window.__sparkleTest: a read-only window for a play script (and the gate). It returns copies and
 * never changes the game. `plan()` is the remaining pointer work to solve the open puzzle.
 */
export function installTestHook(ctx, root) {
  const rectOf = (e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; };
  const visible = (e) => { const s = getComputedStyle(e); const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && !e.closest('[hidden]'); };
  const api = {
    version: 1,
    state() {
      const cur = ctx.current?.state?.() || {};
      const s = ctx.session;
      return {
        screen: cur.screen || ctx.name, busy: !!ctx.busy || !!root.querySelector('.wipe'), chapter: s.story.chapter, puzzleId: cur.puzzleId || null, kind: cur.kind || null, stage: cur.stage || 1,
        ready: !!cur.ready, placed: cur.placed || 0, line: cur.line || ctx.line.text || '', hasSave: ctx.hasSave(), canContinue: ctx.hasSave(),
        progress: { solved: PUZZLES.filter((p) => s.story.solved[p.id]).map((p) => p.id), records: counts(s.records) },
        voiceOn: !!s.settings.voice, soundOn: !!s.settings.sound, viewport: { w: innerWidth, h: innerHeight },
        hint: cur.hint ?? 0, held: !!cur.held, overlay: cur.overlay || null, pressed: !!cur.pressed,
      };
    },
    targets() {
      const out = {};
      for (const e of root.querySelectorAll('[data-id]')) { if (!visible(e)) continue; out[e.dataset.id] = rectOf(e); }
      return out;
    },
    plan() { try { return ctx.current?.plan?.() || []; } catch { return []; } },
    fit() {
      const out = [];
      const sel = '.wish,.instr-text,.cap-text-big,.cap-text,.confirm-text,.press-line,.rest-line,.about .btn,.confirm .btn,.tab-note .where,.grid-sleeve span,.stage-tab,.crate-name,.sl-name,.choice .ch-name';
      for (const e of root.querySelectorAll(sel)) {
        if (!visible(e)) continue;
        const over = e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1;
        if (over && getComputedStyle(e).overflow !== 'visible') out.push({ el: e.className.toString().slice(0, 40), problem: 'clipped', w: e.clientWidth, h: e.clientHeight });
        const r = e.getBoundingClientRect();
        if (r.right > innerWidth + 1 || r.left < -1 || r.bottom > innerHeight + 1 || r.top < -1) out.push({ el: e.className.toString().slice(0, 40), problem: 'overflow', w: r.width, h: r.height });
      }
      // a sticker's word must sit inside its own sticker, and the sticker inside its button and the screen
      for (const e of root.querySelectorAll('.btn-sticker,.rbtn-sticker')) {
        if (!visible(e)) continue;
        const cs = getComputedStyle(e); const rng = document.createRange(); rng.selectNodeContents(e);
        const r = e.getBoundingClientRect(); const k = r.width / (e.offsetWidth || r.width) || 1; // the phone stage is scaled
        const tw = rng.getBoundingClientRect().width / k; const inner = e.offsetWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 4;
        const owner = e.closest('.btn,.rbtn').getBoundingClientRect();
        if (tw > inner + 1) out.push({ el: e.textContent, problem: 'label-text', w: tw, h: inner });
        if (r.width > owner.width * (e.matches('.rbtn-sticker') ? 1.5 : 1) + 2 * k) out.push({ el: e.textContent, problem: 'label-wider-than-button', w: r.width, h: owner.width });
        if (r.right > innerWidth + 1 || r.left < -1) out.push({ el: e.textContent, problem: 'label-off-screen', w: r.right, h: r.left });
      }
      const ov = root.querySelector('.overlay:not([hidden])'); // an open overlay covers everything behind it
      const btns = [...root.querySelectorAll('button[data-id],[role=button]')].filter(visible).filter((b) => !b.closest('.ghost')).filter((b) => !ov || ov.contains(b));
      for (const b of btns) { const r = b.getBoundingClientRect(); if (r.width < 60 || r.height < 60) out.push({ el: b.dataset.id || b.className, problem: 'small', w: r.width, h: r.height }); }
      for (let i = 0; i < btns.length; i += 1) for (let j = i + 1; j < btns.length; j += 1) {
        const a = btns[i].getBoundingClientRect(); const b = btns[j].getBoundingClientRect();
        if (btns[i].contains(btns[j]) || btns[j].contains(btns[i])) continue;
        if (btns[i].matches('.shelf-sleeve,.plaque') && btns[j].matches('.shelf-sleeve,.plaque')) continue; // sleeves lean on each other on purpose
        const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left); const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (ox > 4 && oy > 4) out.push({ el: `${btns[i].dataset.id}+${btns[j].dataset.id}`, problem: 'overlap', w: ox, h: oy });
      }
      return out;
    },
  };
  window.__sparkleTest = api;
  return api;
}
