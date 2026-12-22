import { CAST, SKIN } from '../../cast.js';
import { PALETTE, portrait, woodDefs } from '../../kit/wood.js';

const INK = PALETTE.walnut;

let serial = 0;

function nextId(prefix) {
  serial += 1;
  return `${prefix}-${serial}`;
}

function svg(body, box, id) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" aria-hidden="true">${woodDefs(id)}${body}</svg>`;
}

function shadow(cx, cy, rx, ry) {
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${INK}" opacity="0.16"/>`;
}

/**
 * The shared peg doll. Grown-ups are a head taller, and the height mark
 * keeps that obvious beside the child's doll.
 */
export function personSvg(id) {
  const cast = CAST[id] || CAST.audrey;
  const drawn = portrait(cast.id, { id: `bd-doll-${cast.id}` });
  const grown = cast.grownUp ? ' data-grown="1"' : '';
  return drawn.replace('<svg ', `<svg preserveAspectRatio="xMidYMax meet"${grown} `);
}

function bar(x, y, w, h, fill, id) {
  const r = Math.min(8, h / 2);
  return `
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="url(#${id}-grain)"/>
    <rect x="${x + w * 0.16}" y="${y + h * 0.16}" width="${w * 0.42}" height="${Math.max(3, h * 0.18)}" rx="${Math.min(4, r)}" fill="#ffffff" opacity="0.38"/>
  `;
}

