import { useRef } from 'react';
import { useInView } from 'motion/react';
import { Type } from '../Type.jsx';
import { Link } from '../ui.jsx';
import { DEV, GITHUB, ISSUE, SOURCE } from '../links.js';

export function Closing() {
  const ref = useRef(null), block = useRef(null), seen = useInView(ref, { amount: 0.7 });
  return (
    <footer ref={ref} className="closing">
      <div className="stage">
        <Type blockRef={block} mark={seen ? 'better' : null} rows={[
          { id: 'nobody', text: 'NOBODY' }, { id: 'knows', text: 'KNOWS' }, { id: 'better', text: 'BETTER', a: seen ? 0.9 : 0 },
        ]} />
      </div>
      <div className="words">
        <div className="about"><p>I’m <Link href={GITHUB}>Nobody-KnowsBetter</Link> on GitHub, and I write about these projects on <Link href={DEV}>DEV</Link>. To reach me, <Link href={ISSUE}>open an issue</Link>.</p></div>
        <div className="try"><p className="fine">Built with React and Motion. The letters are Mona Sans, GitHub’s own typeface, and every width on this page is a softmax. <Link href={SOURCE}>See the code</Link></p></div>
      </div>
    </footer>
  );
}
