// Pulls the heavy capitals out of Mona Sans at its three width masters, so the
// layout engine can interpolate any width without shipping a font to the SVGs.
import * as fontkit from 'fontkit';
import fs from 'node:fs';

const FONT = 'node_modules/@fontsource-variable/mona-sans/files/mona-sans-latin-standard-normal.woff2';
const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789$-%.:/+=&'()_,?!";
const WIDTHS = [75, 100, 125];

const font = fontkit.openSync(FONT);
const masters = WIDTHS.map(wdth => font.getVariation({ wght: 900, wdth }));
const cap = masters[1].glyphForCodePoint(72).path.bbox.maxY;
const out = { cap, glyphs: {} };

for (const ch of CHARS) {
  const paths = masters.map(m => m.glyphForCodePoint(ch.codePointAt(0)).path);
  const cmds = paths.map(p => p.commands);
  if (new Set(cmds.map(c => c.map(x => x.command).join())).size !== 1) throw new Error(`masters differ for ${ch}`);

  // Flatten to absolute points, and note which lines stay horizontal or vertical in every master.
  const ops = [], pts = WIDTHS.map(() => []);
  let prev = WIDTHS.map(() => [0, 0]), start = prev;
  cmds[0].forEach((c, i) => {
    const args = cmds.map(m => m[i].args);
    const last = args.map(a => a.slice(-2));
    const push = () => args.forEach((a, m) => pts[m].push(...a));
    if (c.command === 'closePath') { ops.push('Z'); prev = start; return; }
    if (c.command === 'moveTo') { ops.push('M'); push(); start = last; }
    else if (c.command === 'lineTo') {
      if (last.every((p, m) => p[0] === prev[m][0] && p[1] === prev[m][1])) return;   // zero length everywhere
      const flat = last.every((p, m) => Math.abs(p[1] - prev[m][1]) < 0.01);
      const tall = last.every((p, m) => Math.abs(p[0] - prev[m][0]) < 0.01);
      ops.push(flat ? 'H' : tall ? 'V' : 'L'); push();
    } else if (c.command === 'quadraticCurveTo') { ops.push('Q'); push(); }
    else if (c.command === 'bezierCurveTo') { ops.push('C'); push(); }
    prev = last;
  });
  const box = paths.map(p => { const b = p.bbox; return [b.minX, b.maxX, b.minY, b.maxY].map(v => +v.toFixed(1)); });
  out.glyphs[ch] = { ops: ops.join(''), pts: pts.map(p => p.map(v => +v.toFixed(1))), box };
}
fs.writeFileSync('src/glyphs.json', JSON.stringify(out));
const n = Object.values(out.glyphs);
console.log(`${n.length} glyphs, cap height ${cap}, ${(fs.statSync('src/glyphs.json').size / 1024).toFixed(0)} KB, average ${(n.reduce((a, g) => a + g.ops.length, 0) / n.length).toFixed(0)} segments`);
