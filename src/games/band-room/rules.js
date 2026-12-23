// Band Room's rules: one checker and one solver per kind of puzzle, written once and used by the
// game, the hint ladder and the tests. docs/verify-puzzles.mjs runs the same logic against the
// document. Every checker accepts any junk (an unfinished board, a bad save) and answers with
// a list of problems; an empty list means solved.
export const TILE = { ta: { beats: 1, hits: 1 }, titi: { beats: 1, hits: 2 }, rest: { beats: 1, hits: 0 }, taa: { beats: 2, hits: 1 } };
export const HOME = (d) => d === 0 || d === 5;
const pc = (d) => (d === 5 ? 0 : d);   // pitch class: both Cs are "C"

/* ---------- fill ---------- */
export function fillCells(tiles) { // tiles -> [{c,len}] hit events, cell = half beat
  const ev = []; let b = 0;
  for (const t of tiles) {
    if (t === 'ta') ev.push({ c: 2 * b, len: 2 });
    if (t === 'titi') { ev.push({ c: 2 * b, len: 1 }); ev.push({ c: 2 * b + 1, len: 1 }); }
    if (t === 'taa') ev.push({ c: 2 * b, len: 4 });
    b += TILE[t].beats;
  }
  return ev;
}
function starts(tiles) { const s = []; let b = 0; for (const t of tiles) { s.push([b, t]); b += TILE[t].beats; } return s; }
export function checkFill(p, tiles) {
  if (!Array.isArray(tiles) || tiles.some((t) => !TILE[t])) return ['shape'];
  const bad = []; const beats = 4 * p.bars; const st = starts(tiles);
  if (tiles.reduce((a, t) => a + TILE[t].beats, 0) !== beats) bad.push('fillBar');
  const used = {}; tiles.forEach((t) => { used[t] = (used[t] || 0) + 1; });
  for (const [t, n] of Object.entries(used)) if (n > (p.rack?.[t] ?? 99)) bad.push('rack:' + t);
  for (const r of p.rules || []) bad.push(...fillRule(p, r, st, tiles));
  return bad;
}
// One rule on a (possibly unfinished) bar: st is [[beat, tile]], tiles the placed tiles in order.
export function fillRule(p, r, st, tiles) {
  const bad = []; const used = {}; tiles.forEach((t) => { used[t] = (used[t] || 0) + 1; });
  if (r.r === 'at') { const f = st.find(([b]) => b === r.beat); const ok = f && (r.tile === 'hit' ? f[1] !== 'rest' : f[1] === r.tile); if (!ok) bad.push(`at${r.beat}:${r.tile}`); }
  if (r.r === 'count') { const n = used[r.tile] || 0; if (n < (r.min ?? 0) || n > (r.max ?? 99)) bad.push('count:' + r.tile); }
  if (r.r === 'taaOnStrong') { if (st.some(([b, t]) => t === 'taa' && b % 2 === 1)) bad.push('taaOnStrong'); }
  if (r.r === 'perBar') { for (let k = 0; k < p.bars; k++) { const n = st.filter(([b, t]) => t === r.tile && b >= 4 * k && b < 4 * k + 4).length; if (n !== r.n) bad.push('perBar:' + r.tile); } }
  if (r.r === 'noAdjacent') { for (let i = 1; i < tiles.length; i++) if (tiles[i] === r.tile && tiles[i - 1] === r.tile) bad.push('noAdjacent'); }
  if (r.r === 'last') { const f = st.find(([b, t]) => b + TILE[t].beats === 4 * p.bars); if (!f || f[1] !== r.tile) bad.push('last:' + r.tile); }
  if (r.r === 'hits') { const n = tiles.reduce((a, t) => a + TILE[t].hits, 0); if (n !== r.n) bad.push('hits'); }
  if (r.r === 'echo' || r.r === 'notEcho') { const a = []; const b2 = []; st.forEach(([b, t]) => (b < 4 ? a : b2).push(t)); if ((a.join() === b2.join()) !== (r.r === 'echo')) bad.push(r.r); }
  if (r.r === 'barStarts') { for (let k = 0; k < p.bars; k++) { if (!st.find(([b]) => b === 4 * k)) bad.push('barStarts'); } }
  return bad;
}
export function solveFill(p) {
  const out = []; const beats = 4 * p.bars; const rack = { ...p.rack };
  (function go(seq, b) {
    if (b === beats) { if (!checkFill(p, seq).length) out.push([...seq]); return; }
    for (const t of Object.keys(TILE)) {
      if (!(rack[t] > 0) || b + TILE[t].beats > beats) continue;
      rack[t]--; seq.push(t); go(seq, b + TILE[t].beats); seq.pop(); rack[t]++;
    }
  })([], 0);
  return out;
}

