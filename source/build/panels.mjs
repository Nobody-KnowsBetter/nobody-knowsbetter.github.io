// Every picture in the README, as a scene on the shared engine.
import { layout, ink } from '../src/engine.js';
import { track, SPRING } from './film.mjs';
import { spring } from 'motion';

const W = 2000, PAD = 8;
const lerp = (a, b, t) => a + (b - a) * t;
const unit = kind => { const g = spring({ keyframes: [0, 1], ...SPRING[kind], restDelta: 0.0005, restSpeed: 0.005 }); return s => { if (s <= 0) return 0; const r = g.next(s * 1000); return r.done ? 1 : r.value; }; };
const S = { lead: unit('lead'), trail: unit('trail'), move: unit('move') };

const letters = (rows, skip = () => false) => rows.flatMap((row, r) => row.cells.flatMap((c, i) => c.ch === ' ' || skip(r, i) ? [] : [{ id: `g${r}_${i}`, ch: c.ch, p: ink(c, PAD) }]));

// Marker edges, as a blend from one box to another. The side facing the direction of travel goes first.
function glide(from, to, s) {
  const right = to.x + to.w >= from.x + from.w, down = to.y + to.h >= from.y + from.h;
  const a = S.lead(s), b = S.trail(s);
  const L = lerp(from.x, to.x, right ? b : a), R = lerp(from.x + from.w, to.x + to.w, right ? a : b);
  const T = lerp(from.y, to.y, down ? b : a), B = lerp(from.y + from.h, to.y + to.h, down ? a : b);
  return [Math.max(0, L), Math.max(0, T), Math.max(0, Math.min(W, R) - Math.max(0, L)), Math.max(0, B - T)];
}
// A highlighter stroke across a row: in from the left, out to the right.
const swipe = (row, open, shut) => { const l = Math.min(1, Math.max(0, shut)) * W, r = Math.min(1, Math.max(0, open)) * W; return [l, row.y, Math.max(0, r - l), row.h]; };

/* ------------------------------------------------------------------ the name */
function hero() {
  const height = 960, step = 1.15;
  const words = ['HIMANK', 'KAUSHIK'];
  const stops = [[0, 0], [0, 2], [0, 3], [0, 4], [0, 5], [1, 0], [1, 1], [1, 2], [1, 3], [1, 4], [1, 6]];
  const seconds = +(stops.length * step).toFixed(2), last = stops.length - 1;
  const same = (a, b) => a[0] === b[0] && a[1] === b[1];
  const att = words.map((w, r) => [...w].map((_, c) => {
    const moves = [];
    stops.forEach((s, k) => { const prev = stops[k ? k - 1 : last]; if (same(s, [r, c])) moves.push([k * step, 1]); else if (same(prev, [r, c])) moves.push([k * step, 0]); });
    return track(same(stops[last], [r, c]) ? 1 : 0, moves);
  }));
  const rowAtt = words.map((_, r) => {
    const moves = [];
    stops.forEach((s, k) => { const prev = stops[k ? k - 1 : last]; if (s[0] !== prev[0]) moves.push([k * step, s[0] === r ? 1 : 0]); });
    return track(stops[last][0] === r ? 1 : 0, moves);
  });
  const scene = t => {
    const rows = layout({ width: W, height, rowTemperature: 2.1, rows: words.map((text, r) => ({ text, attention: rowAtt[r](t), letters: att[r].map(f => f(t)) })) });
    const k = Math.min(last, Math.floor(t / step + 1e-9)), at = s => rows[s[0]].cells[s[1]];
    return [...letters(rows), { id: 'tile', rect: glide(at(stops[k ? k - 1 : last]), at(stops[k]), t - k * step) }];
  };
  return { name: 'hero', width: W, height, seconds, scene, still: 2 * step + 1.1,
    label: 'Himank Kaushik' };
}

