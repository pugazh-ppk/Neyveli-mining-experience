import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useMine } from '../lib/store.js';
import { ZONES } from '../world/views.js';
import { Ask, Source } from './Media.jsx';

function MachinePanel({ machine, sources, close }) {
  const ref = useRef(), still = useMine(s => s.still);
  useEffect(() => { if (still) return; const t = gsap.timeline().fromTo(ref.current, { x: 60, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: .6, ease: 'power3.out' }).fromTo(ref.current.querySelectorAll('[data-row]'), { y: 16, autoAlpha: 0 }, { y: 0, autoAlpha: 1, stagger: .05, duration: .45 }, '-=.3'); return () => t.progress(1).kill(); }, [machine.id]);
  return <aside className="machine-panel" ref={ref} aria-label={machine.name}>
    <button className="close" onClick={close} aria-label="Close panel"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M4 4l12 12M16 4L4 16" /></svg></button>
    <h2 data-row>{machine.name}</h2><p data-row className="lead">{machine.role}</p><p data-row>{machine.purpose}</p>
    <h3 data-row>In the process</h3><p data-row>{machine.process}</p>
    <h3 data-row>Main parts</h3><dl data-row>{machine.components.map(c => <div key={c.name}><dt>{c.name}</dt><dd>{c.text}</dd></div>)}</dl>
    {machine.facts.map(f => <p data-row className="fact" key={f.label}><b>{f.value}</b><span>{f.label}</span></p>)}<Source ids={machine.facts.map(f => f.source).filter((x, i, a) => a.indexOf(x) === i)} sources={sources} />
  </aside>;
}

export default function Explorer({ machinery }) {
  const { zone, machine, geology, cut, quality, leave, goTo, set, ready, dprScale } = useMine(), exit = useRef();
  useEffect(() => { exit.current?.focus({ preventScroll: true }); const k = e => { if (e.key !== 'Escape') return; const s = useMine.getState(); s.machine ? s.set({ machine: null }) : s.leave(); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const m = machinery.data?.find(x => x.id === machine);
  const flip = on => { set({ geology: on, machine: null }); if (on) set({ zone: 'geology' }); else goTo('overview'); };
  return <div className="explorer">
    <div className="ex-top"><button ref={exit} className="btn ghost" onClick={leave}>Leave explorer</button>
      <div className="switch" role="group" aria-label="View"><button aria-pressed={!geology} onClick={() => flip(false)}>Surface</button><button aria-pressed={geology} onClick={() => flip(true)}>Geology</button></div></div>
    {!ready && <p className="ex-wait" role="status">Still building the mine</p>}
    {machine && <Ask api={machinery}>{(_, s) => m && <MachinePanel machine={m} sources={s} close={() => set({ machine: null })} />}</Ask>}
    <div className="ex-bottom">
      {geology ? <div className="cutter"><label htmlFor="cut">Move the cut through the mine</label><input id="cut" type="range" min="-420" max="420" step="2" value={cut} onChange={e => set({ cut: +e.target.value })} /><p>The seam continues north, under ground not yet mined. Everything south of it has been dug and refilled.</p></div>
        : <ul className="zones" aria-label="Zones">{Object.entries(ZONES).filter(([, z]) => z.name).map(([k, z]) => <li key={k}><button aria-pressed={zone === k} onClick={() => goTo(k, z.machine || null)}>{z.name}</button></li>)}</ul>}
      <div className="ex-tools"><p>Drag to turn. Scroll or pinch to zoom.</p><button className="link" onClick={() => { const z = zone; set({ zone: 'overview' }); requestAnimationFrame(() => set({ zone: z })); }}>Reset camera</button>
        <label>Detail <select value={quality} onChange={e => set({ quality: e.target.value, ready: false, progress: 0, dprScale: 1 })}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label></div>
    </div>
  </div>;
}
