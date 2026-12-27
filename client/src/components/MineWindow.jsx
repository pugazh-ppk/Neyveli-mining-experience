import { useRef } from 'react';
import { useScene } from '../lib/useScene.js';
import { useMine } from '../lib/store.js';
import { ZONES } from '../world/views.js';

export default function MineWindow() {
  const ref = useRef(), { webgl, enter } = useMine(); useScene(ref, 'window');
  return <section id="explore" className="window mine-window" ref={ref}>
    <div className="wrap"><h2>Take the controls</h2>
      {webgl ? <><p>Orbit the pit, fly between zones, open any machine, or cut the ground to see what lies under it.</p>
        <button className="btn" onClick={() => enter()}>Open the 3D explorer</button>
        <ul className="zones" aria-label="Start from a zone">{Object.entries(ZONES).filter(([k, z]) => z.name && k !== 'overview').map(([k, z]) => <li key={k}><button onClick={() => enter(k, z.machine)}>{z.name}</button></li>)}</ul></>
        : <p>The 3D explorer needs WebGL, which this browser has turned off or does not support. Everything else on this page works without it.</p>}
    </div>
  </section>;
}
