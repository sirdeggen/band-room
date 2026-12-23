import { CAST, SKIN } from '../../../cast.js';

/**
 * The people of Band Room, drawn as geometric musicians in the sleeve's own print style: flat
 * shapes, big heads, a hair of misregistration (the keyline sits a little up and right of the
 * colour), and a halftone shadow on the lower right. Every figure is one SVG in a 240 x 320 box
 * (the viewBox is wider so an instrument may reach past the shoulders).
 *
 * States: idle, glad, thinking, playing, muddled, shy. Each changes only the face and the pose.
 */

const INK = '#17120F'; const TEAL = '#0C8087'; const MUSTARD = '#EFAE1F'; const MAGENTA = '#DF1F78'; const CREAM = '#FFF6DC'; const PAPER = '#F3E8CE'; const MIDNIGHT = '#0A1040';
export const STATES = ['idle', 'glad', 'thinking', 'playing', 'muddled', 'shy'];

const P = (pts) => `M${pts.map((q) => `${+q[0].toFixed(1)} ${+q[1].toFixed(1)}`).join('L')}Z`;
const E = (cx, cy, rx, ry) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
const R = (x, y, w, h, r = 0) => (r ? `M${x + r} ${y}h${w - 2 * r}q${r} 0 ${r} ${r}v${h - 2 * r}q0 ${r} ${-r} ${r}h${-(w - 2 * r)}q${-r} 0 ${-r} ${-r}v${-(h - 2 * r)}q0 ${-r} ${r} ${-r}Z` : `M${x} ${y}h${w}v${h}h${-w}Z`);

let uid = 0;

/** An arm as a tapered quad from shoulder to hand, with a mitten at the hand. */
function arm(S, H, w0, w1) {
  const dx = H[0] - S[0]; const dy = H[1] - S[1]; const l = Math.hypot(dx, dy) || 1; const nx = -dy / l; const ny = dx / l;
  return P([[S[0] + nx * w0, S[1] + ny * w0], [H[0] + nx * w1, H[1] + ny * w1], [H[0] - nx * w1, H[1] - ny * w1], [S[0] - nx * w0, S[1] - ny * w0]]);
}

const LOOK = {
  audrey: { top: TEAL, trim: MUSTARD, hair: CAST.audrey.hair },
  daddy: { top: INK, trim: MUSTARD, hair: CAST.daddy.hair },
  mommy: { top: MAGENTA, trim: CREAM, hair: CAST.mommy.hair },
  mia: { top: MUSTARD, trim: CREAM, hair: CAST.mia.hair },
  luke: { top: TEAL, trim: CREAM, hair: CAST.luke.hair, stripes: true },
  wren: { top: MIDNIGHT, trim: MUSTARD, hair: CREAM },
};

function hairBack(who, h) {
  if (who === 'mommy') return [[P([[66, 92], [58, 150], [60, 196], [86, 200], [92, 130], [150, 130], [158, 200], [180, 198], [182, 150], [174, 92]]), h]];
  if (who === 'mia') return [[P([[64, 92], [60, 160], [64, 214], [92, 214], [96, 130], [148, 130], [150, 214], [178, 214], [182, 160], [176, 92]]), h]];
  if (who === 'audrey') return [[`M156 70Q222 62 222 124Q222 156 212 188Q198 150 192 126Q190 100 160 92Z`, h]];
  return [];
}
function hairFront(who, h, st) {
  const lift = st === 'glad' ? -2 : 0;
  if (who === 'audrey') return [[`M70 100Q64 46 120 42Q176 46 172 100Q158 70 128 72Q112 84 100 78Q80 84 70 100Z`, h], [`M70 98Q64 122 74 146Q76 118 84 100Z`, h]];
  if (who === 'mommy') return [[`M70 100Q64 44 120 40Q178 44 172 100Q162 78 136 72Q104 70 94 88Q84 92 70 100Z`, h]];
  if (who === 'mia') return [[`M68 98Q60 44 120 40Q180 44 172 98L172 78Q120 62 68 78Z`, h]];
  if (who === 'daddy') return [[`M72 96Q70 48 120 42Q170 48 168 96Q160 72 120 70Q80 72 72 96Z`, h], [`M72 96h8v22h-8ZM160 96h8v22h-8Z`, h]];
  if (who === 'luke') return [[`M70 96Q66 48 112 40Q156 32 176 66Q180 88 170 98Q154 62 112 72Q82 76 70 96Z`, h], [`M112 42Q132 ${14 + lift} 164 ${34 + lift}Q144 ${42 + lift} 130 56Z`, h]];
  if (who === 'wren') {
    const c = [[82, 62], [100, 48], [122, 44], [144, 48], [162, 62], [76, 84], [168, 84], [92, 58], [152, 58]];
    return c.map(([x, y]) => [E(x, y, 17, 16), h]);
  }
  return [];
}

