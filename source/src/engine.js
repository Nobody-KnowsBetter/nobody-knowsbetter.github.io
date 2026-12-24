// Attention, as type.
//
// A row of letters shares a fixed width the way a softmax shares probability:
//
//   share(i) = prior(i) * e^(attention(i) / temperature) / sum
//
// The shares always add up to 1, so the block always fills its rectangle.
// Rows share the height the same way. The same file draws the README
// pictures (from Node) and the live page (in the browser).
import data from './glyphs.json' with { type: 'json' };

const { cap, glyphs } = data;
const TALL = /[A-Z0-9()/$%&!?]/;      // drawn to fill the row; everything else keeps its own height
const lerp = (a, b, t) => a + (b - a) * t;

export const has = ch => ch === ' ' || ch in glyphs;

export function softmax(priors, attention, temperature = 1) {
  const e = priors.map((p, i) => p * Math.exp((attention[i] ?? 0) / temperature));
  const sum = e.reduce((a, b) => a + b, 0) || 1;
  return e.map(v => v / sum);
}

// How wide a character wants to be before anyone pays attention to it.
export function prior(ch) {
  if (ch === ' ') return 0.27;
  const g = glyphs[ch];
  if (!g) throw new Error(`no glyph for "${ch}"`);
  return (g.box[1][1] - g.box[1][0]) / cap + 0.06;
}

// Outline of `ch` fitted exactly into a box. Returns absolute points.
export function shape(ch, x, y, w, h) {
  const g = glyphs[ch];
  const out = new Array(g.pts[0].length);
  if (w <= 0 || h <= 0) { for (let i = 0; i < out.length; i += 2) { out[i] = x + Math.max(0, w) / 2; out[i + 1] = y + Math.max(0, h) / 2; } return out; }
  const wid = g.box.map(b => b[1] - b[0]);
  const units = w / (h / cap);               // the width we need, in font units
  let a = 0, b = 1, t;
  if (units <= wid[0]) t = 0;
  else if (units <= wid[1]) t = (units - wid[0]) / (wid[1] - wid[0] || 1);
  else {
    a = 1; b = 2;
    t = (units - wid[1]) / (wid[2] - wid[1] || 1);
    if (t > 1) t = 1 + Math.min(0.9, (t - 1) * 0.5);   // go a little past the font's own limit, stretch the rest
  }
  const A = g.pts[a], B = g.pts[b], bA = g.box[a], bB = g.box[b];
  const x0 = lerp(bA[0], bB[0], t), x1 = lerp(bA[1], bB[1], t);
  const low = lerp(bA[2], bB[2], t), tall = TALL.test(ch);
  const y0 = tall ? low : Math.min(0, low), y1 = tall ? lerp(bA[3], bB[3], t) : cap + y0;   // lift _ and , onto the line
  const sx = w / (x1 - x0 || 1), sy = h / (y1 - y0);
  for (let i = 0; i < out.length; i += 2) {
    out[i] = x + (lerp(A[i], B[i], t) - x0) * sx;
    out[i + 1] = y + h - (lerp(A[i + 1], B[i + 1], t) - y0) * sy;
  }
  return out;
}

// Points to path data. With `int`, coordinates are whole numbers and relative, which keeps files small.
export function path(ch, p, int = false) {
  const { ops } = glyphs[ch];
  let d = '', i = 0;
  if (!int) {
    const f = v => Math.round(v * 100) / 100;
    for (const o of ops) {
      if (o === 'Z') d += 'Z';
      else if (o === 'H') { d += 'H' + f(p[i]); i += 2; }
      else if (o === 'V') { d += 'V' + f(p[i + 1]); i += 2; }
      else if (o === 'Q') { d += `Q${f(p[i])} ${f(p[i + 1])} ${f(p[i + 2])} ${f(p[i + 3])}`; i += 4; }
      else { d += `${o}${f(p[i])} ${f(p[i + 1])}`; i += 2; }
    }
    return d;
  }
  let cx = 0, cy = 0, sx = 0, sy = 0;
  const n = (...v) => v.reduce((s, x, k) => s + (k && x >= 0 ? ' ' : '') + x, '');
  for (const o of ops) {
    if (o === 'Z') { d += 'z'; cx = sx; cy = sy; continue; }
    const X = Math.round(p[i]), Y = Math.round(p[i + 1]);
    if (o === 'M') { d += 'M' + n(X, Y); cx = sx = X; cy = sy = Y; i += 2; }
    else if (o === 'H') { d += 'h' + (X - cx); cx = X; i += 2; }
    else if (o === 'V') { d += 'v' + (Y - cy); cy = Y; i += 2; }
    else if (o === 'L') { d += 'l' + n(X - cx, Y - cy); cx = X; cy = Y; i += 2; }
    else if (o === 'Q') {
      const U = Math.round(p[i + 2]), W = Math.round(p[i + 3]);
      d += 'q' + n(X - cx, Y - cy, U - cx, W - cy); cx = U; cy = W; i += 4;
    }
  }
  return d;
}

// Lay out a block. rows: [{ text, attention, letters: [attention], prior, lead }]
// Every cell tiles the rectangle. Letters sit `pad` inside their cell.
export function layout({ x = 0, y = 0, width, height, rows, temperature = 0.8, rowTemperature = temperature }) {
  const hs = softmax(rows.map(r => r.prior ?? 1), rows.map(r => r.attention ?? 0), rowTemperature);
  let top = y;
  return rows.map((r, k) => {
    const h = hs[k] * height, chars = [...r.text];
    const ws = softmax(chars.map((c, i) => prior(c) * (r.weights ? r.weights[i] : 1)), chars.map((c, i) => (r.letters?.[i] ?? 0) * (c === 'I' ? 0.55 : 1)), temperature);
    let left = x;
    const cells = chars.map((ch, i) => { const w = ws[i] * width, c = { ch, x: left, y: top, w, h }; left += w; return c; });
    const row = { text: r.text, x, y: top, w: width, h, cells };
    top += h;
    return row;
  });
}

// The ink of one cell.
export function ink(cell, pad) {
  const px = Math.min(pad, cell.w * 0.18), py = Math.min(pad, cell.h * 0.18);
  return shape(cell.ch, cell.x + px, cell.y + py, cell.w - 2 * px, cell.h - 2 * py);
}
