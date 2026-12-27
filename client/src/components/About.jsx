import { Ask, Picture, Source } from './Media.jsx';

export default function About({ api, photos }) {
  return <section id="about" className="solid about">
    <div className="wrap two">
      <div><h2>A town built on brown coal</h2>
        <Ask api={api}>{(d, s) => <><p className="lead">{d.company.about}</p>
          <p>Neyveli lies in {d.region.district} district, {d.region.state}. Three open-cast mines work the same lignite field, and the power stations stand a few kilometres away.</p><Source ids={['nlc-2007', 'wiki-nlc']} sources={s} /></>}</Ask></div>
      <Picture photos={photos} subject="mine" alt="A terraced open-cast lignite mine at sunrise" />
    </div>
    <Ask api={api} lines={2}>{(d, s) => <div className="wrap"><ol className="timeline">{d.company.timeline.map(t => <li key={t.year}><b>{t.year}</b><p>{t.text}</p><Source ids={t.source} sources={s} /></li>)}</ol></div>}</Ask>
  </section>;
}
