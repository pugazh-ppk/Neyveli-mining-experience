import { useMine } from '../lib/store.js';

export default function Footer({ apis }) {
  const webgl = useMine(s => s.webgl), all = Object.entries(Object.assign({}, ...apis.map(a => a.sources)));
  return <footer><div className="wrap"><div className="two"><div><h2>Neyveli Mining Experience</h2><p>An independent educational project. It is not made, approved or operated by NLC India Limited, and it shows no live data from the mines.</p>{webgl && <p>The 3D mine and machines are illustrative. They follow the published layout and depth ranges, but they are not survey or manufacturer models.</p>}</div>
    <details><summary>All {all.length} sources</summary><ul>{all.map(([id, s]) => <li key={id}><a href={s.url} target="_blank" rel="noreferrer">{s.title}</a></li>)}</ul></details></div></div></footer>;
}
