import { asset } from '../lib/api.js';
import { useMine } from '../lib/store.js';

/* What each subject looks like when no licensed photograph is available. */
const STILL = { mine: 'mine', excavator: 'bwe', conveyor: 'conveyor', truck: 'truck', spreader: 'spreader', stacker: 'stacker', power: 'power', land: 'land' };
export const photoOf = (photos, subject) => photos.find(p => p.subjects.includes(subject));
export const stillOf = subject => asset(`stills/${STILL[subject]}.webp`);

const Credit = ({ p }) => <figcaption>{p.title}. Photo: {p.author}, <a href={p.sourceUrl} target="_blank" rel="noreferrer">Commons</a>, <a href={p.licenseUrl} target="_blank" rel="noreferrer">{p.license}</a></figcaption>;

/* A real photograph if there is one. Small photographs sit at their own size on top of the model, so they stay sharp. */
export function Picture({ photos, subject, className = '', alt }) {
  const p = photoOf(photos, subject), small = p && p.width < 900 && STILL[subject];
  if (small) return <><Picture photos={[]} subject={subject} className={className} alt={alt} /><figure className="inset"><img src={asset(`photos/${p.file}`)} alt={p.alt} width={p.width} height={p.height} loading="lazy" decoding="async" /><Credit p={p} /></figure></>;
  return <figure className={`picture ${className}`}>
    <img src={p ? asset(`photos/${p.file}`) : stillOf(subject)} alt={p ? p.alt : alt || ''} style={{ objectPosition: p?.position }} loading="lazy" decoding="async" />
    {p ? <Credit p={p} /> : <figcaption>Illustrative 3D model, not a photograph</figcaption>}
  </figure>;
}

/* Sits behind the 3D scene: seen while it loads, and in its place without WebGL. */
export function Backdrop({ photos }) {
  const webgl = useMine(s => s.webgl), p = photoOf(photos, 'mine');
  return <div className="backdrop" aria-hidden="true" data-static={!webgl} style={{ backgroundImage: `url("${p ? asset(`photos/${p.file}`) : stillOf('mine')}")` }} />;
}

export function Source({ ids, sources }) {
  const list = [ids].flat().filter(i => sources[i]);
  return list.length ? <small className="source">{list.length > 1 ? 'Sources: ' : 'Source: '}{list.map((i, n) => <span key={i}>{n > 0 && ', '}<a href={sources[i].url} target="_blank" rel="noreferrer">{sources[i].title}</a></span>)}</small> : null;
}

export function Ask({ api, children, lines = 4 }) {
  if (api.error) return <div className="problem" role="alert"><p>The mine data did not load. Check that the API is running, then try again.</p><button className="btn ghost" onClick={api.retry}>Try again</button></div>;
  if (!api.data) return <div className="waiting" aria-busy="true">{Array.from({ length: lines }, (_, i) => <i key={i} />)}</div>;
  return children(api.data, api.sources);
}
