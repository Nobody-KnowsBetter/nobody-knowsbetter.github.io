import { useState } from 'react';
import { Type } from '../Type.jsx';
import { Choice, Link, Note, Project } from '../ui.jsx';
import { DEV, GITHUB } from '../links.js';

// HauntShell's own offline replies (hauntshell/fallback_lore.py). The block shows how each one ends.
const REPLIES = {
  'git reset --hard': [['THE GHOSTS', 'OF DELETED COMMITS', 'WAIT IN THE SHADOWS'], 'You rewrote history itself with `git reset --hard`. You erased what was written. But remember, mortal: the .git/logs/reflog remembers every sin you buried beneath the HEAD pointer. The ghosts of deleted commits wait in the shadows.'],
  'rm -rf build/': [['THEY WILL HAUNT', 'YOUR FREE SPACE', 'FOREVER'], 'You cast the void upon mortal files with `rm -rf build/`. Their inodes have been severed. In the cold sectors of the drive, orphaned bits weep quietly, unaddressed and forsaken. They will haunt your free space forever.'],
  'kill -9 4242': [['WANDER THE KERNEL', 'TASK LISTS UNTIL', 'THE NEXT', 'COLD REBOOT'], 'You struck down a living process with `kill -9 4242`. No cleanup handler was invoked. No buffer was flushed. Its execution loop ceased mid-instruction. Its zombie PID shall wander the kernel task lists until the next cold reboot.'],
  'git push': [['AUTOMATED LINTERS', 'SHALL JUDGE', 'THE LINES', 'YOU COMMITTED'], 'Your cryptographic hash has been etched into the eternal DAG. Generations of automated linters shall judge the lines you committed this night.'],
  'sudo reboot': [['DO NOT ABUSE', 'THIS DARK', 'ASCENDANCY'], 'You grasped the Ring of Ring-0 with `sudo reboot`. The Superuser daemon looks back at you with crimson eyes. Do not abuse this dark ascendancy.'],
  'tail app.log': [['THE LOG FILES', 'ALSO GAZE BACK', 'INTO YOU'], 'You peer into the static text of `tail app.log`. When you gaze long into the log files, the log files also gaze back into you.'],
};

export function HauntShell() {
  const [cmd, setCmd] = useState('git reset --hard');
  const [ending, reply] = REPLIES[cmd];
  return (
    <Project id="hauntshell" title="HauntShell" className="night" about="HauntShell runs your command, then a ghost comments on it. Gemma writes the lines. With no model installed it still answers, and these are those replies, word for word."
      links={<><Link href={`${GITHUB}/haunt-shell`}>Code</Link><Link href={`${DEV}/i-built-a-haunted-terminal-possessed-by-an-open-weight-ai-and-it-works-100-offline-3m98`}>How I built it</Link></>}
      block={seen => <Type rows={[
        { id: 'name', text: 'HAUNTSHELL', a: seen ? 0 : 0.6 },
        { id: 'cmd', text: cmd.toUpperCase(), a: 0.1 },
        ...(seen ? ending.map((text, i) => ({ id: `${cmd}${i}`, text, a: 0.7, ghost: true })) : []),
      ]} />}>
      <Choice code label="Run a command" options={Object.keys(REPLIES).map(value => ({ value, label: value }))} value={cmd} onChange={setCmd} />
      <Note id={cmd}>{reply.split('`').map((part, i) => (i % 2 ? <code key={i}>{part}</code> : part))}</Note>
    </Project>
  );
}