function face(who, st, skin) {
  const l = []; const f = []; // fills and lines of the face
  const eye = (cx) => {
    if (st === 'glad') { l.push(`<path d="M${cx - 8} 104Q${cx} 90 ${cx + 8} 104" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`); return; }
    if (st === 'muddled') { const s = cx < 120 ? 1 : -1; l.push(`<path d="M${cx - 7 * s} 92L${cx + 7 * s} 100L${cx - 7 * s} 108" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`); return; }
    const dx = st === 'thinking' ? -4 : st === 'shy' ? 4 : 0; const dy = st === 'thinking' ? -4 : st === 'shy' ? 5 : 0;
    f.push(`<ellipse cx="${cx + dx}" cy="${100 + dy}" rx="7" ry="8" fill="${INK}"/>`);
    f.push(`<circle cx="${cx + dx + 2}" cy="${100 + dy - 3}" r="2.2" fill="${CREAM}"/>`);
    if (st === 'playing') f.push(`<path d="M${cx - 9} 90h18v10h-18Z" fill="${skin}"/><path d="M${cx - 9} 100h18" stroke="${INK}" stroke-width="3"/>`);
  };
  eye(101); eye(139);
  // brows
  const brow = (x0, x1, y0, y1) => `<path d="M${x0} ${y0}L${x1} ${y1}" stroke="${INK}" stroke-width="3.2" stroke-linecap="round" fill="none"/>`;
  if (st === 'glad') { l.push(brow(92, 110, 80, 77), brow(130, 148, 77, 80)); }
  else if (st === 'thinking') { l.push(brow(92, 110, 84, 84), brow(130, 148, 74, 70)); }
  else if (st === 'muddled') { l.push(brow(92, 110, 76, 84), brow(130, 148, 84, 76)); }
  else if (st === 'shy') { l.push(brow(92, 110, 85, 78), brow(130, 148, 78, 85)); }
  else l.push(brow(92, 110, 82, 82), brow(130, 148, 82, 82));
  // cheeks: halftone magenta
  f.push(`<circle cx="86" cy="120" r="10" fill="url(#CH)"/><circle cx="154" cy="120" r="10" fill="url(#CH)"/>`);
  // nose
  l.push(`<path d="M120 108q-5 9 3 10" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`);
  // mouth
  let m;
  if (st === 'glad') m = `<path d="M104 124Q120 146 136 124Z" fill="${INK}"/><path d="M108 127Q120 132 132 127" stroke="${CREAM}" stroke-width="3.5" fill="none"/>`;
  else if (st === 'thinking') m = `<path d="M111 130Q124 137 135 126" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
  else if (st === 'muddled') m = `<path d="M104 132q4-7 8 0t8 0t8 0t8 0" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`;
  else if (st === 'shy') m = `<path d="M110 131Q121 138 131 129" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
  else if (st === 'playing') m = `<path d="M110 128Q122 134 133 127" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
  else m = `<path d="M108 126Q120 137 132 126" stroke="${INK}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
  l.push(m);
  if (who === 'wren') l.push(`<circle cx="101" cy="100" r="13" fill="none" stroke="${INK}" stroke-width="3"/><circle cx="139" cy="100" r="13" fill="none" stroke="${INK}" stroke-width="3"/><path d="M114 100h12M74 98l13 1M166 98l-13 1" stroke="${INK}" stroke-width="3" fill="none"/>`);
  return { fills: f.join(''), lines: l.join('') };
}

