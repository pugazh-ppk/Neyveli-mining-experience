import { useState } from 'react';
import { Ask, Source } from './Media.jsx';

function Demo({ demo }) {
  const [at, setAt] = useState(null), W = 720, H = 230, max = 5000, x = i => 54 + i * (W - 150) / (demo.hours.length - 1), y = v => 200 - v / max * 180, line = k => demo.hours.map((h, i) => `${i ? 'L' : 'M'}${x(i)} ${y(h[k])}`).join(''), h = at === null ? null : demo.hours[at], last = demo.hours.length - 1;
  const move = e => { const r = e.currentTarget.getBoundingClientRect(), px = (e.clientX - r.left) / r.width * W; setAt(Math.max(0, Math.min(last, Math.round((px - 54) / (W - 150) * last)))); };
  return <div className="tile demo"><div className="tile-head"><h3>What a shift screen could show</h3><strong className="demo-tag">{demo.label}</strong></div><p className="quiet">{demo.note}</p>
    <div className="scroll"><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Simulated tonnes per hour over one shift, for digging and belt" onPointerMove={move} onPointerLeave={() => setAt(null)}>
      {[0, 2000, 4000].map(v => <g key={v}><path className="axis" d={`M54 ${y(v)}H${W - 96}`} /><text x="46" y={y(v) + 5} textAnchor="end">{v.toLocaleString('en-IN')}</text></g>)}
      <path className="target" d={`M54 ${y(demo.targetTph)}H${W - 96}`} /><text x={W - 90} y={y(demo.targetTph) - 8}>Target</text>
      <path className="l1" d={line('digging')} /><path className="l2" d={line('belt')} />
      <text className="t1" x={x(last) + 10} y={y(demo.hours[last].digging) + 9}>Digging</text><text className="t2" x={x(last) + 10} y={y(demo.hours[last].belt) + 27}>Belt</text>
      {demo.hours.map((q, i) => <text key={q.hour} x={x(i)} y="224" textAnchor="middle">{q.hour}</text>)}
      {h && <g><path className="cross" d={`M${x(at)} 14V200`} /><circle className="c1" cx={x(at)} cy={y(h.digging)} r="5" /><circle className="c2" cx={x(at)} cy={y(h.belt)} r="5" /></g>}
    </svg></div><p className="readout" aria-live="polite">{h ? `${h.hour}: digging ${h.digging.toLocaleString('en-IN')} t/h, belt ${h.belt.toLocaleString('en-IN')} t/h` : 'Point at the chart to read an hour. Tonnes per hour.'}</p></div>;
}
export default function Dashboard({ api }) {
  return <section id="statistics" className="solid"><div className="wrap"><div className="head"><h2>The mines in numbers</h2><Ask api={api} lines={1}>{d => <p>{d.note}</p>}</Ask></div>
    <Ask api={api} lines={8}>{(d, s) => { const max = 32; return <>
      <div className="figures">{d.headline.map(x => <div key={x.id}><b>{x.value.toLocaleString('en-IN')}</b><span>{x.unit}</span><p>{x.label}</p><Source ids={x.source} sources={s} /></div>)}</div>
      <div className="tiles"><div className="tile"><h3>{d.production.title}</h3><p className="quiet">In {d.production.unit}. {d.production.note}</p><div className="columns" role="img" aria-label={d.production.series.map(p => `${p.year}: ${p.value}`).join(', ')}>{d.production.series.map((p, i, a) => <div key={p.year} data-last={i === a.length - 1}><b>{p.value.toFixed(1)}</b><i style={{ height: `${p.value / max * 100}%` }} /><span>{p.year}</span></div>)}</div><Source ids={d.production.sources} sources={s} /></div>
      <Demo demo={d.demo} /></div></>; }}</Ask></div></section>;
}
