import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useScene } from '../lib/useScene.js';
import { useMine } from '../lib/store.js';
import { Ask, Source } from './Media.jsx';

function Stages({ stages, sources }) {
  const ref = useRef(), bar = useRef(), panel = useRef(), { stage, webgl, still, enter } = useMine();
  useScene(ref, 'story', { start: 'top 60%', end: 'bottom 40%', onUpdate: p => { if (bar.current) bar.current.style.transform = `scaleY(${p})`; const n = Math.min(stages.length - 1, Math.round(p * (stages.length - 1))); if (n !== useMine.getState().stage) useMine.setState({ stage: n }); } });
  useEffect(() => { if (still || !panel.current) return; const t = gsap.fromTo(panel.current.children, { y: 26, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .7, stagger: .06, ease: 'power3.out' }); return () => t.progress(1).kill(); }, [stage]);
  const jump = i => { const el = ref.current, y = el.getBoundingClientRect().top + scrollY + (el.offsetHeight - innerHeight) * i / (stages.length - 1); gsap.to(window, { duration: still ? 0 : 1.4, ease: 'power2.inOut', scrollTo: { y, autoKill: true } }); };
  if (!webgl) return <div className="solid"><ol className="wrap plain-stages">{stages.map(s => <li key={s.id}><h3>{s.title}</h3><p>{s.text}</p><p className="fact"><b>{s.detail.value}</b> {s.detail.label}</p><Source ids={s.detail.source} sources={sources} /></li>)}</ol></div>;
  const s = stages[stage];
  return <div className="story window" ref={ref} style={{ height: `${stages.length * 115}vh` }}>
    <div className="pin">
      <nav className="stages" aria-label="Stages of mining"><span className="track"><i ref={bar} /></span><ol>{stages.map((x, i) => <li key={x.id}><button aria-current={i === stage ? 'step' : undefined} data-done={i < stage} onClick={() => jump(i)}><i /><span>{x.title}</span></button></li>)}</ol></nav>
      <article className="stage-card" aria-live="polite" ref={panel}>
        <h3>{s.headline}</h3><p>{s.text}</p><p className="fact"><b>{s.detail.value}</b><span>{s.detail.label}</span></p><Source ids={s.detail.source} sources={sources} />
        {s.machine && <button className="link" onClick={() => enter({ overburden: 'overburden', excavation: 'lignite', transport: 'transport', power: 'stockyard', reclamation: 'reclaim' }[s.id], s.machine)}>Look at this machine</button>}
      </article>
    </div>
  </div>;
}
export default function Story({ api }) {
  return <section id="process"><div className="solid story-head"><div className="wrap"><h2>From survey to forest in six stages</h2><p>Scroll to follow the ground as it is read, opened, mined, burned and put back. The same strip of land passes through every stage.</p></div></div>
    <Ask api={api}>{(d, s) => <Stages stages={d} sources={s} />}</Ask></section>;
}
