// Reference rules and solvers for Band Room puzzles. Reads the machine block in docs/DESIGN.md.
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
  const bad = []; const beats = 4 * p.bars; const st = starts(tiles);
  if (tiles.reduce((a, t) => a + TILE[t].beats, 0) !== beats) bad.push('fillBar');
  const used = {}; tiles.forEach((t) => { used[t] = (used[t] || 0) + 1; });
  for (const [t, n] of Object.entries(used)) if (n > (p.rack[t] || 0)) bad.push('rack:' + t);
  for (const r of p.rules || []) {
    if (r.r === 'at') { const f = st.find(([b]) => b === r.beat); const ok = f && (r.tile === 'hit' ? f[1] !== 'rest' : f[1] === r.tile); if (!ok) bad.push(`at${r.beat}:${r.tile}`); }
    if (r.r === 'count') { const n = used[r.tile] || 0; if (n < (r.min ?? 0) || n > (r.max ?? 99)) bad.push('count:' + r.tile); }
    if (r.r === 'taaOnStrong') { if (st.some(([b, t]) => t === 'taa' && b % 2 === 1)) bad.push('taaOnStrong'); }
    if (r.r === 'perBar') { for (let k = 0; k < p.bars; k++) { const n = st.filter(([b, t]) => t === r.tile && b >= 4 * k && b < 4 * k + 4).length; if (n !== r.n) bad.push('perBar:' + r.tile); } }
    if (r.r === 'noAdjacent') { for (let i = 1; i < tiles.length; i++) if (tiles[i] === r.tile && tiles[i - 1] === r.tile) bad.push('noAdjacent'); }
    if (r.r === 'last') { if (tiles[tiles.length - 1] !== r.tile) bad.push('last:' + r.tile); }
    if (r.r === 'hits') { const n = tiles.reduce((a, t) => a + TILE[t].hits, 0); if (n !== r.n) bad.push('hits'); }
    if (r.r === 'echo') { const half = tiles.length / 2; if (p.bars === 2) { const a = []; const b2 = []; st.forEach(([b, t]) => (b < 4 ? a : b2).push(t)); if (a.join() !== b2.join()) bad.push('echo'); } }
    if (r.r === 'notEcho') { const a = []; const b2 = []; st.forEach(([b, t]) => (b < 4 ? a : b2).push(t)); if (a.join() === b2.join()) bad.push('notEcho'); }
    if (r.r === 'barStarts') { for (let k = 0; k < p.bars; k++) { const f = st.find(([b]) => b === 4 * k); if (!f) bad.push('barStarts'); } }
  }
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
const notes = (ph) => ph.filter((d) => d != null);
const lastNote = (ph) => notes(ph).at(-1);
export function checkCallResp(p, s) {
  const bad = []; const { call, answer } = s; const ok = (a) => Array.isArray(a) && a.length === 4 && a.every((d) => d === null || (Number.isInteger(d) && d >= 0 && d <= 5));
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
  const bad = []; const bars = s.bars;
  if (!Array.isArray(bars) || bars.length !== p.bars.length) return ['shape'];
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
export function checkDictate(p, tiles) { const bad = []; if (tiles.reduce((a, t) => a + TILE[t].beats, 0) !== 4 * p.bars) bad.push('fillBar'); if (soundOf(tiles) !== soundOf(p.target)) bad.push('sound'); return bad; }
export function solveDictate(p) {
  const out = []; const beats = 4 * p.bars;
  (function go(seq, b) { if (b === beats) { if (!checkDictate(p, seq).length) out.push([...seq]); return; } for (const t of Object.keys(TILE)) { if (b + TILE[t].beats > beats) continue; seq.push(t); go(seq, b + TILE[t].beats); seq.pop(); } })([], 0);
  return out;
}

/* ---------- form ---------- */
export function checkForm(p, slots) {
  const bad = []; const loud = (id) => p.cards[id].loud; const quiet = (id) => p.cards[id].quiet;
  if (!Array.isArray(slots) || slots.length !== p.slots) return ['shape'];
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
export function check(p, sol) {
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