export function instrumentSvg(kind) {
  const id = nextId(`inst-${kind}`);
  if (kind === 'bass') {
    return svg(`
      ${shadow(40, 116, 22, 5)}
      <g filter="url(#${id}-shadow)">
        <path d="M40 6c6 0 9 4 8 8-1 3-3 4-3 7v14c8 2 16 10 16 22 0 14-10 28-22 32-14 4-28-6-30-20-1-8 2-14 8-18 2-8 2-16 0-24-2-6 0-13 6-17 4-3 11-4 17-4z" fill="${PALETTE.oak}"/>
        <path d="M40 6c6 0 9 4 8 8-1 3-3 4-3 7v14c8 2 16 10 16 22 0 14-10 28-22 32-14 4-28-6-30-20-1-8 2-14 8-18 2-8 2-16 0-24-2-6 0-13 6-17 4-3 11-4 17-4z" fill="url(#${id}-grain)"/>
        <path d="M34 22h12" stroke="${INK}" stroke-width="2" stroke-linecap="round" opacity="0.55"/>
        <path d="M37 34c6 8 10 8 12 2" fill="none" stroke="${PALETTE.birch}" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M30 70c6 8 16 8 20-1" fill="none" stroke="${INK}" stroke-width="1.6" opacity="0.55"/>
        <path d="M33 86c5 6 14 6 18 0" fill="none" stroke="${INK}" stroke-width="1.6" opacity="0.55"/>
        <rect x="38.2" y="18" width="3.2" height="78" rx="1.4" fill="${PALETTE.birch}" opacity="0.85"/>
        <rect x="34" y="72" width="14" height="3.2" rx="1.2" fill="${INK}" opacity="0.75"/>
        <ellipse cx="33" cy="14" rx="5" ry="3.2" fill="${PALETTE.birch}"/>
        <circle cx="46" cy="18" r="2" fill="${INK}" opacity="0.45"/>
        <ellipse cx="30" cy="40" rx="7" ry="4" fill="#ffffff" opacity="0.18"/>
      </g>
    `, '0 0 80 124', id);
  }
  if (kind === 'cello') {
    return svg(`
      ${shadow(40, 112, 24, 5)}
      <g filter="url(#${id}-shadow)">
        <path d="M40 8c8 1 12 6 10 12l-2 10c10 4 18 14 16 28-2 16-14 30-26 32-16 3-30-10-30-26 0-10 6-16 12-20l2-12c-2-8 2-16 10-20 3-2 5-4 8-4z" fill="${PALETTE.birch}"/>
        <path d="M40 8c8 1 12 6 10 12l-2 10c10 4 18 14 16 28-2 16-14 30-26 32-16 3-30-10-30-26 0-10 6-16 12-20l2-12c-2-8 2-16 10-20 3-2 5-4 8-4z" fill="url(#${id}-grain)"/>
        <path d="M40 8c8 1 12 6 10 12l-2 10c10 4 18 14 16 28-2 16-14 30-26 32-16 3-30-10-30-26 0-10 6-16 12-20l2-12c-2-8 2-16 10-20 3-2 5-4 8-4z" fill="none" stroke="${PALETTE.oak}" stroke-width="3"/>
        <path d="M34 62c4 7 12 8 16 1" fill="none" stroke="${INK}" stroke-width="1.7" opacity="0.5"/>
        <path d="M33 82c5 6 14 6 18-1" fill="none" stroke="${INK}" stroke-width="1.7" opacity="0.5"/>
        <rect x="38.3" y="16" width="3" height="74" rx="1.3" fill="${INK}" opacity="0.28"/>
        <rect x="33" y="68" width="14" height="3" rx="1" fill="${PALETTE.oak}"/>
        <rect x="30" y="8" width="20" height="4" rx="2" fill="${PALETTE.oak}"/>
        <ellipse cx="31" cy="36" rx="6" ry="3.4" fill="#ffffff" opacity="0.28"/>
      </g>
    `, '0 0 80 120', id);
  }
  if (kind === 'flute') {
    return svg(`
      ${shadow(70, 52, 48, 5)}
      <g filter="url(#${id}-shadow)">
        <rect x="14" y="24" width="112" height="16" rx="8" fill="${PALETTE.birch}"/>
        <rect x="14" y="24" width="112" height="16" rx="8" fill="url(#${id}-grain)"/>
        <rect x="18" y="27" width="40" height="4" rx="2" fill="#ffffff" opacity="0.45"/>
        <ellipse cx="18" cy="32" rx="7" ry="9" fill="${PALETTE.oak}"/>
        <ellipse cx="122" cy="32" rx="6" ry="8" fill="${PALETTE.oak}"/>
        <rect x="36" y="23" width="4" height="18" rx="2" fill="${INK}" opacity="0.35"/>
        <rect x="58" y="23" width="4" height="18" rx="2" fill="${INK}" opacity="0.35"/>
        <rect x="80" y="23" width="4" height="18" rx="2" fill="${INK}" opacity="0.35"/>
        <rect x="100" y="23" width="4" height="18" rx="2" fill="${INK}" opacity="0.35"/>
        <circle cx="46" cy="32" r="2.1" fill="${INK}" opacity="0.55"/>
        <circle cx="70" cy="32" r="2.1" fill="${INK}" opacity="0.55"/>
        <circle cx="90" cy="32" r="2.1" fill="${INK}" opacity="0.55"/>
        <ellipse cx="24" cy="30" rx="5" ry="3" fill="${PALETTE.paper}" opacity="0.7"/>
      </g>
    `, '0 0 140 64', id);
  }
  if (kind === 'drum') {
    return svg(`
      ${shadow(50, 78, 28, 5)}
      <g filter="url(#${id}-shadow)">
        <path d="M22 36h56l-6 28c-1 6-8 10-22 10s-21-4-22-10z" fill="${PALETTE.clay}"/>
        <path d="M22 36h56l-6 28c-1 6-8 10-22 10s-21-4-22-10z" fill="url(#${id}-grain)"/>
        <path d="M28 48h44M30 58h40" stroke="${INK}" stroke-width="1.4" opacity="0.25" stroke-linecap="round"/>
        <ellipse cx="50" cy="36" rx="30" ry="12" fill="${PALETTE.birch}"/>
        <ellipse cx="50" cy="36" rx="30" ry="12" fill="url(#${id}-grain)"/>
        <ellipse cx="50" cy="34" rx="18" ry="6" fill="#ffffff" opacity="0.28"/>
        <ellipse cx="50" cy="36" rx="30" ry="12" fill="none" stroke="${PALETTE.oak}" stroke-width="3"/>
        <path d="M24 40c8 10 36 10 52 0" fill="none" stroke="${INK}" stroke-width="1.2" opacity="0.25"/>
      </g>
    `, '0 0 100 90', id);
  }
  return svg(`
    ${shadow(80, 90, 58, 6)}
    <g filter="url(#${id}-shadow)">
      <path d="M16 58h128c2 16-8 24-18 24H34c-12 0-20-8-18-24z" fill="${INK}"/>
      <path d="M22 58h116v10H22z" fill="${PALETTE.oak}"/>
      <path d="M22 58h116v10H22z" fill="url(#${id}-grain)" opacity="0.65"/>
      ${bar(24, 40, 22, 16, PALETTE.clay, id)}
      ${bar(48, 34, 20, 16, PALETTE.oak, id)}
      ${bar(70, 30, 18, 16, PALETTE.ochre, id)}
      ${bar(90, 36, 16, 16, PALETTE.birch, id)}
      ${bar(108, 42, 14, 16, PALETTE.sage, id)}
      <path d="M30 70v8M80 70v8M124 70v8" stroke="${PALETTE.birch}" stroke-width="2" stroke-linecap="round" opacity="0.35"/>
    </g>
    <g>
      <path d="M18 78c16-18 28-8 34 6" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
      <circle cx="18" cy="80" r="5" fill="${PALETTE.paper}"/>
      <circle cx="16.5" cy="78.5" r="1.6" fill="#ffffff" opacity="0.7"/>
      <path d="M112 18c10 16 8 30-2 40" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
      <circle cx="108" cy="16" r="5.5" fill="${PALETTE.paper}"/>
      <circle cx="106.4" cy="14.6" r="1.7" fill="#ffffff" opacity="0.7"/>
    </g>
  `, '0 0 160 100', id);
}

