/** Tap sizes for an iPad, portrait and landscape, including the home-indicator inset. */

export const MIN_TAP = 84;
export const BAR = 84;

export const IPAD_VIEWS = [
  [1024, 768, { top: 0, right: 0, bottom: 0, left: 0 }],
  [768, 1024, { top: 0, right: 0, bottom: 0, left: 0 }],
  [1024, 768, { top: 24, right: 0, bottom: 21, left: 0 }],
  [768, 1024, { top: 47, right: 0, bottom: 34, left: 0 }],
  [744, 1133, { top: 24, right: 0, bottom: 20, left: 0 }],
  [1133, 744, { top: 24, right: 0, bottom: 20, left: 0 }],
  [1366, 1024, { top: 24, right: 0, bottom: 20, left: 0 }],
  [1024, 1366, { top: 24, right: 0, bottom: 20, left: 0 }],
];

/**
 * The pegboard is the whole game, so an 8-beat board keeps every hole a comfortable tap.
 * Landscape puts the picture buttons in a side rail. A 16-beat board is the same wood,
 * with narrower holes, and the rail buttons stay full size.
 */
export function pegBox(width, height, insets = {}, beats = 8) {
  const landscape = width > height;
  const padX = 16;
  const padY = 10;
  const gap = beats > 12 ? 4 : 6;
  const staff = height < 800 ? 68 : 84;
  const dock = MIN_TAP;
  const innerW = width - (insets.left || 0) - (insets.right || 0) - padX * 2 - (landscape ? dock + 12 : 0);
  const innerH = height - (insets.top || 0) - (insets.bottom || 0) - padY * 2 - BAR - staff - (landscape ? 8 : dock + 12);
  const cols = Math.max(1, beats);
  const rows = 6;
  const cellW = (innerW - gap * (cols - 1)) / cols;
  const cellH = (Math.max(0, innerH) - gap * (rows - 1)) / rows;
  return {
    peg: Math.min(cellW, cellH),
    cellW,
    cellH,
    dock,
    bar: BAR,
    landscape,
    staff,
  };
}

/** Five band cards. Landscape is one row. Portrait is two columns. */
export function bandBox(width, height, insets = {}, count = 5) {
  const landscape = width > height;
  const padX = 16;
  const padY = 10;
  const gap = 10;
  const innerW = width - (insets.left || 0) - (insets.right || 0) - padX * 2;
  const innerH = height - (insets.top || 0) - (insets.bottom || 0) - padY * 2 - BAR - 36;
  const cols = landscape ? count : 2;
  const rows = Math.ceil(count / cols);
  const cardW = (innerW - gap * (cols - 1)) / cols;
  const cardH = (innerH - gap * (rows - 1)) / rows;
  return { card: Math.min(cardW, cardH), cardW, cardH, cols, rows };
}
