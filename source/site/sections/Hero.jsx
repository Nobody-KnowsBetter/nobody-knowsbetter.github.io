import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useMotionValueEvent, useScroll, useSpring } from 'motion/react';
import { Type } from '../Type.jsx';
import { Link, Slider } from '../ui.jsx';
import { temperature, useCalm } from '../state.js';
import { DEV, GITHUB, PROJECTS } from '../links.js';

const useLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect;
const NAME = [{ id: 'first', text: 'HIMANK' }, { id: 'last', text: 'KAUSHIK' }];
const SAID = [{ id: 'said0', text: 'OPEN MODELS' }, { id: 'said1', text: 'ON YOUR' }, { id: 'said2', text: 'OWN MACHINE' }];
const TOUR = [['first', 0], ['first', 2], ['first', 3], ['first', 4], ['first', 5], ['last', 0], ['last', 1], ['last', 2], ['last', 3], ['last', 4], ['last', 6]];
const OPTIONS = { rowTemperature: 2.1 };

const mix = (a, b, t) => a + (b - a) * t;
const ramp = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a)));
const ease = t => t * t * (3 - 2 * t);
const between = (a, b, t) => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), w: mix(a.w, b.w, t), h: mix(a.h, b.h, t) });

export function Hero() {
  const wrap = useRef(null), stage = useRef(null), strip = useRef(null), block = useRef(null), rested = useRef(0);
  const [peek, setPeek] = useState(null), [heat, setHeat] = useState(temperature.get());
  const calm = useCalm();
  const { scrollYProgress } = useScroll({ target: wrap, offset: ['start start', 'end end'] });
  const at = useSpring(scrollYProgress, { stiffness: 260, damping: 42, restDelta: 0.0004 });

  const look = (id, i) => { const b = block.current, row = b.row(id); if (row) b.look(row, row.cells[i], { rows: true }); };

  // Scrolling hands the whole screen to the letter in focus, then to the sentence.
  const pose = v => {
    const b = block.current; if (!b || !stage.current) return;
    const { width: W, height: H } = stage.current.getBoundingClientRect(), m = strip.current.offsetLeft, floor = strip.current.offsetHeight;
    const take = ease(ramp(v, 0.02, 0.34)), hand = ease(ramp(v, 0.42, 0.62)), read = ramp(v, 0.64, 0.96) * 2;
    if (v > 0.01 && !b.hot) look('last', 6);
    b.take = take; b.keep = 1 - hand; b.spill = ease(ramp(v, 0.04, 0.34));
    for (const r of b.rows) {
      const k = SAID.findIndex(s => s.id === r.id);
      r.scale = k >= 0 ? hand : r === b.hot?.row ? 1 - hand : 1 - take;
      r.extra = k < 0 ? 0 : 2.6 * Math.max(0, 1 - Math.abs(read - k)) * hand;
    }
    const inset = { x: m, y: m, w: W - 2 * m, h: H - floor - 3 * m }, full = { x: 0, y: 0, w: W, h: H }, page = { x: m, y: m, w: W - 2 * m, h: H - 2 * m };
    b.resize(hand > 0 ? between(full, page, hand) : between(inset, full, take));
    const fade = 1 - ramp(v, 0.015, 0.09);
    strip.current.style.opacity = fade;
    strip.current.style.visibility = fade ? '' : 'hidden';
  };
  useMotionValueEvent(at, 'change', v => pose(calm ? 0 : v));

  useLayout(() => {
    const now = () => pose(calm ? 0 : at.get());
    now(); block.current.paint();
    const size = new ResizeObserver(now);
    size.observe(stage.current); size.observe(strip.current);
    return () => size.disconnect();
  }, [calm]);

  // With nobody at the pointer, attention walks through the name by itself.
  useEffect(() => {
    if (calm) { look('last', 6); return; }
    let n = 0;
    const step = () => {
      if (document.hidden || at.get() > 0.01 || peek || Date.now() < rested.current) return;
      look(...TOUR[n++ % TOUR.length]);
    };
    const first = setTimeout(step, 350), id = setInterval(step, 1150);
    return () => { clearTimeout(first); clearInterval(id); };
  }, [calm, peek]);

  // Type a letter and attention goes to it.
  useEffect(() => {
    let last = null;
    const press = e => {
      if (e.metaKey || e.ctrlKey || e.altKey || at.get() > 0.01 || e.target.closest?.('input:not([type=range]), textarea, select')) return;
      const spots = NAME.flatMap(r => [...r.text].map((ch, i) => [r.id, i, ch])).filter(s => s[2] === e.key.toUpperCase());
      if (!spots.length) return;
      last = spots[(spots.findIndex(s => s === last || (last && s[0] === last[0] && s[1] === last[1])) + 1) % spots.length];
      rested.current = Date.now() + 2500;
      look(last[0], last[1]);
    };
    window.addEventListener('keydown', press);
    return () => window.removeEventListener('keydown', press);
  }, []);

  useLayout(() => { const b = block.current; b.mark(peek ? { row: b.row(peek) } : b.hot); }, [peek]);

  const rows = [
    ...NAME.map(r => ({ ...r, prior: peek ? 0 : 1 })),
    ...PROJECTS.map(([id, name]) => ({ id, text: name.toUpperCase(), prior: peek === id ? 1 : 0, spring: 'lead' })),
    ...SAID.map(r => ({ ...r, later: true })),
  ];
  return (
    <header ref={wrap} className="hero">
      <h1 className="hidden">Himank Kaushik</h1>
      <div ref={stage} className="screen">
        <Type rows={rows} react="name" options={OPTIONS} fit={false} blockRef={block} ratio={2.4}
          onRow={hit => { if (hit && at.get() < 0.01 && !peek) { rested.current = Date.now() + 2500; block.current.look(hit.row, hit.cell, { rows: true }); } }} />
        <div ref={strip} className="strip">
          <div>
            <p className="lead">Full-stack developer in Delhi. I build developer tools on local, open-weight models.</p>
            <p className="links"><Link href={GITHUB}>GitHub</Link><Link href={DEV}>Writing on DEV</Link></p>
          </div>
          <nav aria-label="Projects">
            <ul>{PROJECTS.map(([id, name]) => <li key={id}><Link href={`#${id}`} onPointerEnter={e => e.pointerType === 'mouse' && setPeek(id)} onPointerLeave={() => setPeek(null)} onFocus={e => e.target.matches(':focus-visible') && setPeek(id)} onBlur={() => setPeek(null)}>{name}</Link></li>)}</ul>
          </nav>
          <div className="heat">
            <Slider label="Temperature" min={0.2} max={3} step={0.05} value={heat} show={v => v.toFixed(2)} onChange={v => { setHeat(v); temperature.set(v); }} />
            <p>The letters share space the way a language model shares attention. Turn it down and one takes everything.</p>
          </div>
        </div>
      </div>
      {calm && <div className="sentence"><Type rows={SAID} react={null} ratio={1.6} /></div>}
      <p className="hidden">Open models on your own machine.</p>
    </header>
  );
}
