import { useEffect, useRef, useState } from 'react';
import { useInView } from 'motion/react';
import { Type } from '../Type.jsx';
import { Link, Note, Project } from '../ui.jsx';
import { DEV, GITHUB } from '../links.js';
import { useCalm } from '../state.js';

// From the sample review in the CodeSage README.
const LINES = [
  [33, 'u = decode_token(t)', 'Not this one. A bad token makes u None here, but nothing has used it yet.'],
  [34, 'user_id = u.id', 'That’s the one. With a bad token u is None, so u.id crashes. The check comes four lines too late.'],
  [35, 'd = session.get(user_id)', 'Not this one. By now it has already crashed.'],
  [36, 'log.info(user_id)', 'Not this one. By now it has already crashed.'],
  [38, 'if u is None:', 'Not this one. This is the right check, in the wrong place.'],
];
const BUG = 34;

// Until someone points at a line, it reads down the code the way a reviewer would.
function useReading(on) {
  const [line, setLine] = useState(null), calm = useCalm();
  useEffect(() => {
    if (!on || calm) { setLine(null); return; }
    let n = 0;
    const id = setInterval(() => setLine(LINES[n++ % LINES.length][0]), 900);
    return () => clearInterval(id);
  }, [on, calm]);
  return line;
}

export function CodeSage() {
  const [over, setOver] = useState(null), [pick, setPick] = useState(null), ref = useRef(null);
  const near = useInView(ref, { amount: 0.4 }), reading = useReading(near && !pick && over === null), focus = over ?? (pick ? null : reading);
  return (
    <Project id="codesage" title="CodeSage" about="CodeSage reviews code from the command line with a model on your own machine. These lines are from its sample review. One of them crashes when the token is bad."
      links={<><Link href={`${GITHUB}/code-sage`}>Code</Link><Link href={`${DEV}/i-built-a-local-ai-code-reviewer-that-never-sends-your-code-to-the-cloud-5ejm`}>How I built it</Link></>}
      block={seen => <div ref={ref} className="type"><Type react="rows" mark={pick === BUG ? BUG : null} onRow={setOver} onPick={id => id !== 'name' && setPick(id)} className="pickable"
        rows={[{ id: 'name', text: 'CODESAGE', a: seen ? 0 : 1.6 }, ...LINES.map(([n, text]) => {
          const rest = pick === n ? 1.1 : 0;
          return { id: n, text: text.toUpperCase(), rest, a: rest + (focus === n ? 0.9 : 0) };
        })]} /></div>}>
      <p className="ask">Which line crashes?</p>
      <ol className="lines">
        {LINES.map(([n, text]) => (
          <li key={n}><button type="button" aria-pressed={pick === n} className={pick === n ? (n === BUG ? 'right' : 'miss') : ''} onClick={() => setPick(n)} onPointerEnter={() => setOver(n)} onPointerLeave={() => setOver(null)}><span>{n}</span><code>{text}</code></button></li>
        ))}
      </ol>
      <Note id={pick}>{pick ? LINES.find(l => l[0] === pick)[2] : 'Pick a line here or in the big version.'}</Note>
    </Project>
  );
}
