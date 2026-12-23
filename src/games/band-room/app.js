import { viewOf } from './layout.js';
import { createSpeech } from './speech.js';
import { LINES } from './lines.js';
import { createSaver, hasProgress, loadSession } from './save.js';
import { cast, stepOfPuzzle } from './story.js';
import { PUZZLES } from './puzzles.js';

/**
 * The app: one session, one screen at a time. A screen is a function (ctx, params) that returns
 * { el, destroy, relayout, state, hooks } and is mounted into the root. Moving between screens
 * goes through `go`, which runs the block wipe.
 */

const reduced = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

function readInsets() {
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)';
  document.body.append(probe);
  const s = getComputedStyle(probe);
  const out = { top: parseFloat(s.paddingTop) || 0, right: parseFloat(s.paddingRight) || 0, bottom: parseFloat(s.paddingBottom) || 0, left: parseFloat(s.paddingLeft) || 0 };
  probe.remove();
  return out;
}

/** On a phone the whole stage is drawn at a larger logical size and scaled down, so the layout stays composed. */
const PHONE_SHORT = 600;

export function createApp(host, api) {
  const stage = document.createElement('div');
  stage.className = 'stage';
  host.append(stage);
  const root = stage;
  const session = loadSession();
  const ctx = {
    root, audio: api.audio, onHome: api.onHome, dev: api.dev || null,
    speech: createSpeech(api.audio), session, saver: null, current: null, busy: false, name: 'boot',
    line: { id: '', text: '' }, sitting: { chapters: 0, pauseShown: false, facts: new Set() }, voiceBusy: 0,
    reduced,
  };
  ctx.saver = createSaver(() => ctx.session);
  const insetsCache = { v: null };
  let scale = 1;
  const applyScale = () => {
    const short = Math.min(host.clientWidth || innerWidth, host.clientHeight || innerHeight);
    scale = short < PHONE_SHORT ? short / PHONE_SHORT : 1;
    if (scale < 1) Object.assign(stage.style, { width: `${(host.clientWidth || innerWidth) / scale}px`, height: `${(host.clientHeight || innerHeight) / scale}px`, transform: `scale(${scale})`, right: 'auto', bottom: 'auto' });
    else Object.assign(stage.style, { width: '', height: '', transform: '', right: '0', bottom: '0' });
  };
  applyScale();
  ctx.view = () => {
    insetsCache.v = insetsCache.v || readInsets();
    const I = insetsCache.v;
    return viewOf(stage.clientWidth || innerWidth, stage.clientHeight || innerHeight, { top: I.top / scale, right: I.right / scale, bottom: I.bottom / scale, left: I.left / scale });
  };
  ctx.scale = () => scale;

  /** Text of a line with {A}, {B}, {n}, {dir}, {tile} filled in. */
  ctx.text = (id, vars = {}) => {
    const l = LINES[id];
    const raw = l ? l.text : String(id);
    return raw.replace(/\{(\w+)\}/g, (m, k) => (vars[k] !== undefined ? vars[k] : m));
  };
  ctx.who = (id) => LINES[id]?.who || 'narrator';

  /** Say a line: remember it for the screen and the test hook, and speak it if the voice is on. */
  ctx.say = (id, vars = {}, { speak = true, text = null, who = null } = {}) => {
    const t = text ?? ctx.text(id, vars);
    ctx.line = { id, text: t };
    if (speak) ctx.speak(t, who || ctx.who(id));
    return t;
  };
  ctx.speak = (t, who = 'narrator') => {
    if (!ctx.session.settings.voice || !t) return;
    try { ctx.speech.speak(t, who); } catch { /* the line is on the screen anyway */ }
  };
  ctx.save = () => ctx.saver.now();
  ctx.saveSoon = () => ctx.saver.soon();
  ctx.cast = cast;

  ctx.setPos = (patch) => { Object.assign(ctx.session.story.pos, patch); ctx.save(); };

  const flushPending = () => { const p = ctx.pending; ctx.pending = null; if (p) ctx.go(p[0], p[1], p[2]); };
  /** Block wipe to the next screen. `make` builds it (after the bars cover the screen). */
  ctx.go = (name, params = {}, { wipe = true } = {}) => {
    const run = () => {
      const screens = ctx.screens;
      const make = screens[name];
      if (!make) throw new Error(`no screen ${name}`);
      try { ctx.current?.destroy?.(); } catch (e) { console.error(e); }
      root.querySelector('.screen')?.remove();
      ctx.name = name;
      ctx.current = make(ctx, params);
      root.prepend(ctx.current.el);
      ctx.current.relayout?.();
      ctx.current.enter?.();
    };
    if (!wipe || !ctx.current) { run(); return; }
    if (ctx.busy) { ctx.pending = [name, params, { wipe }]; return; }
    ctx.busy = true;
    ctx.speech.cancel();
    const wipeEl = document.createElement('div');
    wipeEl.className = 'wipe';
    const inks = ['teal', 'mustard', 'magenta', 'ink'];
    for (let i = 0; i < 8; i += 1) { const b = document.createElement('i'); b.className = `wipe-bar ${inks[i % 4]}`; wipeEl.append(b); }
    root.append(wipeEl);
    const bars = [...wipeEl.children];
    if (reduced()) {
      wipeEl.classList.add('fade');
      wipeEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, fill: 'forwards' }).finished.then(() => {
        run();
        return wipeEl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, fill: 'forwards' }).finished;
      }).catch(() => {}).finally(() => { wipeEl.remove(); ctx.busy = false; flushPending(); });
      return;
    }
    const ease = 'cubic-bezier(.7,0,.2,1)';
    const ins = bars.map((b, i) => b.animate([{ transform: 'translateY(105%)' }, { transform: 'translateY(0)' }], { duration: 520, delay: i * 50, easing: ease, fill: 'forwards' }));
    Promise.all(ins.map((a) => a.finished)).then(() => {
      run();
      const outs = bars.map((b, i) => b.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-105%)' }], { duration: 420, delay: i * 40, easing: ease, fill: 'forwards' }));
      return Promise.all(outs.map((a) => a.finished));
    }).catch((e) => { console.error(e); try { run(); } catch { /* ignore */ } }).finally(() => { wipeEl.remove(); ctx.busy = false; flushPending(); });
  };

  const onResize = () => { try { applyScale(); ctx.current?.relayout?.(); } catch (e) { console.error(e); } };
  window.addEventListener('resize', onResize);
  window.addEventListener('orientationchange', onResize);
  const flush = () => ctx.saver.flush();
  window.addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { flush(); ctx.current?.pause?.(); } else ctx.current?.resume?.(); });

  ctx.hasSave = () => hasProgress(ctx.session);
  /** Where Continue goes: back to exactly where she was. */
  ctx.resumeStory = () => {
    const st = ctx.session.story; const pos = st.pos;
    const first = PUZZLES.find((p) => !st.solved[p.id]);
    const target = (() => {
      switch (pos.screen) {
        case 'puzzle': return pos.puzzle ? ['puzzle', { id: pos.puzzle }] : null;
        case 'opening': case 'choice': return ['story', { ch: pos.ch, step: pos.step }];
        case 'press': return pos.puzzle && st.solved[pos.puzzle] ? ['press', { id: pos.puzzle }] : null;
        case 'rest': return ['rest', { ch: pos.ch }];
        case 'designer': return ['designer', { ch: pos.ch }];
        case 'hub': return ['shelf', {}];
        case 'studio': return ['studio', {}];
        default: return null;
      }
    })();
    if (target) { ctx.go(...target); return; }
    if (!first) { ctx.go('rest', { ch: 5 }); return; }
    ctx.go('story', { ch: first.ch, step: Math.max(0, stepOfPuzzle(first.id)) });
  };
  ctx.start = (screen = 'title', params = {}) => ctx.go(screen, params, { wipe: false });
  return ctx;
}
