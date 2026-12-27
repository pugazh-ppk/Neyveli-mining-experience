import { useEffect, useRef, useState } from 'react';
import { asset } from '../lib/api.js';
import { Ask } from './Media.jsx';

function Lightbox({ list, at, setAt }) {
  const ref = useRef(), p = list[at], go = d => setAt((at + d + list.length) % list.length);
  useEffect(() => { ref.current.showModal(); }, []);
  return <dialog className="lightbox" ref={ref} onClose={() => setAt(null)} onClick={e => e.target === ref.current && ref.current.close()} onKeyDown={e => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); }} aria-label={p.title}>
    <img src={asset(`photos/${p.file}`)} alt={p.alt} style={{ maxWidth: `min(94vw, ${Math.max(p.width * 1.5, 480)}px)` }} />
    <div className="lb-bar"><p><b>{p.title}</b> Photo: {p.author}. <a href={p.sourceUrl} target="_blank" rel="noreferrer">Original</a>, <a href={p.licenseUrl} target="_blank" rel="noreferrer">{p.license}</a></p><div>{list.length > 1 && <><button className="btn ghost" onClick={() => go(-1)}>Previous</button><button className="btn ghost" onClick={() => go(1)}>Next</button></>}<button className="btn" onClick={() => ref.current.close()}>Close</button></div></div>
  </dialog>;
}
export default function Gallery({ api }) {
  const [at, setAt] = useState(null);
  return <section id="gallery" className="solid"><div className="wrap"><div className="head"><h2>Photographs from Neyveli</h2><p>Every picture here is a real photograph, shown under its own licence.</p></div>
    <Ask api={api}>{d => d.length ? <><ul className="photos">{d.map((p, i) => <li key={p.file} data-wide={!!p.wide}><button onClick={() => setAt(i)}><img src={asset(`photos/${p.file}`)} alt={p.alt} width={p.width} height={p.height} style={{ objectPosition: p.position }} loading="lazy" decoding="async" /><span>{p.title}</span></button></li>)}</ul>{at !== null && <Lightbox list={d} at={at} setAt={setAt} />}</>
      : <p className="problem">No photographs are installed yet. Run <code>npm run photos</code> in the project folder to download the openly licensed ones from Wikimedia Commons, with their credits.</p>}</Ask></div></section>;
}
