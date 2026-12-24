import fs from 'node:fs';
import { gzipSync } from 'node:zlib';
import { film } from './film.mjs';
import { panels } from './panels.mjs';
import { readme } from './words.mjs';

const OUT = 'dist/readme';
const THEMES = {
  // GitHub's own page, text and dark-canvas colours, plus one: the marker.
  dark:  { ink: '#f0f6fc', on: '#0d1117', focus: '#ffc800', canvas: '#0d1117' },
  light: { ink: '#1f2328', on: '#1f2328', focus: '#ffc800', canvas: '#ffffff' },
};
function draw(panel) {
  return (T, theme, k) => {
    const first = panel.scene(0), ghostRows = new Set(panel.ghosts ?? []);
    const glyphs = first.filter(i => i.ch && i.id[0] === 'g');
    const solid = glyphs.filter(g => !ghostRows.has(+g.id.slice(1).split('_')[0])), spectral = glyphs.filter(g => ghostRows.has(+g.id.slice(1).split('_')[0]));
    let defs = '', body = solid.map(g => T.path(g.id)).join('');
    for (const [key, roll] of Object.entries(panel.rolls ?? {})) {
      defs += `<clipPath id="${k}c${key}">${T.path('c' + key)}</clipPath>`;
      body += `<g clip-path="url(#${k}c${key})">${roll.reel.map((_, n) => T.path(`d${key}_${n}`)).join('')}</g>`;
    }
    const ghost = spectral.length ? T.group('ghost', spectral.map(g => T.path(g.id)).join(''), ` fill="${theme.canvas}" stroke="${theme.ink}" stroke-width="13" stroke-linejoin="round" paint-order="stroke"`) : '';
    if (theme.on === theme.ink) return `<defs>${defs}</defs>${T.path('tile', ` fill="${theme.focus}"`)}<g fill="${theme.ink}">${body}</g>${ghost}`;
    return `<defs>${defs}<g id="${k}L">${body}</g><clipPath id="${k}T">${T.path('tile')}</clipPath></defs><use href="#${k}L" fill="${theme.ink}"/>${ghost}${T.path('tile', ` fill="${theme.focus}"`)}<g clip-path="url(#${k}T)"><use href="#${k}L" fill="${theme.on}"/></g>`;
  };
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(`${OUT}/assets`, { recursive: true });
let total = 0;
for (const p of panels) for (const [name, theme] of Object.entries(THEMES)) {
  const { svg, keys } = film({ ...p, theme, draw: draw(p) });
  const file = `${OUT}/assets/${p.name}-${name}.svg`;
  fs.writeFileSync(file, svg);
  total += svg.length;
  console.log(`${p.name}-${name}`.padEnd(18), `${(svg.length / 1024).toFixed(0)} KB`.padStart(7), `${(gzipSync(svg).length / 1024).toFixed(0)} KB zipped`.padStart(14), `${p.seconds}s loop`.padStart(12), `${keys} keyframes`);
}
console.log('total', (total / 1024).toFixed(0), 'KB');
fs.writeFileSync(`${OUT}/README.md`, readme(Object.fromEntries(panels.map(p => [p.name, p.label]))));
