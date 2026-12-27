import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { useMine } from '../lib/store.js';
import { asset } from '../lib/api.js';
import { photoOf } from './Media.jsx';

export default function Loader({ photos }) {
  const { progress, step, ready, webgl, still } = useMine(), [gone, setGone] = useState(false), ref = useRef(), photo = photoOf(photos, 'mine'), done = ready || !webgl;
  useEffect(() => {
    if (!done || gone) return;
    const tl = gsap.timeline({ delay: still ? 0 : .25, onComplete: () => setGone(true) });
    tl.to(ref.current.querySelector('.scan'), { autoAlpha: 0, duration: .35 }).to(ref.current, { autoAlpha: 0, duration: still ? .1 : 1.1, ease: 'power2.inOut' });
    return () => tl.kill();
  }, [done]);
  if (gone) return null;
  return <div className="loader" ref={ref} role="status" aria-label="Loading the mine">
    {photo && <><img className="loader-photo" src={asset(`photos/${photo.file}`)} alt="" /><small>Lignite mine at Neyveli. Photo: {photo.author}, {photo.license}</small></>}
    <div className="scan">
      <svg viewBox="0 0 480 190" aria-hidden="true">
        <defs><clipPath id="read"><rect x="0" y="0" width={480 * progress / 100} height="190" /></clipPath></defs>
        <path className="bench" d="M0 26H92L110 58H170L188 90H248L266 122H306L324 156H392L410 122H440L458 58H480" />
        <g clipPath="url(#read)"><path className="layer a" d="M0 26H92L110 58H0Z" /><path className="layer b" d="M0 60H112L170 60L188 90H0Z" /><path className="layer c" d="M0 92H190L248 92L266 122H0Z" /><path className="layer d" d="M0 124H268L306 124L324 156H0Z" /><path className="bench on" d="M0 26H92L110 58H170L188 90H248L266 122H306L324 156H392L410 122H440L458 58H480" /></g>
        <path className="beam" d={`M${480 * progress / 100} 0V190`} />
      </svg>
      <p><span>{step}</span><b>{Math.round(progress)}%</b></p>
    </div>
  </div>;
}