export const HOME = svg(`
  <path d="M10 30 L32 12 L54 30" fill="none" stroke="currentColor" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M18 28 V50 H46 V28" fill="${PALETTE.birch}" stroke="currentColor" stroke-width="5.5" stroke-linejoin="round" stroke-linecap="round"/>
  <path d="M28 50 V38 H36 V50" fill="${PALETTE.oak}" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>
`, '0 0 64 64', nextId('home'));

export const SPEAKER = svg(`
  <path d="M14 24 H26 L40 14 V50 L26 40 H14 Z" fill="${PALETTE.birch}" stroke="currentColor" stroke-width="3" stroke-linejoin="round"/>
  <path d="M46 24 Q54 32 46 40" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
  <path d="M18 28h6v8h-6z" fill="${PALETTE.oak}" opacity="0.45"/>
`, '0 0 64 64', nextId('speaker'));

export const BACK = svg(`
  <path d="M38 14 L16 32 L38 50" fill="none" stroke="${INK}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M18 32 H50" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
`, '0 0 64 64', nextId('back'));

export const BATON = svg(`
  ${shadow(32, 56, 16, 4)}
  <path d="M18 50 L50 12" stroke="${PALETTE.birch}" stroke-width="6" stroke-linecap="round"/>
  <path d="M18 50 L50 12" stroke="${INK}" stroke-width="2" stroke-linecap="round" opacity="0.35"/>
  <circle cx="52" cy="10" r="6.5" fill="${PALETTE.paper}" stroke="${INK}" stroke-width="2"/>
  <circle cx="50" cy="8" r="2" fill="#ffffff" opacity="0.75"/>
  <rect x="12" y="46" width="14" height="9" rx="3" fill="${PALETTE.oak}"/>
  <rect x="14" y="48" width="6" height="2.4" rx="1" fill="#ffffff" opacity="0.35"/>
`, '0 0 64 64', nextId('baton'));

