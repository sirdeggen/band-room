import './game.css';
import { createApp } from './app.js';
import { titleScreen } from './screens/title.js';
import { storyScreen } from './screens/story.js';
import { puzzleScreen } from './screens/puzzle.js';
import { pressScreen } from './screens/press.js';
import { restScreen } from './screens/rest.js';
import { designerScreen } from './screens/designer.js';
import { shelfScreen } from './screens/shelf.js';
import { studioScreen } from './screens/studio.js';
import { confirmScreen, aboutScreen } from './screens/misc.js';
import { mountScene } from './render/stage.js';
import { installTestHook } from './testhook.js';

function sceneOnly(ctx, { id }) {
  const el = document.createElement('section'); el.className = 'screen';
  const host = document.createElement('div'); host.className = 'scene-host'; el.append(host);
  const sc = mountScene(host, id, () => ctx.view());
  return { el, destroy: () => sc.destroy(), relayout() {} };
}

export function mount(root, api) {
  let dev = null;
  if (import.meta.env.DEV) {
    const params = new URLSearchParams(location.search);
    dev = params.get('room');
  }
  const ctx = createApp(root, { ...api, dev });
  ctx.screens = { title: titleScreen, story: storyScreen, puzzle: puzzleScreen, press: pressScreen, rest: restScreen, designer: designerScreen, shelf: shelfScreen, studio: studioScreen, confirm: confirmScreen, about: aboutScreen, scene: sceneOnly };
  installTestHook(ctx, ctx.root);
  // a dev shortcut: ?room=puzzle:c3p8, ?room=story:2, ?room=rest:3 ...
  const [name, arg, arg2] = (dev || 'title').split(':');
  const params = { scene: { id: arg }, puzzle: { id: arg }, story: { ch: +arg || 1, step: +arg2 || 0 }, rest: { ch: +arg || 1 }, press: { id: arg }, designer: { ch: +arg || 1 } }[name] || {};
  if (import.meta.env.DEV && name === 'puzzle' && arg) { const q = new URLSearchParams(location.search).get('solved'); if (q) for (const id of q.split(',')) ctx.devSolve?.(id); }
  ctx.start(name, params);
  return { destroy() {} };
}
