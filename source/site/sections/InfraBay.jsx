import { useRef, useState } from 'react';
import { useMotionValueEvent, useScroll } from 'motion/react';
import { Type } from '../Type.jsx';
import { Link } from '../ui.jsx';
import { GITHUB } from '../links.js';
import { useCalm } from '../state.js';

const FLOORS = ['HANDOVER', 'FINISH', 'WATER + POWER', 'WALLS', 'FOUNDATIONS'];

// Scroll builds the house, one stage at a time, from the ground up.
export function InfraBay() {
  const wrap = useRef(null), calm = useCalm(), [scrolled, setScrolled] = useState(0);
  const { scrollYProgress } = useScroll({ target: wrap, offset: ['start start', 'end end'] });
  useMotionValueEvent(scrollYProgress, 'change', v => setScrolled(Math.min(5, Math.max(0, Math.floor((v - 0.04) / 0.155)))));
  const built = calm ? 5 : scrolled;
  return (
    <section ref={wrap} id="infrabay" className="project build" aria-labelledby="infrabay-name">
      <h2 id="infrabay-name" className="hidden">InfraBay</h2>
      <div className="screen">
        <div className="stage">
          <Type mark={built === 5 ? 'HANDOVER' : null} rows={[
            { id: 'name', text: 'INFRABAY', a: 0.3 },
            ...FLOORS.map((text, i) => { const n = FLOORS.length - i; return { id: text, text, prior: built >= n ? 1 : 0, a: built === n ? 0.9 : 0, spring: 'drop' }; }),
          ]} />
        </div>
        <div className="words">
          <div className="about"><p>InfraBay is a marketplace for building a house: hire workers by rating, buy materials, rent machines, and follow the job from foundations to handover. Made with React and Motion, on sample data.</p></div>
          <div className="try"><p className="links"><Link href="https://infrabay.vercel.app">Open InfraBay</Link><Link href={`${GITHUB}/infrabay`}>Code</Link></p></div>
        </div>
      </div>
    </section>
  );
}