export const BOOK = svg(`
  ${shadow(32, 56, 18, 4)}
  <path d="M12 14h20v36H12z" fill="${PALETTE.oak}"/>
  <path d="M32 14h20v36H32z" fill="${PALETTE.paper}"/>
  <path d="M12 14h40v36H12z" fill="url(#${'book'}-grain)" opacity="0.35"/>
  <path d="M32 14v36" stroke="${INK}" stroke-width="2" opacity="0.45"/>
  <path d="M18 24h8M18 31h8M38 24h8M38 31h6" stroke="${INK}" stroke-width="2" stroke-linecap="round" opacity="0.55"/>
`, '0 0 64 64', 'book');

export const PEOPLE = svg(`
  <circle cx="22" cy="24" r="8" fill="${SKIN}"/>
  <circle cx="44" cy="22" r="9" fill="${SKIN}"/>
  <path d="M22 16c-6 0-9-6-4-8 4 2 8 1 10-2-1 6 0 10-6 10z" fill="${PALETTE.ochre}"/>
  <path d="M44 12c6-4 12-2 12 3 0 3-3 5-6 4 2 3 1 6-4 6-4 0-6-3-4-7-2 1-4 0-4-2 0-2 3-4 6-4z" fill="${PALETTE.oak}"/>
  <path d="M10 50c2-12 20-14 24-2" fill="${PALETTE.sage}"/>
  <path d="M32 50c2-14 22-14 24 0" fill="${PALETTE.sky}"/>
  <ellipse cx="18" cy="26" rx="1.3" ry="1.5" fill="${INK}"/>
  <ellipse cx="26" cy="26" rx="1.3" ry="1.5" fill="${INK}"/>
  <ellipse cx="40" cy="24" rx="1.3" ry="1.5" fill="${INK}"/>
  <ellipse cx="48" cy="24" rx="1.3" ry="1.5" fill="${INK}"/>
`, '0 0 64 64', nextId('people'));

export const LEARN = svg(`
  <rect x="12" y="14" width="40" height="36" rx="6" fill="${PALETTE.paper}"/>
  <rect x="12" y="14" width="40" height="36" rx="6" fill="url(#${'learn'}-grain)" opacity="0.45"/>
  <rect x="12" y="14" width="40" height="8" rx="4" fill="${PALETTE.oak}"/>
  <circle cx="24" cy="34" r="5" fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="2 2" opacity="0.7"/>
  <circle cx="40" cy="36" r="5.5" fill="${PALETTE.birch}"/>
  <circle cx="38.4" cy="34.2" r="1.6" fill="#ffffff" opacity="0.7"/>
`, '0 0 64 64', 'learn');

export const COPY = svg(`
  <circle cx="24" cy="36" r="10" fill="none" stroke="${INK}" stroke-width="2.4" stroke-dasharray="3 3" opacity="0.7"/>
  <circle cx="40" cy="26" r="11" fill="${PALETTE.birch}"/>
  <circle cx="40" cy="26" r="11" fill="url(#${'copy'}-grain)"/>
  <circle cx="36" cy="22" r="3" fill="#ffffff" opacity="0.45"/>
`, '0 0 64 64', 'copy');

export const PLAY = svg(`
  <circle cx="32" cy="32" r="22" fill="${PALETTE.birch}"/>
  <circle cx="32" cy="32" r="22" fill="url(#${'play'}-grain)"/>
  <circle cx="26" cy="24" r="6" fill="#ffffff" opacity="0.28"/>
  <path d="M27 20 L46 32 L27 44 Z" fill="${INK}"/>
`, '0 0 64 64', 'play');

export const STOP = svg(`
  <circle cx="32" cy="32" r="22" fill="${PALETTE.birch}"/>
  <circle cx="32" cy="32" r="22" fill="url(#${'stop'}-grain)"/>
  <circle cx="26" cy="24" r="6" fill="#ffffff" opacity="0.28"/>
  <rect x="22" y="22" width="20" height="20" rx="4" fill="${INK}"/>
`, '0 0 64 64', 'stop');

