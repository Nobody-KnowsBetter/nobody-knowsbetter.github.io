// The pictures that don't move: share image, icon and avatar. Same engine, one frame.
import fs from 'node:fs';
import { ink, layout, path } from '../src/engine.js';

const YELLOW = '#ffc800', DARK = '#0d1117', LIGHT = '#f0f6fc';
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`;
const rect = (x, y, w, h, fill) => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" fill="${fill}"/>`;
const glyph = (c, pad, fill) => `<path fill="${fill}" d="${path(c.ch, ink(c, pad))}"/>`;

// The name, with attention on the last letter.
const [first, last] = layout({ x: 30, y: 30, width: 1140, height: 570, rowTemperature: 2.1, rows: [{ text: 'HIMANK', attention: 0 }, { text: 'KAUSHIK', attention: 1, letters: [0, 0, 0, 0, 0, 0, 1] }] });
const k = last.cells.at(-1);
const share = svg(1200, 630, rect(0, 0, 1200, 630, DARK) + [...first.cells, ...last.cells.slice(0, -1)].map(c => glyph(c, 5, LIGHT)).join('') + rect(k.x, k.y, k.w, k.h, YELLOW) + glyph(k, 5, DARK));

// That letter alone. GitHub crops avatars to a circle, so it runs off the edge on purpose.
const letter = (size, box) => rect(0, 0, size, size, YELLOW) + glyph({ ch: 'K', x: box[0], y: box[1], w: box[2], h: box[3] }, 0, DARK);
const avatar = svg(1000, 1000, letter(1000, [122, 100, 836, 800])), icon = svg(100, 100, letter(100, [13, 12, 76, 76]));

fs.mkdirSync('dist/stills', { recursive: true });
fs.writeFileSync('dist/stills/og.svg', share);
fs.writeFileSync('dist/stills/avatar.svg', avatar);
fs.writeFileSync('site/public/icon.svg', icon);