/* ---------- layer ---------- */
export function layerHits(p, shifts) {
  const N = p.cells; const by = {};
  for (const l of p.lanes) { const s = l.fixed ? 0 : (shifts[l.who] ?? 0); by[l.who] = l.stamp.map((c) => (c + s) % N); }
  return by;
}
export function checkLayer(p, shifts) {
  if (!shifts || typeof shifts !== 'object') return ['shape'];
  const bad = []; const N = p.cells; const by = layerHits(p, shifts);
  for (const l of p.lanes) if (!l.fixed) { const s = shifts[l.who]; if (!Number.isInteger(s) || s < 0 || s >= N || s % l.step) bad.push('shift:' + l.who); }
  const tut = new Set((p.rules.find((r) => r.r === 'tutti') || { cells: [] }).cells);
  const free = new Set((p.rules.find((r) => r.r === 'keepFree') || { cells: [] }).cells);
  const count = Array(N).fill(0); const who = Array.from({ length: N }, () => []);
  for (const l of p.lanes) for (const c of new Set(by[l.who])) { count[c]++; who[c].push(l.who); }
  for (let c = 0; c < N; c++) {
    if (tut.has(c)) { if (count[c] !== p.lanes.length) bad.push('tutti@' + c); }
    else if (count[c] > 1) bad.push(`clash@${c}:${who[c].join('+')}`);
    if (free.has(c) && count[c] > 0) bad.push('free@' + c);
  }
  return bad;
}
export function solveLayer(p) {
  const mov = p.lanes.filter((l) => !l.fixed); const out = [];
  (function go(i, sh) {
    if (i === mov.length) { if (!checkLayer(p, sh).length) out.push({ ...sh }); return; }
    const l = mov[i];
    for (let s = 0; s < p.cells; s += l.step) { sh[l.who] = s; go(i + 1, sh); }
  })(0, {});
  return out;
}

