// Reads docs/DESIGN.md: checks every puzzle (stored solution, solution count, lazy guess fails)
// and every dialogue line (12 words or fewer). Usage: node docs/verify-puzzles.mjs docs/DESIGN.md
import { readFileSync } from 'node:fs';
import * as L from './rules-reference.mjs';

const file = process.argv[2] || new URL('./DESIGN.md', import.meta.url).pathname;
const md = readFileSync(file, 'utf8');
const P = JSON.parse(md.match(/```json puzzles\n([\s\S]*?)\n```/)[1]);
const words = (s) => s.trim().split(/\s+/).length;
let bad = 0;
const fail = (m) => { bad++; console.log('BAD', m); };

for (const p of P) {
  const res = L.check(p, p.solution);
  const all = L.solveAll(p, 200000);
  const n = Array.isArray(all) ? all.length : `${all.layer.length} x ${all.form.length}`;
  if (res.length) fail(`${p.id} stored solution fails: ${res}`);
  if (!L.naiveFails(p)) fail(`${p.id} lazy guess passes`);
  if (p.kind === 'layer' && !L.checkLayer(p, p.start).length) fail(`${p.id} starts solved`);
  if (p.kind === 'concert' && !L.checkLayer(p.layer, p.layer.start).length) fail(`${p.id} starts solved`);
  for (const k of ['ask', 'clue', 'done', 'react']) if (words(p[k]) > 12) fail(`${p.id}.${k} has ${words(p[k])} words`);
  if (words(p.word) > 14) fail(`${p.id}.word is long`);
  console.log(`${p.id} ${p.kind} d${p.d} solutions ${n}`);
}
const ds = P.map((p) => p.d);
if (ds.some((d, i) => i && d < ds[i - 1])) fail('difficulty decreases');

const rows = [...md.matchAll(/^\| ([a-z0-9]+\.[a-z0-9.]+) \| (\w+) \| (.+) \|$/gm)].filter((m) => m[1] !== 'id' && m[1] !== '---');
const ids = new Set();
const who = new Set(['narrator', 'audrey', 'daddy', 'mommy', 'mia', 'luke']);
for (const [, id, w, text] of rows) {
  if (ids.has(id)) fail(`duplicate line id ${id}`);
  ids.add(id);
  if (!who.has(w)) fail(`${id}: speaker ${w}`);
  const t = text.replace('{A}', 'Mommy').replace('{B}', 'Luke').replace('{n}', '3').replace('{dir}', 'right').replace('{tile}', 'ta-a');
  if (words(t) > 12) fail(`${id}: ${words(t)} words: ${text}`);
}
console.log(`${P.length} puzzles, ${rows.length} lines`);
console.log(bad ? `FAILED (${bad})` : 'OK');
process.exit(bad ? 1 : 0);
