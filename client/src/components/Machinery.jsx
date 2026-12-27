import { lazy, Suspense, useState } from 'react';
import { useMine } from '../lib/store.js';
import { Ask, Picture, Source, photoOf } from './Media.jsx';

const Preview = lazy(() => import('../world/Preview.jsx'));
const SUBJECT = { bwe: 'excavator', conveyor: 'conveyor', truck: 'truck', spreader: 'spreader', stacker: 'stacker' };

function Card({ m, sources, photos, live, setLive }) {
  const { webgl, enter } = useMine(), on = live === m.id, photo = photoOf(photos, SUBJECT[m.model]);
  return <article className="card">
    <div className="card-media">
      {on ? <><Suspense fallback={<p className="card-wait" role="status">Assembling the model</p>}><Preview model={m.model} label={m.name} /></Suspense><p className="tag">Illustrative model. Drag to turn it.</p></> : <Picture photos={photos} subject={SUBJECT[m.model]} alt={`Illustrative model of a ${m.name.toLowerCase()}`} />}
      {webgl && <button className="btn small" aria-pressed={on} onClick={() => setLive(on ? null : m.id)}>{on ? (photo ? 'Show photo' : 'Show picture') : 'Turn it in 3D'}</button>}
    </div>
    <div className="card-body"><h3>{m.name}</h3><p className="lead">{m.role}</p><p>{m.purpose}</p>
      <details><summary>Technical description</summary><p>{m.process}</p><dl>{m.components.map(c => <div key={c.name}><dt>{c.name}</dt><dd>{c.text}</dd></div>)}</dl>
        {m.facts.map(f => <p className="fact" key={f.label}><b>{f.value}</b><span>{f.label}</span></p>)}{m.facts.length === 0 && <p className="quiet">We found no published fleet figures for Neyveli's trucks, so none are shown.</p>}<Source ids={[...new Set(m.facts.map(f => f.source))]} sources={sources} /></details>
      {webgl && <button className="link" onClick={() => enter(m.zone, m.id)}>See it at work in the mine</button>}</div>
  </article>;
}
export default function Machinery({ api, photos }) {
  const [live, setLive] = useState(null);
  return <section id="machinery" className="solid"><div className="wrap"><div className="head"><h2>Five machines, one unbroken flow</h2><p>Nothing here works alone. The wheel feeds the belt, and the belt feeds the spreader or the power station.</p></div>
    <Ask api={api} lines={8}>{(d, s) => <div className="cards">{d.map(m => <Card key={m.id} {...{ m, photos, live, setLive }} sources={s} />)}</div>}</Ask></div></section>;
}