/* ---------- phrases (callresp, chain, contour) ---------- */
const okDeg = (d) => d === null || (Number.isInteger(d) && d >= 0 && d <= 5);
const okPhrase = (a) => Array.isArray(a) && a.length === 4 && a.every(okDeg);
const notes = (ph) => ph.filter((d) => d != null);
const lastNote = (ph) => notes(ph).at(-1);
export function checkCallResp(p, s) {
  const bad = []; const { call, answer } = s || {}; const ok = okPhrase;
  if (!ok(call) || !ok(answer)) return ['shape'];
  if (p.call) p.call.forEach((d, i) => { if (d !== undefined && d !== 'free' && call[i] !== d) bad.push('callGiven'); });
  for (const r of p.rules) {
    if (r.r === 'sameRhythm') { if (call.some((d, i) => (d == null) !== (answer[i] == null))) bad.push('sameRhythm'); }
    if (r.r === 'minNotes') { if (notes(r.who === 'call' ? call : answer).length < r.n) bad.push('minNotes:' + r.who); }
    if (r.r === 'endsOn') { const ph = r.who === 'call' ? call : answer; const l = lastNote(ph); if (l == null || !r.degrees.includes(l)) bad.push('endsOn:' + r.who); }
    if (r.r === 'notHome') { const l = lastNote(call); if (l == null || HOME(l)) bad.push('notHome:call'); }
    if (r.r === 'rises') { const n = notes(call); if (!(n.length > 1 && n.at(-1) > n[0])) bad.push('rises'); }
    if (r.r === 'falls') { const n = notes(answer); if (!(n.length > 1 && n.at(-1) < n[0])) bad.push('falls'); }
    if (r.r === 'differs') { let k = 0; call.forEach((d, i) => { if (d != null && answer[i] != null && d !== answer[i]) k++; }); if (k < r.min) bad.push('differs'); }
    if (r.r === 'startsOn') { const n = notes(answer); if (n[0] !== lastNote(call)) bad.push('startsOnCallEnd'); }
  }
  return bad;
}
function phrases(restsOk = true) { const out = []; const v = restsOk ? [null, 0, 1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5]; for (const a of v) for (const b of v) for (const c of v) for (const d of v) out.push([a, b, c, d]); return out; }
export function solveCallResp(p, limit = 1e9) {
  const out = []; const all = phrases();
  const calls = p.call ? all.filter((c) => p.call.every((d, i) => d === 'free' || c[i] === d)) : all;
  for (const call of calls) for (const answer of all) { if (!checkCallResp(p, { call, answer }).length) { out.push({ call, answer }); if (out.length >= limit) return out; } }
  return out;
}
export function checkChain(p, s) {
  const bad = []; const bars = s?.bars;
  if (!Array.isArray(bars) || bars.length !== p.bars.length || !bars.every(okPhrase)) return ['shape'];
  p.bars.forEach((b, i) => { if (b) b.forEach((d, j) => { if (bars[i][j] !== d) bad.push('given:' + i); }); });
  for (const r of p.rules) {
    if (r.r === 'link') for (let i = 1; i < bars.length; i++) { if (bars[i][0] == null || bars[i][0] !== lastNote(bars[i - 1])) bad.push('link@' + i); }
    if (r.r === 'minNotes') bars.forEach((b, i) => { if (notes(b).length < r.n) bad.push('minNotes@' + i); });
    if (r.r === 'endsOn') { const l = lastNote(bars.at(-1)); if (l == null || !r.degrees.includes(l)) bad.push('endsOn'); }
    if (r.r === 'allDifferent') { const k = new Set(bars.map((b) => b.join())); if (k.size !== bars.length) bad.push('allDifferent'); }
    if (r.r === 'barFalls') { const n = notes(bars[r.bar]); if (!(n.length > 1 && n.at(-1) < n[0])) bad.push('barFalls'); }
    if (r.r === 'barRises') { const n = notes(bars[r.bar]); if (!(n.length > 1 && n.at(-1) > n[0])) bad.push('barRises'); }
    if (r.r === 'noRepeatNote') bars.forEach((b, i) => { const n = notes(b); for (let j = 1; j < n.length; j++) if (n[j] === n[j - 1]) bad.push('noRepeatNote@' + i); });
  }
  return bad;
}
export function solveChain(p, limit = 1e9) {
  const out = []; const v = [null, 0, 1, 2, 3, 4, 5];
  const barOk = (b, i) => { const one = { ...p, bars: [b] }; return !checkChain({ ...one, rules: p.rules.filter((r) => ['minNotes', 'noRepeatNote'].includes(r.r)) }, { bars: [b] }).length && !p.rules.some((r) => (r.r === 'barFalls' && r.bar === i && !(notes(b).length > 1 && notes(b).at(-1) < notes(b)[0])) || (r.r === 'barRises' && r.bar === i && !(notes(b).length > 1 && notes(b).at(-1) > notes(b)[0]))); };
  const cands = (i, first) => { const o = []; for (const b of v) for (const c of v) for (const d of v) { const bar = [first, b, c, d]; if (barOk(bar, i)) o.push(bar); } return o; };
  const rec = (i, acc) => {
    if (out.length >= limit) return;
    if (i === p.bars.length) { if (!checkChain(p, { bars: acc }).length) out.push(acc.map((b) => [...b])); return; }
    if (p.bars[i]) { rec(i + 1, [...acc, p.bars[i]]); return; }
    for (const bar of cands(i, lastNote(acc[i - 1]))) rec(i + 1, [...acc, bar]);
  };
  rec(0, []);
  return out;
}

/* ---------- loop ---------- */
export function loopFeasiblePeriods(p) {
  const out = [];
  for (let per = 2; per <= p.n / 2; per++) {
    if (p.n % per) continue;
    let ok = true; const seen = {};
    for (const [i, d] of Object.entries(p.known)) { const k = i % per; if (seen[k] != null && seen[k] !== d) ok = false; seen[k] = d; }
    if (ok) out.push(per);
  }
  return out;
}
export function checkLoop(p, lane) {
  const bad = [];
  if (!Array.isArray(lane) || lane.length !== p.n || lane.some((d) => !Number.isInteger(d) || d < 0 || d > 5)) return ['shape'];
  for (const [i, d] of Object.entries(p.known)) if (lane[i] !== d) bad.push('known@' + i);
  const periods = (p.period === 'hidden' ? loopFeasiblePeriods({ ...p, known: {} }) : [p.period]);
  const good = periods.filter((per) => lane.every((d, i) => d === lane[i % per]));
  if (!good.length) bad.push('repeats');
  return bad;
}
export function solveLoop(p) {
  const pers = p.period === 'hidden' ? [2, 3, 4, 6].filter((x) => p.n % x === 0) : [p.period];
  const sols = new Set();
  for (const per of pers) {
    const cell = Array(per).fill(null); let okk = true;
    for (const [i, d] of Object.entries(p.known)) { const k = i % per; if (cell[k] != null && cell[k] !== d) okk = false; cell[k] = d; }
    if (!okk) continue;
    const frees = cell.map((d, k) => (d == null ? k : -1)).filter((k) => k >= 0);
    const rec = (j) => { if (j === frees.length) { sols.add(JSON.stringify(Array.from({ length: p.n }, (_, i) => cell[i % per]))); return; } for (let d = 0; d <= 5; d++) { cell[frees[j]] = d; rec(j + 1); } cell[frees[j]] = null; };
    rec(0);
  }
  return [...sols].map((s) => JSON.parse(s));
}

