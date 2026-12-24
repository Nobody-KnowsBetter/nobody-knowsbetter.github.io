import { useState } from 'react';
import { Type } from '../Type.jsx';
import { Choice, Link, Note, Project, Slider, Toggle } from '../ui.jsx';
import { ENGAGE } from '../links.js';

// The weights, thresholds and waiting times are the project's own (scoring_weights.py, state_machine.py).
const WEIGHTS = {
  Theory:  { gaze: 0.4, alertness: 0.3, pose: 0.2, expression: 0.1 },
  Lab:     { gaze: 0.2, alertness: 0.4, pose: 0.2, expression: 0.2 },
  Seminar: { gaze: 0.25, alertness: 0.25, pose: 0.25, expression: 0.25 },
};
const SIGNALS = [['gaze', 'Eyes on screen'], ['alertness', 'Alertness'], ['pose', 'Head pose'], ['expression', 'Expression']];
const WAIT = { engaged: 0, passive: 30, distracted: 15, drowsy: 10, confused: 20 };   // seconds a state must last before it counts

const judge = (score, drowsy, confused) =>
  confused ? 'confused' : drowsy && score <= 30 ? 'drowsy' : score >= 70 ? 'engaged' : score >= 40 ? 'passive' : 'distracted';

export function EngageIQ() {
  const [signals, setSignals] = useState({ gaze: 92, alertness: 88, pose: 84, expression: 70 });
  const [course, setCourse] = useState('Theory'), [drowsy, setDrowsy] = useState(false), [confused, setConfused] = useState(false);
  const score = SIGNALS.reduce((sum, [k]) => sum + signals[k] * WEIGHTS[course][k], 0), state = judge(score, drowsy, confused);
  return (
    <Project id="engageiq" title="EngageIQ" about="EngageIQ watches a lecture through your webcam and works out which of five states you are in, without sending any video. Built by a team of five. I wrote the webcam pipeline, gaze and yawn detection, sign-in and the database schema."
      links={<><Link href={ENGAGE}>Code</Link><Link href={`${ENGAGE}/pulls?q=is%3Apr+is%3Amerged+author%3ANobody-KnowsBetter`}>My nine merged pull requests</Link></>}
      block={seen => <Type mark={seen ? state : null} rows={[
        { id: 'name', text: 'ENGAGEIQ', a: seen ? 0 : 1.6 },
        ...Object.keys(WAIT).map(s => ({ id: s, text: s.toUpperCase(), a: seen && s === state ? 1.25 : 0 })),
      ]} />}>
      <div className="grid">
        {SIGNALS.map(([k, label]) => <Slider key={k} label={label} value={signals[k]} onChange={v => setSignals(s => ({ ...s, [k]: v }))} />)}
      </div>
      <div className="row">
        <Choice label="Kind of class" options={Object.keys(WEIGHTS).map(value => ({ value, label: value }))} value={course} onChange={setCourse} />
        <Toggle label="Yawning" value={drowsy} onChange={setDrowsy} />
        <Toggle label="Looks confused" value={confused} onChange={setConfused} />
      </div>
      <Note id={`${state}${drowsy}`}>{`Score ${Math.round(score)} of 100. `}{drowsy && !confused && score > 30 ? 'Yawning only counts once the score is 30 or lower.' : WAIT[state] ? `The real one waits ${WAIT[state]} seconds before it calls you ${state}, so one glance away doesn’t count.` : '70 or more counts as engaged.'}</Note>
    </Project>
  );
}
