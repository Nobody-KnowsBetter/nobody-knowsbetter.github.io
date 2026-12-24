import { MotionConfig } from 'motion/react';
import { Hero } from './sections/Hero.jsx';
import { DocGuard } from './sections/DocGuard.jsx';
import { CodeSage } from './sections/CodeSage.jsx';
import { HauntShell } from './sections/HauntShell.jsx';
import { EngageIQ } from './sections/EngageIQ.jsx';
import { InfraBay } from './sections/InfraBay.jsx';
import { Accord } from './sections/Accord.jsx';
import { Closing } from './sections/Closing.jsx';

export const App = () => (
  <MotionConfig reducedMotion="user">
    <Hero />
    <main><DocGuard /><CodeSage /><HauntShell /><EngageIQ /><InfraBay /><Accord /></main>
    <Closing />
  </MotionConfig>
);