/* ---------- contour ---------- */
export function checkContour(p, mel) {
  const bad = [];
  if (!Array.isArray(mel) || mel.length !== p.under.length || mel.some((d) => !Number.isInteger(d) || d < 0 || d > 5)) return ['shape'];
  for (const r of p.rules) {
    if (r.r === 'shape') { for (let i = 1; i < mel.length; i++) { const m = mel[i] > mel[i - 1] ? 'U' : mel[i] < mel[i - 1] ? 'D' : 'S'; if (m !== r.moves[i - 1]) { bad.push('shape@' + i); break; } } }
    if (r.r === 'endsOn') { if (!r.degrees.includes(mel.at(-1))) bad.push('endsOn'); }
    if (r.r === 'apart') { mel.forEach((d, i) => { if (pc(d) === pc(p.under[i])) bad.push('apart@' + i); }); }
    if (r.r === 'peakAt') { const mx = Math.max(...mel); if (mel.indexOf(mx) !== r.slot || mel.lastIndexOf(mx) !== r.slot) bad.push('peakAt'); }
  }
  return bad;
}
export function solveContour(p, limit = 1e9) {
  const out = []; const n = p.under.length;
  (function go(m) { if (out.length >= limit) return; if (m.length === n) { if (!checkContour(p, m).length) out.push([...m]); return; } for (let d = 0; d <= 5; d++) { m.push(d); go(m); m.pop(); } })([]);
  return out;
}

/* ---------- dictate ---------- */
export function soundOf(tiles) { return JSON.stringify(fillCells(tiles).map((e) => [e.c, e.len])); } // what the ear gets
export function checkDictate(p, tiles) { if (!Array.isArray(tiles) || tiles.some((t) => !TILE[t])) return ['shape']; const bad = []; if (tiles.reduce((a, t) => a + TILE[t].beats, 0) !== 4 * p.bars) bad.push('fillBar'); if (soundOf(tiles) !== soundOf(p.target)) bad.push('sound'); return bad; }
export function solveDictate(p) {
  const out = []; const beats = 4 * p.bars;
  (function go(seq, b) { if (b === beats) { if (!checkDictate(p, seq).length) out.push([...seq]); return; } for (const t of Object.keys(TILE)) { if (b + TILE[t].beats > beats) continue; seq.push(t); go(seq, b + TILE[t].beats); seq.pop(); } })([], 0);
  return out;
}

