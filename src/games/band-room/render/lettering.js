/**
 * Lettering in the sleeve's own way: each word is printed three times (black a little down and
 * right, magenta a little up and right, cream on top), so it looks mis-registered on purpose.
 * Letter shapes are placed one by one so the A and the O can be a drumstick and a record.
 */
const INK = '#17120F'; const MAGENTA = '#DF1F78'; const CREAM = '#FFF6DC'; const TEAL = '#0C8087'; const MUSTARD = '#EFAE1F';

function glyph(ch, x, yb, S, W) {
  const H = S * 0.72;
  if (ch === 'A!') {
    const w = S * 0.17; const apex = [x + W / 2, yb - H + w * 0.3];
    return `<g fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"><path d="M${x + w * 0.5} ${yb - w * 0.3}L${apex[0]} ${apex[1]}L${x + W - w * 0.5} ${yb - w * 0.3}"/><path d="M${x - W * 0.04} ${yb - H * 0.34}L${x + W + W * 0.12} ${yb - H * 0.46}" stroke-width="${w * 0.62}"/></g><circle cx="${x + W + W * 0.14}" cy="${yb - H * 0.47}" r="${w * 0.62}" fill="currentColor"/>`;
  }
  if (ch === 'O!') {
    const r = H / 2 + 4;
    return `<circle cx="${x + W / 2}" cy="${yb - H / 2}" r="${r}" fill="currentColor"/>`;
  }
  return `<text x="${x}" y="${yb}" textLength="${W}" lengthAdjust="spacingAndGlyphs" font-family="Righteous, sans-serif" font-size="${S}" fill="currentColor">${ch}</text>`;
}
function recordDetail(x, yb, S, W) {
  const H = S * 0.72; const r = H / 2 + 4; const cx = x + W / 2; const cy = yb - H / 2;
  return `<g fill="none" stroke="${INK}" stroke-width="1.6" opacity=".55"><circle cx="${cx}" cy="${cy}" r="${r * 0.82}"/><circle cx="${cx}" cy="${cy}" r="${r * 0.66}"/></g><circle cx="${cx}" cy="${cy}" r="${r * 0.4}" fill="${MAGENTA}"/><circle cx="${cx}" cy="${cy}" r="${r * 0.07}" fill="${INK}"/>`;
}

/**
 * words: [{ text: 'BAND', x, yb, size, adv, special: index -> 'A!'|'O!' }].
 * Returns an svg string in design units; the caller places it with a viewBox.
 */
export function lettering(words, id = 'lw') {
  let body = ''; let detail = '';
  for (const w of words) {
    const W = w.adv * 0.92;
    [...w.text].forEach((ch, i) => {
      const x = w.x + i * w.adv; const g = w.special?.[i] || ch;
      body += glyph(g, x, w.yb, w.size, W);
      if (g === 'O!') detail += recordDetail(x, w.yb, w.size, W);
    });
  }
  return `<defs><g id="${id}">${body}</g></defs>
    <use href="#${id}" x="5" y="5" color="${INK}"/>
    <use href="#${id}" x="2.5" y="-2.5" color="${MAGENTA}" style="mix-blend-mode:multiply"/>
    <use href="#${id}" color="${CREAM}"/>${detail}`;
}

export function titleWords(portrait) {
  if (!portrait) {
    const size = 150; const adv = 106;
    return [{ text: 'BAND', x: 116, yb: 128, size, adv, special: { 1: true } }, { text: 'ROOM', x: 116, yb: 246, size, adv, special: { 1: true } }].map((w) => ({ ...w, special: w.text === 'BAND' ? { 1: 'A!' } : { 1: 'O!' } }));
  }
  const size = 158; const adv = 122; // lower and smaller than before, so the Grown-ups and Sound labels clear the top of the D
  return [{ text: 'BAND', x: 72, yb: 214, size, adv, special: { 1: 'A!' } }, { text: 'ROOM', x: 72, yb: 360, size, adv, special: { 1: 'O!' } }];
}
void TEAL; void MUSTARD;
