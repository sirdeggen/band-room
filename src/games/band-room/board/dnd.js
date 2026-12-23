/**
 * One way to move pieces, in every puzzle: drag, or tap a piece and then tap a place.
 * Pieces are elements with `_piece = { id, from, slots(), ghost? }`; places are elements with
 * `_slot = { id }`. The kind views set those on every render; this module only listens (by
 * delegation, so rebuilding the board never loses a listener).
 *
 *  - A piece lifts on pointerdown+move (a ghost follows the finger) or on tap (it is "held").
 *  - Places that accept it glow. A drop goes to the nearest one within 56 px of the ghost.
 *  - `drop(piece, slotId)` makes the move and returns true; a piece that is refused hops back.
 *  - Dropping a placed piece on `data-tray` sends it back to the tray (`slotId === 'tray'`).
 */
const SNAP = 56;
const DRAG_AT = 7;

export function createDnd({ root, drop, sfx, reduced = () => false, onHeld = () => {} }) {
  let held = null; let press = null; let drag = null;

  const slotEls = (piece) => (piece?.slots?.() || []);
  const mid = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  const clearGlow = () => root.querySelectorAll('.slot-ok,.slot-near').forEach((e) => e.classList.remove('slot-ok', 'slot-near'));
  const glow = (piece) => { clearGlow(); for (const s of slotEls(piece)) s.el.classList.add('slot-ok'); };

  function setHeld(piece, el) {
    root.querySelectorAll('.is-held').forEach((e) => e.classList.remove('is-held'));
    held = piece ? { piece, el } : null;
    if (el) el.classList.add('is-held');
    if (piece) glow(piece); else clearGlow();
    onHeld(piece);
  }

  function nearest(piece, x, y) {
    let best = null; let bd = Infinity;
    for (const s of slotEls(piece)) {
      const r = s.el.getBoundingClientRect(); const m = mid(r);
      const inside = x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
      const d = inside ? 0 : Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
      const dm = Math.hypot(m.x - x, m.y - y);
      const score = d + dm * 0.001;
      if (score < bd) { bd = score; best = s; }
    }
    return bd <= SNAP ? best : null;
  }

  function land(piece, slotId, fromRect) {
    const placed = root.querySelector(`[data-piece][data-at="${slotId}"]`);
    if (!placed || reduced()) return;
    const r = placed.getBoundingClientRect();
    // the sound shape pops off the piece when it lands: a ghost of the same shape swells and fades (every sound makes a shape)
    const b = placed.cloneNode(true); b.removeAttribute('data-piece'); b.removeAttribute('data-at'); b.classList.add('sound-burst');
    Object.assign(b.style, { position: 'fixed', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, margin: '0', pointerEvents: 'none', zIndex: 79, transform: 'none' });
    document.body.append(b);
    b.animate([{ transform: 'scale(1)', opacity: 0.6 }, { transform: 'scale(1.9)', opacity: 0 }], { duration: 520, easing: 'ease-out' }).onfinish = () => b.remove();
    if (!fromRect) return;
    const dx = fromRect.left + fromRect.width / 2 - (r.left + r.width / 2); const dy = fromRect.top + fromRect.height / 2 - (r.top + r.height / 2);
    placed.animate([{ transform: `translate(${dx}px,${dy}px) scale(1.08)` }, { transform: 'translate(0,0) scale(1)' }], { duration: 140, easing: 'cubic-bezier(.3,1.4,.5,1)' });
  }

  function doDrop(piece, slotId, fromRect) {
    clearGlow();
    const ok = drop(piece, slotId);
    if (ok) { sfx.thock?.(typeof ok === 'number' ? ok : 0); land(piece, slotId, fromRect); }
    return ok;
  }

  function makeGhost(el, x, y) {
    const g = el.cloneNode(true);
    g.classList.add('ghost'); g.classList.remove('is-held');
    const r = el.getBoundingClientRect();
    Object.assign(g.style, { position: 'fixed', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, margin: '0', zIndex: 80, pointerEvents: 'none', transform: 'scale(1.08) rotate(4deg)', transition: 'none' });
    document.body.append(g);
    return { g, dx: x - (r.left + r.width / 2), dy: y - (r.top + r.height / 2), w: r.width, h: r.height };
  }

  const onDown = (e) => {
    if (e.button > 0 || press) return;
    const pe = e.target.closest?.('[data-piece]');
    press = { pe, piece: pe?._piece || null, x: e.clientX, y: e.clientY, id: e.pointerId, target: e.target };
    if (pe && pe._piece?.locked) press.piece = null;
    if (press.piece) { try { root.setPointerCapture(e.pointerId); } catch { /* fine */ } }
  };
  const onMove = (e) => {
    if (!press || e.pointerId !== press.id || !press.piece) return;
    if (!drag) {
      if (Math.hypot(e.clientX - press.x, e.clientY - press.y) < DRAG_AT) return;
      const piece = press.piece;
      const g = makeGhost(press.pe, press.x, press.y);
      drag = { piece, el: press.pe, ...g, from: press.pe.getBoundingClientRect() };
      setHeld(null);
      glow(piece);
      press.pe.classList.add('is-source');
      sfx.tick?.();
    }
    drag.g.style.left = `${e.clientX - drag.dx - drag.w / 2}px`; drag.g.style.top = `${e.clientY - drag.dy - drag.h / 2}px`;
    const cx = e.clientX - drag.dx; const cy = e.clientY - drag.dy;
    const n = nearest(drag.piece, cx, cy);
    root.querySelectorAll('.slot-near').forEach((x) => x.classList.remove('slot-near'));
    n?.el.classList.add('slot-near');
  };
  const hop = (d) => {
    const g = d.g; const r = d.from;
    if (reduced()) { g.remove(); return; }
    const a = g.animate([{ transform: 'scale(1.08) rotate(4deg)' }, { transform: `translate(${r.left - parseFloat(g.style.left)}px, ${r.top - parseFloat(g.style.top) - 24}px) scale(1.04)`, offset: 0.55 }, { transform: `translate(${r.left - parseFloat(g.style.left)}px, ${r.top - parseFloat(g.style.top)}px) scale(1)` }], { duration: 220, easing: 'ease-out', fill: 'forwards' });
    a.finished.then(() => g.remove(), () => g.remove());
    sfx.knock?.();
  };
  const finish = (e) => {
    if (!press || (e && e.pointerId !== press.id)) return;
    const pr = press; press = null;
    try { root.releasePointerCapture(pr.id); } catch { /* fine */ }
    if (drag) {
      const d = drag; drag = null;
      d.el.classList.remove('is-source');
      const cx = e.clientX - d.dx; const cy = e.clientY - d.dy;
      const n = nearest(d.piece, cx, cy);
      const gr = d.g.getBoundingClientRect();
      if (n) { d.g.remove(); if (!doDrop(d.piece, n.id, gr)) { clearGlow(); sfx.knock?.(); } return; }
      const overTray = document.elementsFromPoint(e.clientX, e.clientY).some((x) => x.hasAttribute?.('data-tray'));
      if (overTray && d.piece.from != null) { d.g.remove(); if (!doDrop(d.piece, 'tray', gr)) hop(d); return; }
      clearGlow(); hop(d);
      return;
    }
    // a tap
    const piece = pr.piece; const t = document.elementFromPoint(e.clientX, e.clientY) || pr.target;
    const slotEl = t?.closest?.('[data-slot]');
    if (piece) {
      if (held && held.piece.id === piece.id && held.el === pr.pe) { setHeld(null); return; }
      if (held && held.piece.from != null && piece.from == null && piece.id === held.piece.id) { // a tap on the same kind of piece in the tray puts the held one back
        const h = held; setHeld(null); if (doDrop(h.piece, 'tray', null)) return; setHeld(piece, pr.pe); return;
      }
      if (held && piece.from != null) { // tapped a placed piece while holding: put the held one there
        const slots = slotEls(held.piece); const hit = slots.find((s) => s.id === piece.from);
        if (hit) { const h = held; setHeld(null); doDrop(h.piece, piece.from, h.el.getBoundingClientRect()); return; }
      }
      setHeld(piece, pr.pe); sfx.tick?.(); return;
    }
    if (held && slotEl?._slot) {
      const slots = slotEls(held.piece); const hit = slots.find((s) => s.id === slotEl._slot.id);
      if (hit) { const h = held; setHeld(null); if (!doDrop(h.piece, hit.id, h.el.getBoundingClientRect())) sfx.knock?.(); return; }
      sfx.knock?.(); return;
    }
    if (held && t?.closest?.('[data-tray]')) {
      const h = held; setHeld(null);
      if (h.piece.from != null) doDrop(h.piece, 'tray', null);
      return;
    }
    if (held && !t?.closest?.('button,[data-keep-held]')) setHeld(null);
  };
  root.addEventListener('pointerdown', onDown);
  root.addEventListener('pointermove', onMove);
  root.addEventListener('pointerup', finish);
  root.addEventListener('pointercancel', (e) => { if (drag) { drag.g.remove(); drag.el.classList.remove('is-source'); drag = null; clearGlow(); } press = null; void e; });

  return {
    held: () => held?.piece || null,
    dragging: () => !!drag,
    release() { setHeld(null); },
    refresh() { if (held) { if (!held.el.isConnected) { held = null; clearGlow(); onHeld(null); } else glow(held.piece); } },
    destroy() { root.removeEventListener('pointerdown', onDown); root.removeEventListener('pointermove', onMove); root.removeEventListener('pointerup', finish); drag?.g.remove(); },
  };
}