/** The instrument and where the hands land. `hit` is 0..1 for a small lift in the playing state. */
function instrument(who, st, hit) {
  const parts = []; // { d, fill, line? } and raw strings
  const raw = []; let hands = [[84, 250], [156, 250]];
  const up = st === 'glad' ? -12 : 0;
  const play = st === 'playing' ? 1 : 0;
  if (who === 'audrey') {
    // marimba across the bottom: frame, tubes, bars, mallets
    parts.push({ d: R(-26, 286, 292, 14, 4), fill: INK });
    for (let i = 0; i < 7; i += 1) {
      const x = -22 + i * 40; const h = 52 - i * 4.5;
      parts.push({ d: R(x + 6, 294, 22, 38 + (6 - i) * 6, 0), fill: TEAL });
      parts.push({ d: R(x, 254 + (46 - h) * 0.5 + 12, 36, h * 0.62, 9), fill: MUSTARD });
    }
    parts.push({ d: P([[-30, 250], [-24, 250], [-14, 336], [-30, 336]]), fill: INK });
    parts.push({ d: P([[270, 250], [264, 250], [254, 336], [270, 336]]), fill: INK });
    hands = st === 'glad' ? [[70, 214 + up], [172, 208 + up]] : [[74 - play * 6, 226 + (hit ? 12 : 0)], [166 + play * 6, 226]];
    return { parts, raw, hands, mallets: [[hands[0], [hands[0][0] - 26, hands[0][1] + 34]], [hands[1], [hands[1][0] + 26, hands[1][1] + 34]]] };
  }
  if (who === 'daddy') {
    parts.push({ d: P([[28, 40], [44, 40], [48, 230], [26, 230]]), fill: '#094C52' });
    parts.push({ d: E(36, 36, 11, 11), fill: '#094C52' });
    parts.push({ d: E(34, 214, 50, 48), fill: TEAL });
    parts.push({ d: E(36, 290, 62, 58), fill: TEAL });
    raw.push(`<path d="M20 236q-6 20 0 40M54 236q6 20 0 40" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>`);
    parts.push({ d: R(14, 306, 44, 7, 3), fill: INK });
    hands = [[40, 140 + up], [66, 262]];
    return { parts, raw, hands };
  }
  if (who === 'mommy') {
    parts.push({ d: R(24, 232, 7, 9), fill: INK });
    parts.push({ d: P([[82, 126], [92, 126], [118, 232], [104, 232]]), fill: '#B77F0C' });
    parts.push({ d: E(87, 122, 9, 9), fill: '#B77F0C' });
    parts.push({ d: E(122, 242, 40, 36), fill: MUSTARD });
    parts.push({ d: E(122, 304, 52, 46), fill: MUSTARD });
    raw.push(`<path d="M104 258q-6 12 0 24M140 258q6 12 0 24" stroke="${INK}" stroke-width="4" fill="none" stroke-linecap="round"/>`);
    parts.push({ d: R(28, 258, 190, 6, 3), fill: INK }); // the bow, tilted below
    hands = [[94, 188 + up], [62 + play * 20, 262 - play * 4]];
    return { parts, raw, hands, bow: [[30, 268], [214, 244]] };
  }
  if (who === 'mia') {
    parts.push({ d: P([[22, 178], [226, 148], [229, 160], [25, 190]]), fill: CREAM });
    for (let i = 0; i < 5; i += 1) raw.push(`<circle cx="${70 + i * 28}" cy="${176 - i * 4.4}" r="3.2" fill="${INK}"/>`);
    hands = [[96, 178 + up], [160, 168 + up]];
    return { parts, raw, hands, flute: true };
  }
  if (who === 'luke') {
    parts.push({ d: P([[52, 240], [188, 240], [200, 322], [40, 322]]), fill: MAGENTA });
    parts.push({ d: E(120, 240, 68, 14), fill: CREAM });
    parts.push({ d: R(44, 262, 152, 6, 3), fill: INK });
    parts.push({ d: R(42, 298, 156, 6, 3), fill: INK });
    hands = st === 'glad' ? [[74, 200 + up], [166, 196 + up]] : [[84, 224 + (hit ? 10 : 0)], [160, 224 + (hit ? 0 : 6)]];
    return { parts, raw, hands };
  }
  if (who === 'wren') {
    parts.push({ d: R(160, 214, 9, 116, 4), fill: '#6B3E1A' });
    parts.push({ d: E(164, 214, 15, 11), fill: MUSTARD });
    hands = [[166, 242], [166, 232]];
    return { parts, raw, hands };
  }
  return { parts, raw, hands };
}