/* ---------- form ---------- */
export function checkForm(p, slots) {
  const bad = []; const loud = (id) => !!p.cards[id]?.loud; const quiet = (id) => !!p.cards[id]?.quiet;
  if (!Array.isArray(slots) || slots.length !== p.slots) return ['shape'];
  if (slots.some((c) => c == null || !p.cards[c])) return ['empty'];
  const cnt = {}; slots.forEach((c) => { cnt[c] = (cnt[c] || 0) + 1; });
  for (const [id, c] of Object.entries(p.cards)) { if ((cnt[id] || 0) !== c.count) bad.push('count:' + id); }
  for (const r of p.rules) {
    if (r.r === 'first') { if (!r.cards.includes(slots[0])) bad.push('first'); }
    if (r.r === 'last') { if (!r.cards.includes(slots.at(-1))) bad.push('last'); }
    if (r.r === 'notFirstLast') { if (r.cards.includes(slots[0]) || r.cards.includes(slots.at(-1))) bad.push('notFirstLast'); }
    if (r.r === 'noSameNeighbour') for (let i = 1; i < slots.length; i++) if (slots[i] === slots[i - 1]) bad.push('sameNeighbour');
    if (r.r === 'noTwoLoud') for (let i = 1; i < slots.length; i++) if (loud(slots[i]) && loud(slots[i - 1])) bad.push('twoLoud');
    if (r.r === 'noTwoQuiet') for (let i = 1; i < slots.length; i++) if (quiet(slots[i]) && quiet(slots[i - 1])) bad.push('twoQuiet');
    if (r.r === 'before') { const a = slots.indexOf(r.a); const b = slots.lastIndexOf(r.b); if (!(a >= 0 && b >= 0 && a < b)) bad.push(`before:${r.a}<${r.b}`); }
    if (r.r === 'follows') { const ok = slots.every((c, i) => c !== r.card || (i > 0 && r.after.includes(slots[i - 1]))); if (!ok) bad.push('follows:' + r.card); }
    if (r.r === 'notAdjacent') { for (let i = 1; i < slots.length; i++) if ((slots[i] === r.a && slots[i - 1] === r.b) || (slots[i] === r.b && slots[i - 1] === r.a)) bad.push('notAdjacent'); }
    if (r.r === 'between') { const ok = slots.every((c, i) => c !== r.card || (i > 0 && i < slots.length - 1 && r.sides.includes(slots[i - 1]) && r.sides.includes(slots[i + 1]))); if (!ok) bad.push('between:' + r.card); }
  }
  return bad;
}
export function solveForm(p) {
  const ids = Object.keys(p.cards); const cnt = Object.fromEntries(ids.map((i) => [i, p.cards[i].count])); const out = [];
  (function go(seq) { if (seq.length === p.slots) { if (!checkForm(p, seq).length) out.push([...seq]); return; } for (const id of ids) { if (cnt[id] > 0) { cnt[id]--; seq.push(id); go(seq); seq.pop(); cnt[id]++; } } })([]);
  return out;
}

/* ---------- dispatcher ---------- */
function checkRaw(p, sol) {
  switch (p.kind) {
    case 'fill': return checkFill(p, sol);
    case 'layer': return checkLayer(p, sol);
    case 'callresp': return checkCallResp(p, sol);
    case 'chain': return checkChain(p, { bars: sol });
    case 'loop': return checkLoop(p, sol);
    case 'contour': return checkContour(p, sol);
    case 'dictate': return checkDictate(p, sol);
    case 'form': return checkForm(p, sol);
    case 'concert': return [...checkLayer(p.layer, sol.layer).map((x) => 'layer:' + x), ...checkForm(p.form, sol.form).map((x) => 'form:' + x)];
    default: return ['unknown kind'];
  }
}
export function solveAll(p, limit = 5e5) {
  switch (p.kind) {
    case 'fill': return solveFill(p);
    case 'layer': return solveLayer(p);
    case 'callresp': return solveCallResp(p, limit);
    case 'chain': return solveChain(p, limit);
    case 'loop': return solveLoop(p);
    case 'contour': return solveContour(p, limit);
    case 'dictate': return solveDictate(p);
    case 'form': return solveForm(p);
    case 'concert': { const a = solveLayer(p.layer); const b = solveForm(p.form); return { layer: a, form: b, count: a.length * b.length }; }
  }
}
export function naiveFails(p) { // "everyone at once": the lazy first guess must not pass
  switch (p.kind) {
    case 'layer': return checkLayer(p, Object.fromEntries(p.lanes.filter((l) => !l.fixed).map((l) => [l.who, 0]))).length > 0;
    case 'concert': return checkLayer(p.layer, Object.fromEntries(p.layer.lanes.filter((l) => !l.fixed).map((l) => [l.who, 0]))).length > 0;
    default: return true;
  }
}

/** The dispatcher. Never throws: anything unexpected counts as "not solved". */
export function check(p, sol) {
  try { return checkRaw(p, sol); } catch { return ['error']; }
}

/* ======================= board state (what is saved and drawn) ======================= */
// fill, dictate {tiles:[beat -> tile that starts there, or null]}   layer {shifts:{who:int}}
// callresp {call:[4],answer:[4]}   chain {bars:[[4]x4], open}   loop {lane:[n]}   contour {mel:[n]}
// form {slots:[n]}   concert {stage, layer:{shifts}, form:{slots}}.  null is an empty place.

const arr = (n, v = null) => Array.from({ length: n }, () => v);
const deg = (d) => (Number.isInteger(d) && d >= 0 && d <= 5 ? d : null);
const movable = (p) => p.lanes.filter((l) => !l.fixed);

