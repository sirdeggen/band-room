import { chrome } from './layout.js';

const R = (x, y, w, h) => ({ x, y, w, h });
export const SLEEVE = 72; export const SLEEVE_STEP = 54;

/**
 * The shelf on a phone on its side (the stage is 440 high): the three racks one under the other, each with its
 * button at the left and its sleeves leaning along a board; the chapter posters, Story and Studio in a column at the
 * right. Pure, so test/shelf-geom.test.js can check it at every phone shape.
 */
export function shelfCompact(view, { posters = 1 } = {}) {
  const c = chrome(view); const { left: L, top: T, right: Rt } = c;
  const sound = c.sound; const title = R(sound.x - 8 - 72, T, 72, 72); const about = R(title.x - 8 - 72 - 22, T, 72, 72);
  const line = R(L + 72 + 8, T, about.x - 8 - (L + 72 + 8), 72);
  const colW = 216; const colX = Rt - colW; const top = T + 72 + 12;
  const pw = (colW - 12) / 3; const ph = 66;
  const poster = (i) => R(colX + (i % 3) * (pw + 6), top + Math.floor(i / 3) * (ph + 8), pw, ph);
  const rows = Math.max(1, Math.ceil(posters / 3)); const sy = top + rows * (ph + 8) + 4;
  const story = R(colX, sy, colW, 68); const studio = R(colX, sy + 68 + 8, colW, 68);
  const maxX = colX - 14;
  const racks = [0, 1, 2].map((k) => {
    const y = top + k * 112; const plaque = R(L, y + 4, 124, 68);
    const x0 = L + 124 + 12; const fit = Math.max(1, Math.floor((maxX - x0 - SLEEVE) / SLEEVE_STEP) + 1);
    return { y, plaque, x0, fit, board: R(L, y + SLEEVE - 6, maxX - L, 22) };
  });
  return { home: c.home, sound, title, about, line, story, studio, poster, racks, maxX, colX, bottom: c.bottom };
}
