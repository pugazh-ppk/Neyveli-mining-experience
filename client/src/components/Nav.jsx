import { useEffect, useState } from 'react';
import { scrollToId } from '../lib/useScene.js';

const LINKS = [['about', 'About'], ['process', 'Process'], ['machinery', 'Machinery'], ['map', 'Site map'], ['energy', 'Energy'], ['land', 'Land'], ['statistics', 'Statistics'], ['gallery', 'Gallery']];
export default function Nav() {
  const [open, setOpen] = useState(false), [here, setHere] = useState('');
  useEffect(() => { const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && setHere(e.target.id)), { rootMargin: '-45% 0px -50%' }); for (const [id] of [['top'], ...LINKS]) { const el = document.getElementById(id); if (el) io.observe(el); } return () => io.disconnect(); }, []);
  const go = id => e => { e.preventDefault(); setOpen(false); scrollToId(id); };
  return <header className="nav" data-open={open} onKeyDown={e => e.key === 'Escape' && setOpen(false)}>
    <a className="brand" href="#top" onClick={go('top')}><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M2 6h7v7h7v7h7v7H2z" /><path className="wheel" d="M24 3a6 6 0 1 1 0 12a6 6 0 0 1 0-12m0 3.5a2.5 2.5 0 1 0 0 5a2.5 2.5 0 0 0 0-5" /></svg><span>Neyveli</span></a>
    <button className="menu" aria-expanded={open} aria-controls="links" onClick={() => setOpen(!open)}>{open ? 'Close' : 'Menu'}</button>
    <nav id="links" aria-label="Sections">{LINKS.map(([id, t]) => <a key={id} href={`#${id}`} aria-current={here === id ? 'true' : undefined} onClick={go(id)}>{t}</a>)}</nav>
  </header>;
}
