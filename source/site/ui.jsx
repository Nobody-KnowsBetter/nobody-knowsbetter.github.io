import { useId, useRef } from 'react';
import { AnimatePresence, motion, useInView } from 'motion/react';
import { SPRING } from '../src/springs.js';

const spring = { type: 'spring', ...SPRING.lead };

export const Link = ({ href, children, ...rest }) => <a className="link" href={href} {...rest}>{children}</a>;

export const Button = ({ children, ...rest }) => (
  <motion.button type="button" className="button" whileTap={{ scaleY: 0.86 }} transition={spring} {...rest}>{children}</motion.button>
);

// One of several. The marker slides to the one you pick.
export function Choice({ label, options, value, onChange, code = false }) {
  const id = useId();
  return (
    <fieldset className={`choice${code ? ' code' : ''}`}>
      <legend>{label}</legend>
      <div>
        {options.map(o => (
          <label key={o.value}>
            <input type="radio" name={id} checked={o.value === value} onChange={() => onChange(o.value)} />
            {o.value === value && <motion.span layoutId={id} className="picked" transition={spring} />}
            <span>{o.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Slider({ label, value, min = 0, max = 100, step = 1, show = v => v, onChange }) {
  return (
    <label className="slider">
      <span>{label}</span><output>{show(value)}</output>
      <input type="range" {...{ min, max, step, value }} style={{ '--at': (value - min) / (max - min) }} onChange={e => onChange(+e.target.value)} />
    </label>
  );
}

export const Toggle = ({ label, value, onChange }) => (
  <label className="toggle"><input type="checkbox" checked={value} onChange={e => onChange(e.target.checked)} /><span>{label}</span></label>
);

// What just happened, in words. Screen readers hear it too.
export function Note({ children, id }) {
  return (
    <div className="note" aria-live="polite">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.p key={id ?? children} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>{children}</motion.p>
      </AnimatePresence>
    </div>
  );
}

// A project: its block, what it is, and something to try.
export function Project({ id, title, block, about, links, children, className = '' }) {
  const ref = useRef(null), seen = useInView(ref, { once: true, amount: 0.55 });
  return (
    <section id={id} className={`project ${className}`} aria-labelledby={`${id}-name`}>
      <h2 id={`${id}-name`} className="hidden">{title}</h2>
      <div ref={ref} className="stage">{block(seen)}</div>
      <div className="words">
        <div className="about"><p>{about}</p><p className="links">{links}</p></div>
        <div className="try">{children}</div>
      </div>
    </section>
  );
}
