import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { scrollToId, useScene } from '../lib/useScene.js';
import { useMine } from '../lib/store.js';
import { photoOf } from './Media.jsx';

export default function Hero({ photos }) {
  const photo = photoOf(photos, 'mine');
  const ref = useRef(), { ready, webgl, still, enter } = useMine(); useScene(ref, 'hero', { start: 'top bottom' });
  useEffect(() => { if (still || !(ready || !webgl)) return; const t = gsap.from(ref.current.querySelectorAll('[data-in]'), { y: 34, autoAlpha: 0, duration: 1.3, stagger: .13, delay: .7, ease: 'power3.out' }); return () => { t.progress(1).kill(); }; }, [ready]);
  return <section id="top" className="hero window" ref={ref}>
    <div className="hero-copy">
      <h1 data-in>Neyveli Mining Experience</h1>
      <p data-in>Explore the engineering, machinery and energy behind India's lignite mining landscape.</p>
      <div data-in className="actions">{webgl ? <button className="btn" onClick={() => enter()}>Explore the Mine</button> : <button className="btn" onClick={() => scrollToId('process')}>Explore the Mine</button>}<button className="btn ghost" onClick={() => scrollToId('process')}>Follow the process</button></div>
    </div>
    <button className="scroll-cue" onClick={() => scrollToId('about')}><span>Scroll</span><i aria-hidden="true" /></button>
    <p className="disclosure">{webgl ? 'Illustrative 3D mine. Layout and machines are not survey data.' : photo && `Lignite mine at Neyveli. Photo: ${photo.author}, ${photo.license}`}</p>
  </section>;
}
