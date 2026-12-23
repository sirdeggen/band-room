import { TILE, normalise } from './rules.js';

/**
 * Every change to a board is one of these pure functions (the board's drag and drop, the hint
 * ladder and the tests all use them). Each returns a new state, or null when the move cannot be
 * made: a tile too wide for its bar, a card that is not in the rack.
 */

const copy = (v) => JSON.parse(JSON.stringify(v));

export function tilesLeft(p, state, tile) {
  if (p.kind === 'dictate') return 99;
  const used = state.tiles.filter((t) => t === tile).length;
  return (p.rack?.[tile] ?? 0) - used;
}

/** Put a rhythm tile on a beat. Tiles it lands on go back to the tray. */
export function dropTile(p, state, tile, beat, from = null) {
  const w = TILE[tile]?.beats;
  if (!w || beat < 0 || beat >= 4 * p.bars || (beat % 4) + w > 4) return null;
  const s = copy(state);
  if (from !== null && from !== undefined) s.tiles[from] = null;
  for (let b = 0; b < s.tiles.length; b += 1) {
    const t = s.tiles[b];
    if (!t) continue;
    const tw = TILE[t].beats;
    if (b < beat + w && beat < b + tw) s.tiles[b] = null;
  }
  s.tiles[beat] = tile;
  if (p.kind === 'fill' && tilesLeft(p, s, tile) < 0) return null;
  return s;
}
export function liftTile(state, beat) { const s = copy(state); s.tiles[beat] = null; return s; }

export function setShift(p, state, who, shift) {
  const l = p.lanes.find((x) => x.who === who);
  if (!l || l.fixed) return null;
  const s = ((shift % p.cells) + p.cells) % p.cells;
  const snapped = Math.round(s / l.step) * l.step % p.cells;
  const out = copy(state);
  out.shifts[who] = snapped;
  return out;
}

/** The lane's shifts, kept inside a concert state when needed. */
export function setPitch(state, part, i, degree) {
  const s = copy(state);
  s[part][i] = degree;
  return s;
}
export function setChain(state, bar, i, degree) {
  const s = copy(state);
  s.bars[bar][i] = degree;
  return s;
}

/** Put a card in a place. If the rack of that card is empty, the card is taken from where it sat. */
export function dropCard(p, state, card, slot, from = null) {
  if (!p.cards[card] || slot < 0 || slot >= p.slots) return null;
  const s = copy(state);
  if (from !== null && from !== undefined) s.slots[from] = null;
  const old = s.slots[slot];
  s.slots[slot] = card;
  if (s.slots.filter((c) => c === card).length > p.cards[card].count) return null;
  return old === card ? s : s;
}

export function cardsLeft(p, state, card) {
  return p.cards[card].count - state.slots.filter((c) => c === card).length;
}

/** The same move in every kind: used by hints to place one piece of a stored solution. */
export function applyOp(p, state, op) {
  switch (op.type) {
    case 'tile': return dropTile(p, state, op.tile, op.beat);
    case 'shift': return setShift(p, state, op.who, op.shift);
    case 'callresp': return setPitch(state, op.part, op.i, op.p);
    case 'chain': return setChain(state, op.bar, op.i, op.p);
    case 'loop': { const s = copy(state); s.lane[op.i] = op.p; return s; }
    case 'contour': { const s = copy(state); s.mel[op.i] = op.p; return s; }
    case 'card': {
      const s = copy(state);
      s.slots[op.slot] = op.card;
      // a card that has run out leaves the wrong place it was sitting in
      let extra = s.slots.filter((c) => c === op.card).length - p.cards[op.card].count;
      for (let i = 0; extra > 0 && i < s.slots.length; i += 1) if (i !== op.slot && s.slots[i] === op.card) { s.slots[i] = null; extra -= 1; }
      return s;
    }
    default: return null;
  }
}

export const clean = (p, state) => normalise(p, state);