function lengthBar(width) {
  const id = nextId('len');
  const x = (64 - width) / 2;
  return svg(`
    ${shadow(32, 42, width * 0.36, 4)}
    <rect x="${x}" y="26" width="${width}" height="12" rx="6" fill="${PALETTE.oak}"/>
    <rect x="${x}" y="26" width="${width}" height="12" rx="6" fill="url(#${id}-grain)"/>
    <rect x="${x + 4}" y="28" width="${Math.max(8, width * 0.36)}" height="3" rx="1.5" fill="#ffffff" opacity="0.4"/>
  `, '0 0 64 64', id);
}

export const LENGTH = {
  8: lengthBar(28),
  12: lengthBar(40),
  16: lengthBar(50),
};

const PICTURES = {
  sun: (id) => `
    ${shadow(40, 68, 18, 4)}
    <g filter="url(#${id}-shadow)">
      <circle cx="40" cy="36" r="14" fill="${PALETTE.ochre}"/>
      <circle cx="40" cy="36" r="14" fill="url(#${id}-grain)"/>
      <circle cx="35" cy="31" r="4" fill="#ffffff" opacity="0.4"/>
    </g>
    <g stroke="${PALETTE.oak}" stroke-width="4" stroke-linecap="round">
      <path d="M40 12v6M40 54v6M16 36h6M58 36h6M22 18l4 4M54 50l4 4M54 18l-4 4M22 50l-4 4"/>
    </g>
  `,
  moon: (id) => `
    ${shadow(40, 68, 16, 4)}
    <g filter="url(#${id}-shadow)">
      <path d="M44 14a20 20 0 1 0 0 40 14 14 0 1 1 0-40z" fill="${PALETTE.birch}"/>
      <path d="M44 14a20 20 0 1 0 0 40 14 14 0 1 1 0-40z" fill="url(#${id}-grain)"/>
      <ellipse cx="36" cy="28" rx="4" ry="3" fill="#ffffff" opacity="0.35"/>
    </g>
  `,
  bird: (id) => `
    ${shadow(40, 66, 20, 4)}
    <g filter="url(#${id}-shadow)">
      <path d="M12 40c12-12 24-8 32 2 8-10 22-6 18 6-8 8-32 10-46 2 0 0-2-4-4-10z" fill="${PALETTE.sky}"/>
      <path d="M12 40c12-12 24-8 32 2 8-10 22-6 18 6-8 8-32 10-46 2 0 0-2-4-4-10z" fill="url(#${id}-grain)"/>
      <path d="M46 36c8-2 14 2 16 8" fill="${PALETTE.paper}"/>
      <circle cx="52" cy="34" r="1.7" fill="${INK}"/>
      <path d="M58 36l8 2-8 4z" fill="${PALETTE.ochre}"/>
    </g>
  `,
  leaf: (id) => `
    ${shadow(40, 68, 16, 4)}
    <g filter="url(#${id}-shadow)">
      <path d="M18 50C18 24 42 12 58 16 52 40 34 56 18 50z" fill="${PALETTE.sage}"/>
      <path d="M18 50C18 24 42 12 58 16 52 40 34 56 18 50z" fill="url(#${id}-grain)"/>
      <path d="M24 46c10-8 20-16 30-26" fill="none" stroke="${INK}" stroke-width="1.6" stroke-linecap="round" opacity="0.45"/>
      <ellipse cx="30" cy="32" rx="6" ry="3" fill="#ffffff" opacity="0.22"/>
    </g>
  `,
  house: (id) => `
    ${shadow(40, 68, 20, 4)}
    <g filter="url(#${id}-shadow)">
      <path d="M12 34 L40 14 L68 34 V62 H12 Z" fill="${PALETTE.birch}"/>
      <path d="M12 34 L40 14 L68 34 V62 H12 Z" fill="url(#${id}-grain)"/>
      <path d="M12 34 L40 14 L68 34" fill="${PALETTE.oak}"/>
      <rect x="32" y="40" width="16" height="22" rx="2" fill="${PALETTE.oak}"/>
      <rect x="22" y="40" width="8" height="8" rx="1.5" fill="${PALETTE.sky}" opacity="0.8"/>
      <rect x="50" y="40" width="8" height="8" rx="1.5" fill="${PALETTE.sky}" opacity="0.8"/>
    </g>
  `,
  boat: (id) => `
    ${shadow(40, 68, 22, 4)}
    <g filter="url(#${id}-shadow)">
      <path d="M10 40h60l-8 16H18z" fill="${PALETTE.oak}"/>
      <path d="M10 40h60l-8 16H18z" fill="url(#${id}-grain)"/>
      <path d="M18 44h44" stroke="${PALETTE.birch}" stroke-width="3" stroke-linecap="round" opacity="0.7"/>
      <path d="M40 40V16" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M40 18 L58 38 H40 Z" fill="${PALETTE.paper}"/>
      <path d="M40 22 L34 38 H40 Z" fill="${PALETTE.birch}"/>
    </g>
  `,
  star: (id) => `
    ${shadow(40, 68, 18, 4)}
    <g filter="url(#${id}-shadow)">
      <path d="M40 10l6 16h18l-14 10 5 18-15-10-15 10 5-18L16 26h18z" fill="${PALETTE.ochre}"/>
      <path d="M40 10l6 16h18l-14 10 5 18-15-10-15 10 5-18L16 26h18z" fill="url(#${id}-grain)"/>
      <ellipse cx="34" cy="28" rx="6" ry="4" fill="#ffffff" opacity="0.28"/>
    </g>
  `,
  flower: (id) => `
    ${shadow(40, 70, 16, 4)}
    <g filter="url(#${id}-shadow)">
      <circle cx="40" cy="18" r="8" fill="${PALETTE.clay}"/>
      <circle cx="56" cy="30" r="8" fill="${PALETTE.birch}"/>
      <circle cx="50" cy="48" r="8" fill="${PALETTE.sage}"/>
      <circle cx="30" cy="48" r="8" fill="${PALETTE.sky}"/>
      <circle cx="24" cy="30" r="8" fill="${PALETTE.oak}"/>
      <circle cx="40" cy="34" r="8" fill="${PALETTE.ochre}"/>
      <circle cx="40" cy="34" r="8" fill="url(#${id}-grain)"/>
      <circle cx="37" cy="31" r="2.4" fill="#ffffff" opacity="0.55"/>
    </g>
  `,
  lamb: (id) => `
    ${shadow(40, 68, 20, 4)}
    <g filter="url(#${id}-shadow)">
      <circle cx="22" cy="30" r="7" fill="${PALETTE.birch}"/>
      <circle cx="32" cy="22" r="7" fill="${PALETTE.paper}"/>
      <circle cx="44" cy="22" r="7" fill="${PALETTE.birch}"/>
      <ellipse cx="36" cy="44" rx="18" ry="13" fill="${PALETTE.paper}"/>
      <ellipse cx="36" cy="44" rx="18" ry="13" fill="url(#${id}-grain)" opacity="0.45"/>
      <circle cx="52" cy="34" r="8" fill="${PALETTE.birch}"/>
      <circle cx="54" cy="33" r="1.3" fill="${INK}"/>
      <ellipse cx="58" cy="36" rx="3" ry="2" fill="${PALETTE.oak}"/>
    </g>
  `,
  bun: (id) => `
    ${shadow(40, 64, 18, 4)}
    <g filter="url(#${id}-shadow)">
      <ellipse cx="40" cy="40" rx="22" ry="14" fill="${PALETTE.oak}"/>
      <ellipse cx="40" cy="40" rx="22" ry="14" fill="url(#${id}-grain)"/>
      <ellipse cx="32" cy="34" rx="8" ry="4" fill="#ffffff" opacity="0.28"/>
      <path d="M28 40h24M40 28v22" stroke="${INK}" stroke-width="2.4" stroke-linecap="round" opacity="0.55"/>
    </g>
  `,
  bell: (id) => `
    ${shadow(40, 70, 16, 4)}
    <g filter="url(#${id}-shadow)">
      <path d="M40 12v6" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
      <path d="M22 52h36L52 30c0-10-6-16-12-16s-12 6-12 16z" fill="${PALETTE.ochre}"/>
      <path d="M22 52h36L52 30c0-10-6-16-12-16s-12 6-12 16z" fill="url(#${id}-grain)"/>
      <ellipse cx="34" cy="28" rx="5" ry="3" fill="#ffffff" opacity="0.28"/>
      <rect x="24" y="50" width="32" height="5" rx="2" fill="${PALETTE.oak}"/>
      <circle cx="40" cy="60" r="4.5" fill="${PALETTE.birch}"/>
    </g>
  `,
};

