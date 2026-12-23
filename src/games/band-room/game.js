import './game.css';
import { createApp } from './app.js';
import { mountScene } from './render/stage.js';
import { titleScreen } from './screens/title.js';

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
  ctx.screens = { title: titleScreen, scene: (c, p) => sceneOnly(c, p) };
  const [name, arg] = (dev || 'title').split(':');
  ctx.start(name, { id: arg });
  return { destroy() {} };
}