/* ------------------------------------------------- blocks whose rows trade height */
// rows: [{ text, a: track, prior?: track, weights?: [track] }], tile(rows, t) -> rect
function stack({ name, height, seconds, still, rows, tile, rolls = {}, ghosts = [], ghost, temperature = 0.8, label }) {
  const scene = t => {
    const L = layout({ width: W, height, rowTemperature: 0.8, temperature, rows: rows.map(r => ({
      text: r.text, attention: r.a(t), prior: r.prior ? Math.max(0, r.prior(t)) : 1,
      weights: r.weights?.map(f => Math.max(0, f(t))), letters: r.letters?.(t) })) });
    const out = letters(L, (r, i) => rolls[`${r}_${i}`]);
    for (const [key, roll] of Object.entries(rolls)) {
      const [r, i] = key.split('_').map(Number), c = L[r].cells[i], at = roll.at(t);
      roll.reel.forEach((ch, n) => out.push({ id: `d${key}_${n}`, ch, p: ink({ ...c, ch, y: c.y + (n - at) * c.h }, PAD) }));
      out.push({ id: `c${key}`, rect: [c.x, L[r].y, c.w, L[r].h] });
    }
    if (ghost) out.push({ id: 'ghost', opacity: Math.min(1, Math.max(0, ghost(t))) });
    out.push({ id: 'tile', rect: tile ? tile(L, t) : [0, 0, 0, 0] });
    return out;
  };
  return { name, width: W, height, seconds, scene, still, rolls, ghosts, label };
}
const plain = v => () => v;

function docguard() {
  const open = track(0, [[3.9, 1, 'lead']]), shut = track(0, [[6.3, 1, 'lead']]);
  const code = track(0, [[2.2, 1, 'roll'], [7.6, 2, 'roll']]), docs = track(0, [[5.7, 1, 'roll'], [7.7, 2, 'roll']]);
  return stack({ name: 'docguard', height: 800, seconds: 9.6, still: 5.2, label: 'DocGuard. Code says 90. Docs say 30, marked, then corrected to 90.',
    rows: [
      { text: 'DOCGUARD', a: track(1, [[1.5, 0], [7.5, 1]]) },
      { text: 'CODE SAYS 30', a: track(0, [[1.5, 1], [3.6, 0.1], [7.5, 0]]) },
      { text: 'DOCS SAY 30', a: track(0, [[3.6, 1.1], [7.5, 0]]) }],
    rolls: { '1_10': { reel: ['3', '9', '3'], at: code }, '2_9': { reel: ['3', '9', '3'], at: docs } },
    tile: (L, t) => swipe(L[2], open(t), shut(t)) });
}

function codesage() {
  // From the sample review in the CodeSage README. It reads down to the None check, then goes back
  // to the line that used the value too early.
  const open = track(0, [[4.35, 1, 'lead']]), shut = track(0, [[6.9, 1, 'lead']]);
  return stack({ name: 'codesage', height: 800, seconds: 8.8, still: 5.6, label: 'CodeSage reads three lines of code, reaches the None check, then goes back and marks user_id = u.id, which already crashed.',
    rows: [
      { text: 'CODESAGE', a: track(1, [[1.4, 0], [7.2, 1]]) },
      { text: 'U = DECODE_TOKEN(T)', a: track(0, [[1.4, 0.9], [2.2, 0]]) },
      { text: 'USER_ID = U.ID', a: track(0, [[2.2, 0.9], [3.0, 0], [4.1, 1.15], [7.2, 0]]) },
      { text: 'IF U IS NONE', a: track(0, [[3.0, 1], [4.1, 0]]) }],
    tile: (L, t) => swipe(L[2], open(t), shut(t)) });
}

function hauntshell() {
  const said = ['THE GHOSTS', 'OF DELETED COMMITS', 'WAIT IN THE SHADOWS'];
  const open = track(0, [[1.55, 1, 'lead']]), shut = track(0, [[3.1, 1, 'lead']]);
  const breath = track(0, [[3.6, 1, 'soft'], [8.6, 0, 'soft']]);
  const ripple = (n, r) => t => Array.from({ length: n }, (_, i) => breath(t) * 0.62 * (0.5 + 0.5 * Math.sin(2 * Math.PI * (t / 2.6 - i / n * 0.9 - r * 0.22))));
  return stack({ name: 'hauntshell', height: 800, seconds: 11.2, still: 5.6, label: 'HauntShell answers git reset --hard: the ghosts of deleted commits wait in the shadows.',
    rows: [
      { text: 'HAUNTSHELL', a: track(1, [[1.4, 0.05], [9.2, 1]]) },
      { text: 'GIT RESET --HARD', a: track(0, [[1.4, 1], [3.1, 0]]) },
      ...said.map((text, r) => ({ text, a: plain(0.62), prior: track(0, [[3.1 + r * 0.22, 1, 'move'], [9.2, 0, 'lead']]), letters: ripple(text.length, r) }))],
    ghosts: [2, 3, 4], ghost: track(0, [[3.1, 1, 'soft'], [9.0, 0, 'lead']]),
    tile: (L, t) => swipe(L[1], open(t), shut(t)) });
}