/** Which beats a set of placed tiles covers, or null when a tile does not fit. */
function coverage(p, tiles, rackLimit) {
  const n = 4 * p.bars; const out = arr(n, null); const used = {}; const clean = arr(n, null);
  for (let b = 0; b < n; b += 1) {
    const t = tiles[b];
    if (!TILE[t]) continue;
    const w = TILE[t].beats;
    if (b % 4 + w > 4) continue;
    if (out.slice(b, b + w).some((x) => x !== null)) continue;
    if (rackLimit && (used[t] || 0) >= (p.rack?.[t] ?? 0)) continue;
    used[t] = (used[t] || 0) + 1;
    for (let k = 0; k < w; k += 1) out[b + k] = b;
    clean[b] = t;
  }
  return { cover: out, tiles: clean };
}

/** Tiles in time order as [[beat, tile]]. */
export function placedTiles(tiles) { const o = []; tiles.forEach((t, b) => { if (t) o.push([b, t]); }); return o; }

export function emptyState(p) {
  switch (p.kind) {
    case 'fill': case 'dictate': return { tiles: arr(4 * p.bars) };
    case 'layer': return { shifts: { ...p.start } };
    case 'callresp': return { call: p.call.map((d) => (d === 'free' ? null : d)), answer: arr(4) };
    case 'chain': return { bars: p.bars.map((b) => (b ? [...b] : arr(4))), open: 1 };
    case 'loop': return { lane: Array.from({ length: p.n }, (_, i) => (p.known[i] ?? null)) };
    case 'contour': return { mel: arr(p.under.length) };
    case 'form': return { slots: arr(p.slots) };
    case 'concert': return { stage: 1, layer: { shifts: { ...p.layer.start } }, form: { slots: arr(p.form.slots) } };
    default: return {};
  }
}

/** A stored solution written as board state (used by hints, tests and "Make it again"). */
export function solutionState(p, sol = p.solution) {
  const s = emptyState(p);
  switch (p.kind) {
    case 'fill': case 'dictate': { let b = 0; for (const t of sol) { s.tiles[b] = t; b += TILE[t].beats; } return s; }
    case 'layer': return { shifts: { ...sol } };
    case 'callresp': return { call: [...sol.call], answer: [...sol.answer] };
    case 'chain': return { bars: sol.map((b) => [...b]), open: 1 };
    case 'loop': return { lane: [...sol] };
    case 'contour': return { mel: [...sol] };
    case 'form': return { slots: [...sol] };
    case 'concert': return { stage: 1, layer: { shifts: { ...sol.layer } }, form: { slots: [...sol.form] } };
    default: return s;
  }
}

/** The board as the plain solution shape `check` takes, or null while it has holes. */
export function stateSolution(p, s) {
  switch (p.kind) {
    case 'fill': case 'dictate': {
      const { cover } = coverage(p, s.tiles, false);
      return cover.every((x) => x !== null) ? placedTiles(s.tiles).map(([, t]) => t) : null;
    }
    case 'layer': return s.shifts;
    case 'callresp': return { call: s.call, answer: s.answer };
    case 'chain': return s.bars;
    case 'loop': return s.lane;
    case 'contour': return s.mel;
    case 'form': return s.slots;
    case 'concert': return { layer: s.layer.shifts, form: s.form.slots };
    default: return null;
  }
}

/** Turn anything (a bad save, a half-made board) into a state the game can draw. */
export function normalise(p, raw) {
  const base = emptyState(p);
  const o = raw && typeof raw === 'object' ? raw : {};
  switch (p.kind) {
    case 'fill': case 'dictate': {
      if (!Array.isArray(o.tiles) || o.tiles.length !== 4 * p.bars) return base;
      return { tiles: coverage(p, o.tiles, p.kind === 'fill').tiles };
    }
    case 'layer': {
      const shifts = { ...p.start };
      for (const l of movable(p)) { const v = o.shifts?.[l.who]; if (Number.isInteger(v) && v >= 0 && v < p.cells && v % l.step === 0) shifts[l.who] = v; }
      return { shifts };
    }
    case 'callresp': {
      const fix = (a, given) => arr(4).map((_, i) => (given && given[i] !== 'free' ? given[i] : deg(a?.[i])));
      return { call: fix(o.call, p.call), answer: fix(o.answer) };
    }
    case 'chain': {
      const bars = p.bars.map((b, i) => (b ? [...b] : arr(4).map((_, j) => deg(o.bars?.[i]?.[j]))));
      const open = Number.isInteger(o.open) && o.open >= 0 && o.open < bars.length ? o.open : 1;
      return { bars, open };
    }
    case 'loop': return { lane: base.lane.map((v, i) => (p.known[i] != null ? p.known[i] : deg(o.lane?.[i]))) };
    case 'contour': return { mel: base.mel.map((_, i) => deg(o.mel?.[i])) };
    case 'form': return { slots: normForm(p, o.slots) };
    case 'concert': {
      const lay = normalise({ ...p.layer, kind: 'layer' }, o.layer);
      const frm = { slots: normForm(p.form, o.form?.slots) };
      return { stage: o.stage === 2 ? 2 : 1, layer: lay, form: frm };
    }
    default: return base;
  }
}
function normForm(p, slots) {
  const used = {}; const out = arr(p.slots);
  if (!Array.isArray(slots)) return out;
  for (let i = 0; i < p.slots; i += 1) { const c = slots[i]; if (p.cards[c] && (used[c] || 0) < p.cards[c].count) { used[c] = (used[c] || 0) + 1; out[i] = c; } }
  return out;
}

