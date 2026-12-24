import { useEffect, useRef, useState } from 'react';
import { Type } from '../Type.jsx';
import { Button, Link, Note, Project } from '../ui.jsx';
import { GITHUB } from '../links.js';

function Demo({ seen, code, docs, setCode, touched }) {
  // The first change makes itself, the way a pull request turns up.
  useEffect(() => {
    if (!seen) return;
    const t = setTimeout(() => { if (!touched.current) setCode(90); }, 1300);
    return () => clearTimeout(t);
  }, [seen]);
  const drift = code !== docs;
  return <Type mark={drift ? 'docs' : null} rows={[
    { id: 'name', text: 'DOCGUARD', a: seen ? 0 : 1 },
    { id: 'code', text: `CODE SAYS ${code}`, a: seen ? (drift ? 0.15 : 0.7) : 0 },
    { id: 'docs', text: `DOCS SAY ${docs}`, a: drift ? 1.2 : seen ? 0.4 : 0 },
  ]} />;
}

export function DocGuard() {
  const [code, setCode] = useState(30), [docs, setDocs] = useState(30), [fixed, setFixed] = useState(false);
  const touched = useRef(false), drift = code !== docs;
  const change = by => { touched.current = true; setFixed(false); setCode(c => Math.min(90, Math.max(15, c + by))); };
  return (
    <Project id="docguard" title="DocGuard" block={seen => <Demo {...{ seen, code, docs, setCode, touched }} />}
      about="DocGuard reads a pull request, finds the sentences in your docs that it just made wrong, and suggests the fix. It runs inside your own GitHub Actions with a local Qwen model, so there is no API key. Built by a team of four."
      links={<><Link href="https://docguard-org.vercel.app">Open DocGuard</Link><Link href={`${GITHUB}/ooli`}>Code</Link></>}>
      <pre className="file"><span>config.py</span><code>TIMEOUT_SECONDS = {code}</code><span>configuration.md</span><code className={drift ? 'wrong' : ''}>The request timeout is {docs} seconds.</code></pre>
      <div className="row">
        <Button onClick={() => { touched.current = true; setDocs(code); setFixed(true); }} disabled={!drift}>Fix the docs</Button>
        <Button onClick={() => change(-15)} disabled={code <= 15}>Lower the timeout</Button>
        <Button onClick={() => change(15)} disabled={code >= 90}>Raise it</Button>
      </div>
      <Note id={drift ? 'drift' : fixed ? 'fixed' : 'quiet'}>{drift ? 'The code changed and one sentence is now wrong.' : fixed ? 'Code and docs agree again.' : 'Nothing is out of date, so DocGuard says nothing.'}</Note>
    </Project>
  );
}
