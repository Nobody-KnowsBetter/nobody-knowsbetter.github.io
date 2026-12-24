import { useState } from 'react';
import { Type } from '../Type.jsx';
import { Button, Choice, Link, Note, Project } from '../ui.jsx';
import { ACCORD } from '../links.js';
import { has } from '../../src/engine.js';

const clean = s => [...s.toUpperCase()].filter(has).join('');

export function Accord() {
  const [author, setAuthor] = useState('a%00b'), [fixed, setFixed] = useState(false);
  const nul = /%00/.test(author), status = !nul ? 200 : fixed ? 400 : 500;
  return (
    <Project id="accord" title="Accord Project" about="Open source at the Accord Project. One NUL character in a filter made their server answer 500 and print its SQL. My pull request makes it answer 400, and it is in review."
      links={<><Link href={`${ACCORD}/apap/issues/518`}>The bug</Link><Link href={`${ACCORD}/apap/pull/519`}>The fix</Link></>}
      block={seen => <Type mark={seen && status === 500 ? 'status' : null} rows={[
        { id: 'name', text: 'ACCORD PROJECT', a: seen ? 0 : 1 },
        { id: 'ask', text: `AUTHOR=${clean(author)}`, a: seen ? 0.45 : 0 },
        { id: 'status', text: String(status), a: seen ? 1.5 : 0 },
      ]} />}>
      <label className="field"><span>GET /templates?author=</span><input value={author} maxLength={16} spellCheck={false} autoCapitalize="off" autoComplete="off" onChange={e => setAuthor(e.target.value)} /></label>
      <div className="row">
        <Choice label="Server" options={[{ value: false, label: 'Before my fix' }, { value: true, label: 'After' }]} value={fixed} onChange={setFixed} />
        {!nul && <Button onClick={() => setAuthor(`${author}%00`)}>Add a NUL</Button>}
      </div>
      <Note id={status}>
        {status === 200 && 'No NUL character, so the search runs as normal.'}
        {status === 400 && <>The server refuses politely: <code>INVALID_QUERY_PARAMETER</code></>}
        {status === 500 && <>The answer gives away the query: <code>Failed query: select count(*) from "Template" where "author" = $1</code></>}
      </Note>
    </Project>
  );
}