/** Pose numbers for each state. */
function pose(st) {
  switch (st) {
    case 'glad': return { tilt: 2, head: -3, body: -4, hit: 0 };
    case 'thinking': return { tilt: -6, head: 0, body: 0, hit: 0 };
    case 'muddled': return { tilt: 0, head: 2, body: -3, hit: 0 };
    case 'shy': return { tilt: 0, head: 8, body: 2, hit: 0 };
    case 'playing': return { tilt: 0, head: 2, body: 0, hit: 1 };
    default: return { tilt: 0, head: 0, body: 0, hit: 0 };
  }
}

/**
 * Figure SVG. opts: { state, cls, crop: 'face'|null, hit: bool, title }.
 * `crop: 'face'` is the lane label: nose to hairline, no instrument.
 */
export function figureSvg(who, opts = {}) {
  const st = STATES.includes(opts.state) ? opts.state : 'idle';
  const look = LOOK[who] || LOOK.audrey;
  const skin = SKIN;
  const id = opts.idPrefix || `f${uid += 1}`;
  const ps = pose(st);
  const fills = []; const lines = [];
  const add = (d, fill, line = true) => { fills.push(`<path d="${d}" fill="${fill}"/>`); if (line) lines.push(`<path d="${d}"/>`); };
  const faceOnly = opts.crop === 'face'; const crop = faceOnly || opts.crop === 'bust'; // 'bust': head and shoulders for a sleeve
  const inst = crop ? { parts: [], raw: [], hands: [] } : instrument(who, st, opts.hit);
  const bodyDy = ps.body;
  const hair = look.hair;

  // behind: hair back
  const body = [];
  const bodyFills = []; const bodyLines = [];
  const badd = (d, fill, line = true) => { bodyFills.push(`<path d="${d}" fill="${fill}"/>`); if (line) bodyLines.push(`<path d="${d}"/>`); };
  for (const [d, c] of hairBack(who, hair)) badd(d, c);
  // torso
  if (!faceOnly) {
    badd('M38 320L52 202Q56 170 92 164L148 164Q184 170 188 202L202 320Z', look.top);
    if (look.stripes) for (let y = 186; y < 330; y += 22) bodyFills.push(`<path d="M${46 - (y - 186) * 0.04} ${y}L${194 + (y - 186) * 0.04} ${y}L${194 + (y + 9 - 186) * 0.04} ${y + 9}L${46 - (y + 9 - 186) * 0.04} ${y + 9}Z" fill="${CREAM}"/>`);
    if (who === 'audrey') badd('M88 166Q120 188 152 166L156 180Q120 210 84 180Z', look.trim);
    if (who === 'daddy') badd('M90 166L120 194L150 166L142 162L120 176L98 162Z', look.trim);
    if (who === 'mommy') { badd('M92 166L120 222L148 166Q120 160 92 166Z', CREAM); badd('M92 166L108 222L96 312L52 312L56 202Q58 176 92 166Z', MAGENTA, false); badd('M148 166L132 222L144 312L188 312L184 202Q182 176 148 166Z', MAGENTA, false); }
    if (who === 'mia') badd('M92 166Q120 182 148 166L146 176Q120 192 94 176Z', look.trim);
    if (who === 'luke') badd('M96 166Q120 180 144 166L144 174Q120 188 96 174Z', MUSTARD);
    if (who === 'wren') { badd('M96 166L120 220L144 166Q120 160 96 166Z', PAPER); for (let i = 0; i < 4; i += 1) bodyFills.push(`<circle cx="120" cy="${198 + i * 22}" r="4.5" fill="${MUSTARD}"/>`); }
  }
  // neck, ears, head
  badd('M106 138h28v30q-14 12-28 0Z', skin);
  badd(E(75, 106, 8, 10), skin); badd(E(165, 106, 8, 10), skin);
  const headFills = []; const headLines = [];
  const hadd = (d, fill, line = true) => { headFills.push(`<path d="${d}" fill="${fill}"/>`); if (line) headLines.push(`<path d="${d}"/>`); };
  hadd(E(120, 100, 46, 50), skin);
  // halftone shadow on the lower right of the head
  headFills.push(`<g clip-path="url(#${id}h)"><path fill-rule="evenodd" d="${E(124, 108, 72, 72)}${E(108, 92, 52, 54)}" fill="url(#${id}d)"/></g>`);
  const fc = face(who, st, skin);
  headFills.push(fc.fills.replace(/url\(#CH\)/g, `url(#${id}c)`));
  for (const [d, c] of hairFront(who, hair, st)) hadd(d, c);
  headFills.push(fc.lines);
  if (who === 'audrey') headFills.push(`<g transform="translate(160 70) rotate(-12)"><path d="M0 0L-26 -17L-26 17Z M0 0L26 -17L26 17Z" fill="${MAGENTA}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle r="7" fill="${MAGENTA}" stroke="${INK}" stroke-width="3"/></g>`);
  const bodyShadow = faceOnly ? '' : `<g clip-path="url(#${id}b)"><path d="M130 170L240 170L240 340L100 340Z" fill="url(#${id}d)"/></g>`;

  // arms and hands
  const armFills = []; const armLines = [];
  const aadd = (d, fill) => { armFills.push(`<path d="${d}" fill="${fill}"/>`); armLines.push(`<path d="${d}"/>`); };
  // a hand is a mitten: a palm, a thumb turned in towards the body, and two knuckle lines, so it reads as a hand holding something
  const mitten = (h, dir) => {
    aadd(E(h[0] + dir * 12, h[1] + 6, 8, 10), skin);
    aadd(E(h[0], h[1], 16, 15), skin);
    armLines.push(`<path d="M${h[0] - 5} ${h[1] - 13}L${h[0] - 5} ${h[1] - 5}M${h[0] + 4} ${h[1] - 14}L${h[0] + 4} ${h[1] - 5}"/>`);
  };
  if (!crop) {
    const [h1, h2] = inst.hands;
    const sleeve = who === 'mommy' ? MAGENTA : look.top;
    const sh1 = [66, 186]; const sh2 = [174, 186];
    if (st === 'muddled') {
      aadd(arm(sh1, [78, 120], 15, 12), sleeve); aadd(arm(sh2, [162, 120], 15, 12), sleeve);
      aadd(E(78, 112, 15, 15), skin); aadd(E(162, 112, 15, 15), skin);
    } else if (who === 'wren') {
      aadd(arm(sh1, [140, 268], 15, 12), sleeve); aadd(arm(sh2, [h1[0], h1[1] + 6], 15, 12), sleeve);
      aadd(E(142, 272, 14, 14), skin); aadd(E(h1[0], h1[1], 14, 14), skin);
    } else {
      aadd(arm(sh1, h1, 15, 12), sleeve); aadd(arm(sh2, h2, 15, 12), sleeve);
      mitten(h1, 1); mitten(h2, -1);
    }
  }
  // instrument art (drawn over the torso, under the hands)
  const instFills = []; const instLines = [];
  for (const q of inst.parts) { instFills.push(`<path d="${q.d}" fill="${q.fill}"/>`); instLines.push(`<path d="${q.d}"/>`); }
  const extra = [];
  if (inst.mallets) for (const [a, b] of inst.mallets) extra.push(`<path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/><circle cx="${b[0]}" cy="${b[1]}" r="9" fill="${MAGENTA}" stroke="${INK}" stroke-width="3"/>`);
  if (inst.bow) extra.push(`<path d="M${inst.bow[0][0]} ${inst.bow[0][1]}L${inst.bow[1][0]} ${inst.bow[1][1]}" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M${inst.bow[0][0]} ${inst.bow[0][1]}L${inst.bow[0][0] + 22} ${inst.bow[0][1] - 4}" stroke="${MUSTARD}" stroke-width="8" stroke-linecap="round"/>`);

  const vb = faceOnly ? '48 30 144 140' : crop ? '26 26 188 206' : '-34 -20 308 356';
  const cls = ['fig', `fig-${who}`, `st-${st}`, opts.cls || ''].join(' ').trim();
  const lineGrp = (s) => `<g transform="translate(2.5 -2)" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${s}</g>`;
  const sway = `<animateTransform attributeName="transform" type="rotate" values="-1.2 120 330;1.2 120 330;-1.2 120 330" dur="3.2s" repeatCount="indefinite" begin="${(uid % 7) * 0.4}s"/>`;
  void sway;
  const headG = `<g class="head" transform="rotate(${ps.tilt} 120 150) translate(0 ${ps.head})">${headFills.join('')}${lineGrp(headLines.join(''))}</g>`;
  const defs = `<defs>
    <pattern id="${id}d" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="3" cy="3" r="1.6" fill="${INK}" opacity="0.5"/></pattern>
    <pattern id="${id}c" width="4.4" height="4.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="2.2" cy="2.2" r="1.5" fill="${MAGENTA}"/></pattern>
    <clipPath id="${id}h"><ellipse cx="120" cy="100" rx="46" ry="50"/></clipPath>
    <clipPath id="${id}b"><path d="M38 320L52 202Q56 170 92 164L148 164Q184 170 188 202L202 320Z"/></clipPath>
  </defs>`;
  const aria = opts.title ? `role="img" aria-label="${opts.title}"` : 'aria-hidden="true"';
  return `<svg class="${cls}" viewBox="${vb}" ${aria} xmlns="http://www.w3.org/2000/svg">${defs}<g class="fig-body" transform="translate(0 ${bodyDy})">${bodyFills.join('')}${bodyShadow}${lineGrp(bodyLines.join(''))}${instFills.join('')}${lineGrp(instLines.join(''))}${inst.raw.join('')}${headG}${armFills.join('')}${lineGrp(armLines.join(''))}${extra.join('')}</g></svg>`;
}

/** A listener at Maple House: an ink silhouette with a cream hair shape and no face. */
export function listenerSvg(kind = 0, cls = '') {
  const hair = ['M44 70Q40 30 80 26Q120 28 116 70Q96 50 80 52Q60 50 44 70Z', 'M40 78Q44 30 84 24Q124 30 120 78Q100 46 80 44Q56 48 40 78Z', 'M48 66Q50 24 80 22Q112 24 112 66Q96 48 80 48Q64 48 48 66Z'][kind % 3];
  return `<svg class="listener ${cls}" viewBox="0 0 160 200" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><path d="M20 200L28 128Q32 100 80 96Q128 100 132 128L140 200Z" fill="${INK}"/><ellipse cx="80" cy="64" rx="34" ry="38" fill="${INK}"/><path d="${hair}" fill="${CREAM}" transform="translate(0 2)"/></svg>`;
}
