import './game.css';
import { mountGame } from './play.js';

export function mount(root, api) {
  let dev = null;
  if (import.meta.env.DEV) {
    const params = new URLSearchParams(location.search);
    dev = params.get('band') || params.get('room');
  }
  return mountGame(root, { ...api, dev });
}
