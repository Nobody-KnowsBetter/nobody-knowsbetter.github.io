import { useEffect, useLayoutEffect, useRef } from 'react';
import { Block } from '../src/block.js';
import { ink, layout, path } from '../src/engine.js';
import { BASE, temperature, useCalm } from './state.js';

const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect;

// The same block as plain markup, so the words are there before any script runs.
function still(rows, ratio) {
  const width = 1000, height = width / ratio;
  return layout({ width, height, rows: rows.filter(r => !r.later && (r.prior ?? 1) > 0).map(r => ({ text: r.text, attention: r.a ?? 0 })) })
    .flatMap(row => row.cells.filter(c => c.ch !== ' ').map(c => `<path d="${path(c.ch, ink(c, 4), true)}"/>`)).join('');
}

/**
 * Words that fill a box and share it by attention.
 *
 * rows    [{ id, text, a, prior, ghost, later }]   later: not part of the first picture
 * mark    id of the row to highlight
 * react   what the pointer does: "letters" widens the letter under it, "name" also
 *         gives its row height and moves the marker there, "rows" reports the row
 */
export function Type({ rows, mark = null, react = 'letters', ratio = 2.2, options, fit = true, onRow, onPick, blockRef, className = '' }) {
  const svg = useRef(null), block = useRef(null), first = useRef(null), over = useRef(null), calm = useCalm();
  first.current ??= { __html: still(rows, ratio), box: `0 0 1000 ${1000 / ratio}` };

  useLayout(() => {
    const el = svg.current, b = block.current = new Block(el, options);
    if (blockRef) blockRef.current = b;
    const measure = () => { const r = el.getBoundingClientRect(); if (fit) b.resize({ x: 0, y: 0, w: r.width, h: r.height }); };
    b.calm = calm;
    measure();
    const size = new ResizeObserver(measure), seen = new IntersectionObserver(([e]) => b.show(e.isIntersecting), { rootMargin: '10% 0px' });
    size.observe(el); seen.observe(el);
    const off = temperature.on('change', v => { b.heat = v / BASE; b.touch(); });
    return () => { size.disconnect(); seen.disconnect(); off(); b.destroy(); };
  }, []);

  useLayout(() => {
    const b = block.current, fresh = !b.rows.length;
    b.calm = calm;
    b.set(rows);
    if (react !== 'name') b.mark(mark ? { row: b.row(mark) } : null);
    if (fresh) b.paint();
  });

  const find = e => { const r = svg.current.getBoundingClientRect(); return block.current.at(e.clientX - r.left, e.clientY - r.top, react !== 'letters'); };
  const move = e => {
    const hit = find(e);
    if (!hit || over.current === hit.cell) return;
    const changed = over.current?.row !== hit.row;
    over.current = hit.cell;
    if (react === 'letters') block.current.look(hit.row, hit.cell, { strength: 0.9 });
    if (react === 'rows' && changed) onRow?.(hit.row.id);
    if (react === 'name') onRow?.(hit);
  };
  const leave = () => {
    over.current = null;
    if (react === 'letters') block.current.look(null, null);
    onRow?.(null);
  };

  return (
    <div className={`type ${className}`} {...(react && { onPointerMove: move, onPointerDown: move, onPointerLeave: leave, onPointerCancel: leave })} onClick={onPick && (e => { const hit = find(e); if (hit) onPick(hit.row.id); })}>
      <svg ref={svg} aria-hidden="true" viewBox={first.current.box} preserveAspectRatio="none" dangerouslySetInnerHTML={first.current} />
    </div>
  );
}