export function checkState(p, s) {
  const sol = stateSolution(p, s);
  if (sol === null) return ['incomplete'];
  return check(p, sol);
}
export const isSolved = (p, s) => checkState(p, s).length === 0;

/** How many pieces she has put on the board right now. */
export function placedCount(p, s) {
  const n = (a) => a.filter((x) => x != null).length;
  switch (p.kind) {
    case 'fill': case 'dictate': return n(s.tiles);
    case 'layer': return movable(p).filter((l) => s.shifts[l.who] !== p.start[l.who]).length;
    case 'callresp': return n(s.call) - n(p.call.filter((d) => d !== 'free')) + n(s.answer);
    case 'chain': return s.bars.reduce((a, b, i) => a + (p.bars[i] ? 0 : n(b)), 0);
    case 'loop': return n(s.lane) - Object.keys(p.known).length;
    case 'contour': return n(s.mel);
    case 'form': return n(s.slots);
    case 'concert': return placedCount({ ...p.layer, kind: 'layer' }, s.layer) + n(s.form.slots);
    default: return 0;
  }
}

/** Every rule seen alone, for wish cards: [{ met }] aligned with `wishCards`. */
function groupMet(bad) { return bad.length === 0; }

/** The wish cards of a puzzle (or of a concert stage): { id, text, icon }. */
export function wishCards(p, stage = 1) {
  const T = CARD_TEXT[p.id];
  const list = p.kind === 'concert' ? T[stage - 1] : T;
  return list.map((text, i) => ({ id: `${p.id}:${stage}:${i}`, text }));
}

const CARD_TEXT = {
  c1p1: ['Fill four beats'],
  c1p2: ['Fill four beats', 'Last beat is ta'],
  c1p3: ['Fill four beats', 'Play on beat 1', 'Play on beat 4'],
  c1p4: ['Fill both bars', 'One ta-a in each bar', 'End on ta-a', 'Ta-a starts on 1 or 3'],
  c2p5: ['No tangles'],
  c2p6: ['No tangles'],
  c2p7: ['No tangles', 'All meet on the star'],
  c3p8: ['Same rhythm as Mia', 'End on C', 'Change two notes'],
  c3p9: ['Question ends higher', 'Question stops before home', 'Answer ends lower', 'Answer ends on C', 'Same rhythm both', 'Three notes or more'],
  c3p10: ['Turns start where last ended', 'Three notes in each turn', 'No note twice running', 'No two turns the same', 'Turn three ends lower', 'End on C'],
  c4p11: ['Every carriage the same'],
  c4p12: ['Every carriage the same'],
  c4p13: ['Follow the shape', 'Highest is note four', 'Never the tram\'s note', 'End on C'],
  c5p14: ['Sounds like the hum'],
  c5p15: ['Fill every place', 'Start with a verse', 'End on a chorus', 'No part twice running', 'Bridge between choruses'],
  c5p16: [['No tangles', 'All meet on the star', 'Keep the last beat free'], ['Fill every place', 'Start quietly', 'End with Everybody', 'Never loud then loud', 'Never quiet then quiet', 'Luke\'s break before Daddy\'s walk', 'Never the same twice running']],
};

