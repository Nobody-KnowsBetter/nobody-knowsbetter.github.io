// A live block of type.
//
// React says what matters: which row, which letter, what the words are. This
// turns that into shapes, one frame at a time, with Motion's springs. Every
// change is a trade: new words, new letters and new digits all take their
// space from the ones they replace, so the block never has a gap in it.
import { animate, cancelFrame, frame, motionValue } from 'motion';
import { ink, path, prior, softmax } from './engine.js';
import { SPRING } from './springs.js';

const NS = 'http://www.w3.org/2000/svg';
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const node = (name, parent, cls) => {
  const el = document.createElementNS(NS, name);
  if (cls) el.setAttribute('class', cls);
  return parent.appendChild(el);
};
const put = (el, d) => { if (el.d !== d) { el.d = d; el.node.setAttribute('d', d); } };
const place = (el, r) => { for (const [k, v] of [['x', r.x], ['y', r.y], ['width', r.w], ['height', r.h]]) el.setAttribute(k, Math.max(0, v).toFixed(2)); };

// Give one item more of the space, up to all of it. The others shrink in
// proportion, which is exactly what raising one score does to a softmax.
function grab(shares, i, amount) {
  if (i < 0 || amount <= 0) return shares;
  const own = mix(shares[i], 1, amount), rest = 1 - shares[i];
  return shares.map((s, k) => (k === i ? own : rest > 0 ? (s * (1 - own)) / rest : 0));
}

let made = 0;

export class Block {
  constructor(svg, { temperature = 0.8, rowTemperature = 0.8 } = {}) {
    Object.assign(this, { svg, temperature, rowTemperature });
    this.rows = [];
    this.box = { x: 0, y: 0, w: 0, h: 0 };
    this.heat = 1;            // the page's temperature control
    this.calm = false;        // reduced motion: change at once
    this.shown = true;        // off screen: don't draw
    this.take = 0;            // how much of the block the focused letter has taken over
    this.spill = 0;           // how far the marker has spread past its letter
    this.hot = null;          // the letter in focus
    this.trip = null;         // where the marker is going

    svg.replaceChildren();
    svg.removeAttribute('viewBox');
    svg.removeAttribute('preserveAspectRatio');
    const id = `tile-${++made}`;
    const clip = node('clipPath', node('defs', svg));
    clip.id = id;
    this.hole = node('rect', clip);
    // Dark letters sit on top of the marker as they are. Light ones have to turn dark where it
    // covers them, so they get a second copy, clipped to the marker. The stylesheet picks one.
    this.under = node('rect', svg, 'under');
    this.layer = { ink: node('g', svg, 'ink'), ghost: node('g', svg, 'ghost') };
    this.tile = node('rect', svg, 'tile');
    this.layer.over = node('g', svg, 'over');
    this.layer.over.setAttribute('clip-path', `url(#${id})`);

    this.paint = this.paint.bind(this);
    this.touch = () => frame.render(this.paint);
    this.front = this.value(1);
    this.back = this.value(1);
    this.breath = this.value(0);
  }

  value(v) { const m = motionValue(v); m.goal = v; m.on('change', this.touch); return m; }

  spring(m, to, kind = 'move', then) {
    if (m.goal === to) return;
    m.goal = to;
    if (this.calm || !this.shown) { m.jump(to); this.touch(); then?.(); return; }
    animate(m, to, { type: 'spring', ...SPRING[kind], restDelta: 0.0005, restSpeed: 0.005, onComplete: then });
  }

  /* ------------------------------------------------------------- the words */

  // rows: [{ id, text, a: attention, prior, ghost }]
  set(rows) {
    const fresh = !this.rows.length, live = new Set(rows.map(r => r.id));
    const next = rows.map(want => {
      let row = this.rows.find(r => r.id === want.id);
      if (!row) {
        row = { id: want.id, cells: [], extra: 0, scale: 1, x: 0, y: 0, w: 0, h: 0, prior: this.value(fresh ? want.prior ?? 1 : 0), attention: this.value(fresh ? want.a ?? 0 : 0) };
        row.ghost = !!want.ghost;
        for (const ch of want.text) row.cells.push(this.cell(row, ch, 1));
        row.text = want.text;
      }
      row.dead = false;
      row.rest = want.rest ?? want.a ?? 0;   // its attention with nobody hovering
      if (row.text !== want.text) this.retype(row, want.text);
      this.spring(row.prior, want.prior ?? 1, want.spring);
      this.spring(row.attention, want.a ?? 0);
      return row;
    });
    // Rows that are no longer wanted stay where they are until they have given up their space.
    this.rows.forEach((row, i) => {
      if (live.has(row.id)) return;
      next.splice(i ? next.indexOf(this.rows[i - 1]) + 1 : 0, 0, row);
      if (row.dead) return;
      row.dead = true;
      this.spring(row.prior, 0, 'lead', () => {
        if (!row.dead) return;
        row.cells.forEach(c => this.drop(c));
        this.rows = this.rows.filter(r => r !== row);
        this.touch();
      });
    });
    this.rows = next;
    this.spring(this.breath, rows.some(r => r.ghost) ? 1 : 0, 'soft');
    this.touch();
  }

