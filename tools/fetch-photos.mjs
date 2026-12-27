/* Downloads the chosen photographs from Wikimedia Commons.
   Titles come from photos.config.json. Author, licence and URLs come from Commons itself, never typed by hand.
   Writes client/public/photos, server/src/data/gallery.json and ASSETS.md. Run: npm run photos */
import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = new URL('../', import.meta.url), out = new URL('client/public/photos/', root), UA = { 'User-Agent': 'mine-education-site/1.0 (one-off asset download)' }, SIZES = [330, 500, 960, 1280, 1920];
const chosen = JSON.parse(await readFile(new URL('photos.config.json', import.meta.url)));
const sleep = ms => new Promise(r => setTimeout(r, ms)), exists = u => access(u).then(() => true, () => false), clean = s => (s || '').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
async function get(url) {              // Commons limits how fast it may be asked, and says how long to wait
  for (let i = 0; i < 12; i++) {
    let wait = 5;
    try { const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(45000) }); if (r.ok) return Buffer.from(await r.arrayBuffer()); if (r.status !== 429 && r.status < 500) throw Object.assign(new Error(`${r.status} for ${url}`), { final: true }); wait = +r.headers.get('retry-after') || 10; }
    catch (e) { if (e.final) throw e; }
    console.log(`Commons asked for a pause, waiting ${wait + 1} seconds`); await sleep((wait + 1) * 1000);
  }
  throw new Error(`Commons is limiting requests. Run this again later. (${url})`);
}

// Answers from Commons are kept in photos.metadata.json, so it is only asked about photographs it has not described before.
const metaFile = new URL('photos.metadata.json', import.meta.url), meta = JSON.parse(await readFile(metaFile)), missing = chosen.map(c => c.title).filter(t => !meta.files[t]);
if (missing.length) {
  const q = new URLSearchParams({ action: 'query', format: 'json', prop: 'imageinfo', iiprop: 'url|size|extmetadata', titles: missing.join('|') });
  for (const p of Object.values(JSON.parse(await get(`https://commons.wikimedia.org/w/api.php?${q}`)).query.pages)) {
    const i = p.imageinfo?.[0]; if (!i) continue; const m = k => clean(i.extmetadata[k]?.value);
    meta.files[p.title] = { url: i.url.split('?')[0], width: i.width, height: i.height, author: m('Artist'), license: m('LicenseShortName'), licenseUrl: i.extmetadata.LicenseUrl?.value || i.descriptionurl, page: i.descriptionurl, description: m('ImageDescription') };
  }
  await writeFile(metaFile, JSON.stringify(meta, null, 2) + '\n');
}
await mkdir(out, { recursive: true });
const gallery = [];
for (const c of chosen) {
  const i = meta.files[c.title]; if (!i) { console.warn(`Not on Commons, skipped: ${c.title}`); continue; }
  const license = i.license; if (!/^(CC|Public domain)/.test(license)) { console.warn(`Licence "${license}" is not one we can use, skipped: ${c.title}`); continue; }
  // Wikimedia asks downloaders to take its standard thumbnail sizes rather than originals.
  const step = SIZES.filter(w => w < i.width).pop(), name = i.url.split('/').pop(), big = Boolean(step), to = new URL(c.file, out);
  const url = big ? `${i.url.replace('//upload.', '//thumb.').replace('/commons/', '/commons/thumb/')}/${step}px-${name}` : i.url;
  if (!await exists(to)) { await sharp(await get(url)).webp({ quality: 84 }).toFile(fileURLToPath(to)); await sleep(4000); }
  const size = await sharp(fileURLToPath(to)).metadata();
  gallery.push({ file: c.file, title: c.name || clean(c.title.replace(/^File:|\.\w+$/g, '')), alt: c.alt || '', subjects: c.subjects || [], position: c.position, wide: c.wide, author: i.author || 'Unknown author', license, licenseUrl: i.licenseUrl, sourceUrl: i.page, originalUrl: i.url, width: size.width, height: size.height, originalSize: `${i.width} x ${i.height}`, changes: big ? `${size.width} px version from Commons, converted to WebP` : 'Converted to WebP' });
  console.log(`${c.file}  ${license}  ${i.author}`);
}
await writeFile(new URL('server/src/data/gallery.json', root), JSON.stringify(gallery, null, 2) + '\n');
await writeFile(new URL('ASSETS.md', root), `# Asset manifest

## Photographs

All photographs were taken at Neyveli according to their Wikimedia Commons pages. This table is written by \`npm run photos\`.
Pages crop them with CSS; the files themselves are changed only as noted.

| File | Title on Commons | Author | Licence | Original size | Changes | Original image |
|---|---|---|---|---|---|---|
${gallery.map(g => `| \`${g.file}\` | [${decodeURIComponent(g.sourceUrl.split('File:')[1]).replace(/_/g, ' ')}](${g.sourceUrl}) | ${g.author} | [${g.license}](${g.licenseUrl}) | ${g.originalSize} | ${g.changes} | ${g.originalUrl} |`).join('\n')}

## Illustrative stills

\`client/public/stills/*.webp\` are renders of this project's own 3D scene, made with \`tools/render-stills.mjs\`. They are not photographs, and the site says so wherever it shows one.

## 3D models and textures

Every machine, the terrain, the sky and all surface textures are generated by the code in \`client/src/world\`. No third-party models or textures are used. They are illustrative, not manufacturer models or survey data.

## Typeface

Archivo, from the \`@fontsource-variable/archivo\` package, under the SIL Open Font License 1.1.
`);
console.log(`${gallery.length} photographs ready`);
