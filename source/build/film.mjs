// Turns a scene into an animated SVG that needs no JavaScript.
//
// GitHub strips scripts from READMEs, so Motion can't run there. Instead every
// move is simulated here with Motion's own spring solver, sampled at 60 frames
// a second, and thinned to the few keyframes that keep each outline within a
// quarter of a pixel of the real thing.
import { spring } from 'motion';
import { path } from '../src/engine.js';
import { SPRING } from '../src/springs.js';

export { SPRING };

// A value over time: starts at `initial`, then springs to each [seconds, target, spring] in turn.
export function track(initial, moves = []) {
  const legs = [];
  let from = initial, velocity = 0;
  moves.forEach(([t, to, kind = 'move'], i) => {
    const s = typeof kind === 'string' ? SPRING[kind] : kind;
    const gen = spring({ keyframes: [from, to], velocity, ...s, restDelta: 0.0005, restSpeed: 0.005 });
    legs.push({ t, gen, to });
    const next = moves[i + 1];
    if (next) {
      const ms = (next[0] - t) * 1000, a = gen.next(ms), b = gen.next(ms - 1);
      from = a.done ? to : a.value; velocity = a.done ? 0 : (a.value - b.value) * 1000;
    }
  });
  return t => {
    let leg = null;
    for (const l of legs) if (t >= l.t) leg = l; else break;
    if (!leg) return initial;
    const r = leg.gen.next((t - leg.t) * 1000);
    return r.done ? leg.to : r.value;
  };
}

// Keep only the samples a straight line can't stand in for.
function thin(series, tol) {
  const keep = new Set([0, series.length - 1]);
  const stack = [[0, series.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    if (b - a < 2) continue;
    const A = series[a], B = series[b];
    let worst = 0, at = -1;
    for (let k = a + 1; k < b; k++) {
      const f = (k - a) / (b - a), V = series[k];
      for (let c = 0; c < V.length; c++) {
        const e = Math.abs(V[c] - (A[c] + (B[c] - A[c]) * f));
        if (e > worst) { worst = e; at = k; }
      }
    }
    if (worst > tol) { keep.add(at); stack.push([a, at], [at, b]); }
  }
  return [...keep].sort((x, y) => x - y);
}

const rectPath = v => { const [x, y, w, h] = v.map(Math.round); return `M${x} ${y}h${w}v${h}h${-w}z`; };
const num = v => +v.toFixed(3);

// scene(t) returns [{ id, ch, p } | { id, rect: [x,y,w,h] } | { id, opacity }], always in the same order.
export function film({ width, height, seconds, scene, still, theme, draw, label, tol = 1.3, fps = 60 }) {
  const frames = Math.round(seconds * fps);
  const rows = Array.from({ length: frames + 1 }, (_, i) => scene(i === frames ? 0 : i / fps, i === frames));
  const first = rows[0];
  const el = {}, fixed = {}, stillScene = scene(still);
  let keys = 0;

  first.forEach((item, k) => {
    const vec = r => r[k].p ?? r[k].rect ?? [r[k].opacity * 100];
    const data = v => item.ch ? path(item.ch, v, true) : item.rect ? rectPath(v) : num(v[0] / 100);
    const series = rows.map(vec);
    const at = thin(series, item.ch || item.rect ? tol : 1.5);
    const values = at.map(i => data(series[i]));
    const attr = item.opacity != null ? 'opacity' : 'd';
    if (new Set(values).size === 1) el[item.id] = { attr: `${attr}="${values[0]}"`, anim: '' };
    else {
      keys += at.length;
      const times = at.map(i => +(i / frames).toFixed(4));
      times[times.length - 1] = 1;
      el[item.id] = { attr: `${attr}="${values[0]}"`, anim: `<animate attributeName="${attr}" dur="${seconds}s" repeatCount="indefinite" keyTimes="${times.join(';')}" values="${values.join(';')}"/>` };
    }
    fixed[item.id] = { attr: `${attr}="${data(vec(stillScene))}"`, anim: '' };
  });

  const tag = (set) => ({
    path: (id, extra = '') => set[id].anim ? `<path ${set[id].attr}${extra}>${set[id].anim}</path>` : `<path ${set[id].attr}${extra}/>`,
    group: (id, inner, extra = '') => `<g ${set[id].attr}${extra}>${set[id].anim}${inner}</g>`,
  });
  const live = draw(tag(el), theme, 'a'), rest = draw(tag(fixed), theme, 'b');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="${label}"><style>.r{display:none}@media (prefers-reduced-motion:reduce){.m{display:none}.r{display:inline}}</style><g class="m">${live}</g><g class="r">${rest}</g></svg>`;
  return { svg, keys };
}