export function pictureSvg(id) {
  const key = PICTURES[id] ? id : 'star';
  const uid = nextId(`pic-${key}`);
  return svg(PICTURES[key](uid), '0 0 80 80', uid);
}

/** Four beads: a drum pattern a child can see. */
export function patternSvg(hits) {
  const id = nextId('pat');
  const dots = hits.map((hit, index) => {
    const cx = 14 + index * 16;
    if (hit === 'rest') {
      return `<circle cx="${cx}" cy="32" r="6" fill="none" stroke="${INK}" stroke-width="2.2" opacity="0.55"/>`;
    }
    const r = hit === 'strong' ? 8 : 5.2;
    const fill = hit === 'strong' ? INK : PALETTE.birch;
    return `
      <circle cx="${cx}" cy="${32 + (hit === 'strong' ? 0 : 1)}" r="${r}" fill="${fill}"/>
      <circle cx="${cx}" cy="${32 + (hit === 'strong' ? 0 : 1)}" r="${r}" fill="url(#${id}-grain)" opacity="${hit === 'strong' ? 0.25 : 0.7}"/>
      <circle cx="${cx - r * 0.28}" cy="${32 - r * 0.32}" r="${r * 0.28}" fill="#ffffff" opacity="0.4"/>
    `;
  }).join('');
  return svg(`${shadow(32, 50, 22, 4)}<g filter="url(#${id}-shadow)">${dots}</g>`, '0 0 72 64', id);
}

