/* Saves the API's own responses as files, for hosting the client without a server. */
import { mkdir, writeFile } from 'node:fs/promises';
import { repository as r } from '../server/src/repositories/index.js';
const out = new URL('../client/public/api/', import.meta.url); await mkdir(out, { recursive: true });
for (const [name, get] of Object.entries({ mines: r.mines, machinery: r.machinery, 'mining-process': r.process, statistics: r.statistics, gallery: () => r.gallery() })) await writeFile(new URL(`${name}.json`, out), JSON.stringify(await get()));
console.log('API responses exported to client/public/api');
