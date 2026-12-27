import { useRef } from 'react';
import { useScene } from '../lib/useScene.js';
import { useMine } from '../lib/store.js';
import { Ask, Source } from './Media.jsx';

export default function Land({ api }) {
  const ref = useRef(), { webgl, enter } = useMine(); useScene(ref, 'land');
  return <section id="land" className="window land" ref={ref}><div className="wrap"><div className="panel"><h2>What was a pit is planted again</h2><p>As the face moves north, the dump follows behind it. Reclamation has two steps: first the ground is filled and levelled, then soil goes on and things are grown.</p>
    <Ask api={api}>{(d, s) => { const r = d.reclamation.series, max = r[0].value; return <><div className="nested">{r.map((x, i) => <div key={x.label} className={`n${i}`} style={{ width: `${Math.max(x.value / max * 100, 10)}%` }}><b>{x.value.toLocaleString('en-IN')} ha</b><span>{x.label}</span></div>)}</div><p className="quiet">About {Math.round(r[1].value / max * 100)}% of the mined-out land has been physically reclaimed, as of {d.reclamation.asOf}.</p>
      <dl className="rows">{d.water.map(w => <div key={w.label}><dt>{w.label}</dt><dd>{w.value}<small>{w.detail}</small></dd></div>)}</dl><Source ids={['pib-2026', 'psuconnect', 'nlc-2007']} sources={s} /></>; }}</Ask>
    {webgl && <button className="link" onClick={() => enter('reclaim', 'overburden-spreader')}>Watch the spreader work</button>}</div></div></section>;
}
