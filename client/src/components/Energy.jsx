import { Ask, Picture, Source } from './Media.jsx';

const STEPS = [
  ['Pit', 'The wheel digs the seam. Lignite here holds a lot of water, so it is not worth hauling far.', 'M8 20H26V34H42V48H58V62H92M66 40a13 13 0 1 0 .1 0M66 47v12M60 53h12'],
  ['Belt', 'Conveyors lift it up the wall of the pit and across to the yard.', 'M6 60L78 26M12 68L84 34M80 24a7 7 0 1 1-.1 14M10 58a6 6 0 1 0 .1 12M34 40l8-9 9 2M52 32l7-8 9 2'],
  ['Yard', 'A stacker piles it up. A reclaimer feeds it on when the boilers call for more.', 'M6 66L32 30L58 66M44 66L66 38L92 66M62 24H26M78 24a8 8 0 1 0-.1 0M70 24H60'],
  ['Boiler', 'Crushed lignite burns in the furnace and turns water into high-pressure steam.', 'M22 68V14H70V68M22 28H70M46 62c-13-9-4-17 0-26c4 9 13 17 0 26M78 68V8H88V68'],
  ['Turbine', 'Steam spins the turbine, which turns a generator. Cooling towers condense the steam back to water.', 'M12 30L52 14V66L12 50ZM52 24H64V56H52M64 30H90V50H64M4 40H12M26 24V56M39 19V61'],
  ['Grid', 'Transformers raise the voltage, and power leaves for homes and industry in the south.', 'M48 8L30 68M48 8L66 68M36 48H60M40 34H56M18 24H78M26 36H70M18 24v7M78 24v7']
];
export default function Energy({ api, photos }) {
  return <section id="energy" className="energy"><div className="wrap"><h2>From the seam to the switch</h2>
    <ol className="flow">{STEPS.map(([t, p, d]) => <li key={t}><svg viewBox="0 0 98 76" aria-hidden="true"><path d={d} /></svg><h3>{t}</h3><p>{p}</p></li>)}</ol>
    <div className="two power"><Picture photos={photos} subject="power" alt="Cooling towers and boiler houses beside the mine" />
      <Ask api={api}>{(d, s) => { const list = [...d.powerStations].sort((a, b) => b.capacityMw - a.capacityMw); return <div><h3>Where Neyveli's lignite burns</h3><div className="bars">{list.map(x => <div key={x.id} className="bar"><span>{x.name}<small>{x.units}</small></span><i style={{ '--w': `${x.capacityMw / list[0].capacityMw * 100}%` }} /><b>{x.capacityMw.toLocaleString('en-IN')} MW</b></div>)}</div><Source ids={[...new Set(list.flatMap(x => x.sources))]} sources={s} /></div>; }}</Ask></div></div></section>;
}