  row(id) { return this.rows.find(r => r.id === id && !r.dead); }

  cell(row, ch, weight) {
    return { ch, was: null, x: 0, y: 0, w: 0, h: 0, weight: this.value(weight), focus: this.value(0), turn: this.value(1), els: [this.pen(row, ch), null] };
  }
  pen(row, ch) {
    if (ch === ' ') return null;
    return { main: { node: node('path', row.ghost ? this.layer.ghost : this.layer.ink), d: '' }, over: row.ghost ? null : { node: node('path', this.layer.over), d: '' } };
  }
  lift(pen) { pen?.main.node.remove(); pen?.over?.node.remove(); }
  drop(cell) { cell.els.forEach(p => this.lift(p)); }

  // Same length: characters turn over in place. Otherwise letters squeeze in and out.
  retype(row, text) {
    const old = row.cells.filter(c => !c.dead), chars = [...text];
    row.text = text;
    chars.forEach((ch, i) => {
      const c = old[i];
      if (!c) { const add = this.cell(row, ch, 0); row.cells.splice(row.cells.indexOf(old.at(-1)) + 1 + (i - old.length), 0, add); this.spring(add.weight, 1); return; }
      if (c.ch === ch) return;
      this.lift(c.els[1]);
      c.els = [this.pen(row, ch), c.els[0]];
      c.was = c.ch; c.ch = ch;
      c.turn.jump(0); c.turn.goal = 0;
      this.spring(c.turn, 1, 'roll', () => { this.lift(c.els[1]); c.els[1] = null; c.was = null; });
    });
    old.slice(chars.length).forEach(c => {
      c.dead = true;
      this.spring(c.weight, 0, 'lead', () => { this.drop(c); row.cells = row.cells.filter(k => k !== c); this.touch(); });
    });
  }

  /* ------------------------------------------------------------ attention */

  // Put one letter in focus. With `rows`, its row takes height as well and the marker follows it.
  look(row, cell, { rows = false, strength = 1 } = {}) {
    this.hot = cell ? { row, cell } : null;
    for (const r of this.rows) {
      if (rows) this.spring(r.attention, cell && r === row ? 1 : 0);
      for (const c of r.cells) this.spring(c.focus, c === cell ? strength : 0);
    }
    if (rows) this.mark(cell ? { row, cell } : null);
  }

  // Which letter is under a point. It asks the block as it would be with nothing in
  // focus, so a letter that grows can never push itself out from under the pointer.
  at(px, py, still = true) {
    const { x, y, w, h } = this.box;
    const rows = this.rows.filter(r => !r.dead && r.prior.goal > 0 && r.scale > 0);
    if (!rows.length || w <= 0) return null;
    const slot = (list, shares, f) => { let sum = 0; return list.find((_, i) => (sum += shares[i]) > f) ?? list.at(-1); };
    const row = still ? slot(rows, softmax(rows.map(r => r.prior.goal), rows.map(r => r.rest), this.rowTemperature * this.heat), clamp((py - y) / h, 0, 0.9999)) : rows.find(r => py >= r.y && py < r.y + r.h) ?? rows.at(-1);
    const cells = row.cells.filter(c => !c.dead);
    let cell = slot(cells, softmax(cells.map(c => prior(c.ch)), []), clamp((px - x) / w, 0, 0.9999));
    if (cell.ch === ' ') cell = cells[cells.indexOf(cell) + 1] ?? cells[0];
    return { row, cell };
  }

  // Send the marker to a letter, to a whole row, or away. Its front edge is quicker than
  // its back edge, so it stretches on the way.
  mark(target) {
    const goal = target ? target.cell ?? target.row : null;
    if (goal === (this.trip?.goal ?? null)) return;
    const old = this.trip, settled = this.front.get() > 0.98 && this.back.get() > 0.98;
    const seen = this.last && this.last.w > 0.5 && this.last.h > 0.5 ? { ...this.last } : null;
    let from, to;
    if (goal) {
      to = () => goal;
      from = !seen ? () => ({ x: goal.x, y: goal.y, w: 0, h: goal.h }) : settled && old?.goal ? () => old.goal : () => seen;
    } else {
      const prev = old?.goal;
      if (!prev) return;
      from = () => prev;
      to = () => ({ x: prev.x + prev.w, y: prev.y, w: 0, h: prev.h });
    }
    const f = from(), t = to();
    this.trip = { goal, from, to, right: !seen || t.x + t.w >= f.x + f.w - 1, down: !seen || t.y + t.h >= f.y + f.h - 1 };
    for (const [edge, kind] of [[this.front, 'lead'], [this.back, goal ? 'trail' : 'lead']]) { edge.jump(0); edge.goal = 0; this.spring(edge, 1, kind); }
  }

