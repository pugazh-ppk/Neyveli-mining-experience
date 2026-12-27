/* Tells the shared mine camera which section is on screen. */
import { useEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import { useMine } from './store.js';
import { rig } from '../world/rig.js';

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);
const onScreen = new Set();

export function useScene(ref, view, { onUpdate, start = 'top 55%', end = 'bottom 45%' } = {}) {
  useEffect(() => {
    const el = ref.current; if (!el) return;      // the plain page, without WebGL, has no scene to steer
    const claim = () => { useMine.setState(s => ({ lastView: view, view: s.view === 'explore' ? 'explore' : view })); };
    const io = new IntersectionObserver(([e]) => { e.isIntersecting ? onScreen.add(view) : onScreen.delete(view); useMine.setState(s => ({ visible: onScreen.size > 0 || s.view === 'explore' })); }, { rootMargin: '40px' }); io.observe(el);
    const a = ScrollTrigger.create({ trigger: el, start, end, onToggle: t => t.isActive && claim() });
    const b = ScrollTrigger.create({ trigger: el, start: view === 'hero' || view === 'story' ? 'top top' : 'top bottom', end: view === 'story' ? 'bottom bottom' : 'bottom top', onUpdate: t => { rig[view] = t.progress; onUpdate?.(t.progress); } });
    return () => { io.disconnect(); onScreen.delete(view); a.kill(); b.kill(); };
  }, []);
}
export const scrollToId = id => { const el = document.getElementById(id); if (el) gsap.to(window, { duration: useMine.getState().still ? 0 : 1.3, ease: 'power3.inOut', scrollTo: { y: el, autoKill: true } }); };
