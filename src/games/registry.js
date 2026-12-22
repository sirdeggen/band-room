import { meta } from './band-room/meta.js';

export const games = [
  { ...meta, load: () => import('./band-room/game.js') },
];
