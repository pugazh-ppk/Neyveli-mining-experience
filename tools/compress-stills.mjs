/* Turns the rendered PNG stills into the WebP files the site uses. */
import { readdir, unlink } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
const dir = fileURLToPath(new URL('../client/public/stills/', import.meta.url));
for (const f of (await readdir(dir)).filter(f => f.endsWith('.png'))) { await sharp(dir + f).webp({ quality: 84 }).toFile(dir + f.replace('.png', '.webp')); await unlink(dir + f); console.log(f); }
