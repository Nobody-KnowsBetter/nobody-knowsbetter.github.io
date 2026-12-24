import { useSyncExternalStore } from 'react';
import { motionValue } from 'motion';

// One temperature for every block on the page.
export const BASE = 0.8;
export const temperature = motionValue(BASE);

// Does the system ask for reduced motion? The page is rendered before anyone can know, so the
// first answer is no, to match that markup, and the real one follows in the same breath.
const CALM = '(prefers-reduced-motion: reduce)';
const watch = tell => { const q = matchMedia(CALM); q.addEventListener('change', tell); return () => q.removeEventListener('change', tell); };
export const useCalm = () => useSyncExternalStore(watch, () => matchMedia(CALM).matches, () => false);
