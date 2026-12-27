import { useState } from 'react';
import { Ask, Picture, Source, photoOf } from './Media.jsx';

// Equirectangular projection; at this latitude one degree is about 110.6 km north and 109.1 km east.
const W = 760, K = 62, LAT = 11.590, LON = 79.424;
const X = lon => (lon - LON) * 109.1 * K, Y = lat => (LAT - lat) * 110.6 * K, H = 590;
export default function SiteMap({ api, photos }) {
  const [id, setId] = useState('mine-1');
  return <section id="map" className="solid map-section"><div className="wrap"><div className="head"><h2>Three mines share one field</h2><p>Select a mine or a power station. Positions come from published coordinates; pit outlines are not drawn, because we have no survey boundary.</p></div>
    <Ask api={api} lines={6}>{(d, s) => {
      const all = [...d.mines, ...d.powerStations], p = all.find(x => x.id === id), mine = 'capacityMtpa' in p, plants = d.powerStations.filter(x => x.lat);
      return <div className="map-grid">
        <svg className="map" viewBox={`0 0 ${W} ${H}`} role="group" aria-label="Map of the Neyveli mines and power stations">
          {Array.from({ length: 8 }, (_, i) => <path key={i} className="grid" d={`M${i * K * 2} 0V${H}M0 ${i * K * 2}H${W}`} />)}
          {d.mines.map(m => plants.filter(t => (m.id === 'mine-2' ? ['tps-2', 'tps-2e'] : ['nntps']).includes(t.id)).map(t => <path key={m.id + t.id} className={`feed ${id === m.id || id === t.id ? 'on' : ''}`} d={`M${X(m.lon)} ${Y(m.lat)}Q${(X(m.lon) + X(t.lon)) / 2} ${(Y(m.lat) + Y(t.lat)) / 2 - 44} ${X(t.lon)} ${Y(t.lat)}`} />))}
          {d.mines.map(m => { const r = 15 + m.capacityMtpa * 2.9, x = X(m.lon), y = Y(m.lat), left = m.id === 'mine-1', under = m.id === 'mine-1a'; return <g key={m.id} className="mine-pin" data-on={id === m.id} tabIndex="0" role="button" aria-pressed={id === m.id} aria-label={m.name} onClick={() => setId(m.id)} onKeyDown={e => ['Enter', ' '].includes(e.key) && (e.preventDefault(), setId(m.id))}>
            {[1, .7, .42].map(k => <circle key={k} cx={x} cy={y} r={r * k} />)}<text x={under ? x : left ? x - r - 10 : x + r + 10} y={under ? y + r + 26 : y + 6} textAnchor={under ? 'middle' : left ? 'end' : 'start'}>{m.name}</text></g>; })}
          {plants.map(t => { const x = X(t.lon), y = Y(t.lat), dy = { 'tps-2': -12, 'tps-2e': 6, nntps: 20 }[t.id]; return <g key={t.id} className="plant-pin" data-on={id === t.id} tabIndex="0" role="button" aria-pressed={id === t.id} aria-label={t.name} onClick={() => setId(t.id)} onKeyDown={e => ['Enter', ' '].includes(e.key) && (e.preventDefault(), setId(t.id))}><rect x={x - 9} y={y - 9} width="18" height="18" /><text x={x + 18} y={y + dy}>{t.short}</text><rect className="hit" x={x - 14} y={y - 14} width="130" height="28" /></g>; })}
          <g className="scale"><path d={`M24 ${H - 34}v10h${2 * K}v-10`} /><text x="24" y={H - 44}>2 km</text><path d={`M${W - 40} ${H - 24}V${H - 74}m-9 14l9-14l9 14`} /><text x={W - 40} y={H - 84} textAnchor="middle">N</text></g>
        </svg>
        <article className="map-info" aria-live="polite"><h3>{p.name}</h3>{photoOf(photos, p.id) && <Picture photos={photos} subject={p.id} className="map-photo" />}
          {mine ? <><p>{p.summary}</p><p className="fact"><b>{p.capacityMtpa.toFixed(1)}</b><span>million tonnes a year, capacity</span></p><p className="quiet">{p.capacityNote}</p>
            <dl className="rows"><div><dt>Mining area</dt><dd>{p.areaKm2} km²</dd></div><div><dt>Overburden planned each year</dt><dd>{p.overburdenMm3} million m³</dd></div><div><dt>Seam thickness</dt><dd>{p.seam}</dd></div><div><dt>Feeds</dt><dd>{p.feeds}</dd></div></dl></>
            : <><p className="fact"><b>{p.capacityMw.toLocaleString('en-IN')}</b><span>MW capacity</span></p><dl className="rows"><div><dt>Units</dt><dd>{p.units}</dd></div></dl></>}
          <a className="link" href={`https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lon}#map=14/${p.lat}/${p.lon}`} target="_blank" rel="noreferrer">Open in OpenStreetMap</a><Source ids={p.sources} sources={s} /></article>
      </div>; }}</Ask></div></section>;
}