export const CLEF = svg(`
  <path d="M30 64
    C30 50 44 48 41 58
    C38 70 16 68 20 50
    C24 30 46 24 42 44
    C40 18 24 14 30 34
    C34 46 28 48 26 42" fill="none" stroke="${INK}" stroke-width="3.4" stroke-linecap="round"/>
  <circle cx="23" cy="54" r="3.3" fill="${INK}"/>
  <circle cx="22" cy="53" r="1" fill="${PALETTE.paper}" opacity="0.4"/>
`, '0 0 52 74', nextId('clef'));

export const ROOM = svg(`
  ${shadow(80, 142, 54, 6)}
  <g filter="url(#room-shadow)">
    <rect x="16" y="28" width="128" height="86" rx="12" fill="${PALETTE.oak}"/>
    <rect x="16" y="28" width="128" height="86" rx="12" fill="url(#room-grain)"/>
    <rect x="28" y="40" width="36" height="28" rx="6" fill="${PALETTE.sky}" opacity="0.55"/>
    <path d="M28 54h36M46 40v28" stroke="${PALETTE.paper}" stroke-width="2" opacity="0.6"/>
    ${bar(36, 78, 14, 10, PALETTE.birch, 'room')}
    ${bar(54, 74, 14, 14, PALETTE.ochre, 'room')}
    ${bar(72, 80, 14, 8, PALETTE.sage, 'room')}
    ${bar(90, 72, 14, 16, PALETTE.clay, 'room')}
  </g>
  <path d="M36 122v14M124 122v14" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
  <path d="M28 136h104" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
`, '0 0 160 150', 'room');

export { PALETTE, SKIN };