  /* -------------------------------------------------------------- a frame */

  resize(box) { this.box = box; this.touch(); }
  show(on) { this.shown = on; if (on) this.touch(); }
  destroy() {
    this.shown = false;
    cancelFrame(this.paint);
    [this.front, this.back, this.breath, ...this.rows.flatMap(r => [r.prior, r.attention, ...r.cells.flatMap(c => [c.weight, c.focus, c.turn])])].forEach(v => v.destroy());
    this.svg.replaceChildren();
  }

  measure(time) {
    const { x, y, w, h } = this.box, sigh = this.calm ? 0 : this.breath.get();
    const hs = grab(
      softmax(this.rows.map(r => Math.max(0, r.prior.get()) * r.scale), this.rows.map(r => r.attention.get() + r.extra), this.rowTemperature * this.heat),
      this.hot ? this.rows.indexOf(this.hot.row) : -1, this.take * (this.keep ?? 1));
    let top = y;
    this.rows.forEach((row, k) => {
      Object.assign(row, { x, y: top, w, h: hs[k] * h });
      top += row.h;
      const cells = row.cells, n = cells.length;
      const wish = cells.map(c => Math.max(0, c.weight.get()) * (c.was === null ? prior(c.ch) : mix(prior(c.was), prior(c.ch), clamp(c.turn.get()))));
      const care = cells.map((c, i) => (c.focus.get() + (row.ghost ? 0.62 * sigh * (0.5 + 0.5 * Math.sin(2 * Math.PI * (time / 2600 - (i / n) * 0.9 - k * 0.22))) : 0)) * (c.ch === 'I' ? 0.55 : 1));
      const ws = grab(softmax(wish, care, this.temperature * this.heat), this.hot?.row === row ? cells.indexOf(this.hot.cell) : -1, this.take);
      let left = x;
      cells.forEach((c, i) => { Object.assign(c, { x: left, y: row.y, w: ws[i] * w, h: row.h }); left += c.w; });
    });
  }

  marker() {
    if (!this.trip) return null;
    const { from, to, right, down } = this.trip, f = from(), t = to(), a = this.front.get(), b = this.back.get();
    const l = mix(f.x, t.x, right ? b : a), r = mix(f.x + f.w, t.x + t.w, right ? a : b);
    const u = mix(f.y, t.y, down ? b : a), d = mix(f.y + f.h, t.y + t.h, down ? a : b);
    const { x, y, w, h } = this.box;
    const L = clamp(l, x, x + w), T = clamp(u, y, y + h);
    return { x: L, y: T, w: Math.max(0, clamp(r, x, x + w) - L), h: Math.max(0, clamp(d, y, y + h) - T) };
  }

  paint() {
    const { w, h } = this.box;
    if (!this.shown || w <= 0 || h <= 0) return;
    const time = performance.now();
    this.measure(time);

    let m = this.last = this.marker();
    if (m && this.spill > 0) {
      const { width: W, height: H } = this.svg.getBoundingClientRect(), s = this.spill;
      m = { x: mix(m.x, 0, s), y: mix(m.y, 0, s), w: mix(m.w, W, s), h: mix(m.h, H, s) };
    }
    const none = { x: 0, y: 0, w: 0, h: 0 };
    for (const el of [this.under, this.tile, this.hole]) place(el, m ?? none);

    const pad = Math.max(1.5, w * 0.004);
    for (const row of this.rows) for (const c of row.cells) {
      const turn = c.was === null ? 1 : clamp(c.turn.get());
      const parts = [[c.els[0], c.ch, c.y + c.h * (1 - turn), c.h * turn], [c.els[1], c.was, c.y, c.h * (1 - turn)]];
      for (const [pen, ch, y, high] of parts) {
        if (!pen) continue;
        const d = high < 0.6 || c.w < 0.4 ? '' : path(ch, ink({ ch, x: c.x, y, w: c.w, h: high }, pad));
        put(pen.main, d);
        if (pen.over) put(pen.over, m && c.x < m.x + m.w && c.x + c.w > m.x && y < m.y + m.h && y + high > m.y ? d : '');
      }
    }
    if (!this.calm && this.breath.get() > 0.01) this.touch();   // ghosts never hold still
  }
}
