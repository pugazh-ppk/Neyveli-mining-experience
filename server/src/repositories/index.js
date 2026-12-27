/* The only place that knows where data lives. Routes call these async methods,
   so a database can replace the JSON files without touching the API. */
import { readFile } from 'node:fs/promises';

const cache = new Map();
async function load(name) {
  if (!cache.has(name)) cache.set(name, JSON.parse(await readFile(new URL(`../data/${name}.json`, import.meta.url), 'utf8')));
  return cache.get(name);
}

/* Attach the title and URL of every source id used in a payload. */
async function withSources(data) {
  const all = await load('sources'), used = {};
  JSON.stringify(data, (key, value) => {
    for (const id of key === 'source' ? [value] : key === 'sources' && Array.isArray(value) ? value : []) if (all[id]) used[id] = all[id];
    return value;
  });
  return { data, sources: used };
}

export const repository = {
  mines: async () => withSources(await load('mines')),
  mine: async id => { const mine = (await load('mines')).mines.find(m => m.id === id); return mine && withSources(mine); },
  machinery: async () => withSources(await load('machinery')),
  machine: async id => { const machine = (await load('machinery')).find(m => m.id === id); return machine && withSources(machine); },
  process: async () => withSources(await load('mining-process')),
  statistics: async () => withSources(await load('statistics')),
  gallery: async subject => { const all = await load('gallery'); return { data: subject ? all.filter(p => p.subjects.includes(subject)) : all, sources: {} }; }
};