function engageiq() {
  const states = ['ENGAGED', 'PASSIVE', 'DISTRACTED', 'DROWSY', 'CONFUSED'];
  const hops = [[1.5, 1], [3.3, 2], [4.5, 4], [6.4, 1]];
  const att = states.map((_, i) => { const r = i + 1, m = []; hops.forEach(([t, to], k) => { if (to === r) m.push([t, 1.12]); else if (k && hops[k - 1][1] === r) m.push([t, 0]); }); if (hops.at(-1)[1] === r) m.push([8.6, 0]); return track(0, m); });
  const open = track(0, [[1.6, 1, 'lead']]), shut = track(0, [[8.4, 1, 'lead']]);
  return stack({ name: 'engageiq', height: 800, seconds: 10.2, still: 5.8, label: 'EngageIQ. A student goes from engaged to passive to drowsy, then back to engaged.',
    rows: [{ text: 'ENGAGEIQ', a: track(1, [[1.5, 0], [8.6, 1]]) }, ...states.map((text, i) => ({ text, a: att[i] }))],
    tile: (L, t) => {
      let k = 0; hops.forEach(([at], i) => { if (t >= at) k = i; });
      if (k === 0) return swipe(L[1], open(t), 0);
      if (t >= 8.4) return swipe(L[1], 1, shut(t));
      return glide(L[hops[k - 1][1]], L[hops[k][1]], t - hops[k][0]);
    } });
}

function infrabay() {
  const floors = ['HANDOVER', 'FINISH', 'WATER + POWER', 'WALLS', 'FOUNDATIONS'];
  const n = floors.length, at = i => 1.3 + (n - 1 - i) * 0.62;
  const open = track(0, [[4.9, 1, 'lead']]), shut = track(0, [[7.1, 1, 'lead']]);
  return stack({ name: 'infrabay', height: 800, seconds: 9.2, still: 6.2, label: 'InfraBay. A house goes up in order: foundations, walls, water and power, finish, handover.',
    rows: [{ text: 'INFRABAY', a: plain(0.25) }, ...floors.map((text, i) => ({ text, a: track(0, i ? [[at(i), 0.75, 'drop'], [at(i) + 0.62, 0, 'move']] : [[at(i), 0.75, 'drop'], [4.8, 1], [7.3, 0]]), prior: track(0, [[at(i), 1, 'drop'], [7.4, 0, 'lead']]) }))],
    tile: (L, t) => swipe(L[1], open(t), shut(t)) });
}

function accord() {
  const open = track(0, [[2.9, 1, 'lead']]), shut = track(0, [[5.3, 1, 'lead']]);
  return stack({ name: 'accord', height: 800, seconds: 8.8, still: 4.2, label: 'Accord Project. The request author=a%00b answered 500. With the fix it answers 400.',
    rows: [
      { text: 'ACCORD PROJECT', a: track(1, [[1.4, 0], [6.9, 1]]) },
      { text: 'AUTHOR=A%00B', a: track(0, [[1.4, 1], [2.7, 0.1], [6.9, 0]]) },
      { text: '500', a: track(0, [[2.7, 1.7], [6.9, 0]]) }],
    rolls: { '2_0': { reel: ['5', '4', '5'], at: track(0, [[4.9, 1, 'roll'], [7.0, 2, 'roll']]) } },
    tile: (L, t) => swipe(L[2], open(t), shut(t)) });
}

function closing() {
  const open = track(0, [[3.0, 1, 'lead']]), shut = track(0, [[7.0, 1, 'lead']]);
  return stack({ name: 'closing', height: 720, seconds: 8.4, still: 5, label: 'Nobody knows better',
    rows: [
      { text: 'NOBODY', a: track(0, [[0.4, 1], [1.6, 0]]) },
      { text: 'KNOWS', a: track(0, [[1.6, 1], [2.8, 0]]) },
      { text: 'BETTER', a: track(0, [[2.8, 1.15], [7.1, 0]]) }],
    tile: (L, t) => swipe(L[2], open(t), shut(t)) });
}

export const panels = [hero, docguard, codesage, hauntshell, engageiq, infrabay, accord, closing].map(f => f());