/** [true|false] per wish card, in the order of `wishCards`. The puzzle is solved when all are true. */
export function cardStates(p, s, stage = 1) {
  try { return cardStatesRaw(p, s, stage); } catch { return wishCards(p, stage).map(() => false); }
}
function cardStatesRaw(p, s, stage) {
  const only = (rule) => ({ ...p, rules: [rule] });
  switch (p.kind) {
    case 'fill': case 'dictate': {
      if (p.kind === 'dictate') return [checkDictate(p, stateSolution(p, s) || ['x'].slice(1)).length === 0 && stateSolution(p, s) !== null];
      const { cover } = coverage(p, s.tiles, false); const st = placedTiles(s.tiles); const seq = st.map(([, t]) => t);
      const full = cover.every((x) => x !== null);
      // a rule with nothing to look at is not "met": the card fills only once the board has something it speaks about
      const started = (r) => ({ taaOnStrong: seq.includes('taa'), noAdjacent: seq.filter((t) => t === r.tile).length >= 2, echo: st.some(([b]) => b < 4) && st.some(([b]) => b >= 4), notEcho: st.some(([b]) => b < 4) && st.some(([b]) => b >= 4) }[r.r] ?? st.length > 0);
      return [full, ...p.rules.map((r) => started(r) && fillRule(p, r, st, seq).length === 0)];
    }
    case 'layer': return layerCards(p, s.shifts);
    case 'callresp': {
      const call = s.call; const answer = s.answer; const bad = (r) => checkCallResp(only(r), { call, answer }).length === 0;
      const R = (name, who) => p.rules.find((r) => r.r === name && (!who || r.who === who));
      const nonEmpty = notes(call).length > 0;
      const out = [];
      if (p.id === 'c3p8') return [bad(R('sameRhythm')) && notes(answer).length > 0, bad(R('endsOn')), bad(R('differs'))];
      return [bad(R('rises')) && nonEmpty, bad(R('notHome')) && nonEmpty, bad(R('falls')), bad(R('endsOn')), bad(R('sameRhythm')) && nonEmpty && notes(answer).length > 0, bad(R('minNotes', 'call')) && bad(R('minNotes', 'answer'))].concat(out);
    }
    case 'chain': {
      const bars = s.bars; const ok = (r) => checkChain({ ...p, rules: [r] }, { bars }).length === 0;
      const R = (n) => p.rules.find((r) => r.r === n);
      const filled = bars.every((b) => notes(b).length > 0);
      return [ok(R('link')) && filled, ok(R('minNotes')) && filled, ok(R('noRepeatNote')) && filled, ok(R('allDifferent')) && filled, ok(R('barFalls')), ok(R('endsOn'))];
    }
    case 'loop': {
      const lane = s.lane; if (lane.some((d) => d == null)) return [false];
      return [check(p, lane).length === 0];
    }
    case 'contour': {
      const mel = s.mel; const full = mel.every((d) => d != null);
      const ok = (r) => full && checkContour({ ...p, rules: [r] }, mel).length === 0;
      const R = (n) => p.rules.find((r) => r.r === n);
      return [ok(R('shape')), ok(R('peakAt')), ok(R('apart')), ok(R('endsOn'))];
    }
    case 'form': return formCards(p, s.slots, true);
    case 'concert': return stage === 2 ? formCards(p.form, s.form.slots, true) : layerCards({ ...p.layer, kind: 'layer' }, s.layer.shifts);
    default: return [];
  }
}
function layerCards(p, shifts) {
  const sh = shifts || {};
  const tut = p.rules.find((r) => r.r === 'tutti'); const free = p.rules.find((r) => r.r === 'keepFree');
  const bad = checkLayer(p, sh);
  const out = [!bad.some((b) => b.startsWith('clash') || b.startsWith('shift'))];
  if (tut) out.push(!bad.some((b) => b.startsWith('tutti')));
  if (free) out.push(!bad.some((b) => b.startsWith('free')));
  return out;
}
function formCards(p, slots, _) {
  const full = slots.every((c) => c != null);
  const has = (r) => full && checkForm({ ...p, rules: [r] }, slots).length === 0;
  const out = [full];
  for (const r of p.rules) out.push(has(r));
  return out;
}

/** Which cells of a layer board tangle: { cell: [who, who] }. */
export function tangles(p, shifts) {
  const by = layerHits(p, shifts); const tut = new Set((p.rules.find((r) => r.r === 'tutti') || { cells: [] }).cells);
  const cells = {};
  for (const l of p.lanes) for (const c of new Set(by[l.who])) (cells[c] ||= []).push(l.who);
  const out = {};
  for (const [c, who] of Object.entries(cells)) if (who.length > 1 && !tut.has(+c)) out[c] = who;
  return out;
}
