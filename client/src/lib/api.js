/* Reads the Express API. The static build reads the same responses, exported to files. */
import { useCallback, useEffect, useState } from 'react';

const base = (import.meta.env.VITE_API_URL || '').replace(/\/$/, ''), isStatic = import.meta.env.VITE_STATIC_API === 'true';
const cache = new Map();

export async function fetchApi(name) {
  if (cache.has(name)) return cache.get(name);
  const res = await fetch(isStatic ? `./api/${name}.json` : `${base}/api/${name}`);
  if (!res.ok) throw new Error(`The mine data service answered ${res.status}`);
  const body = await res.json(); cache.set(name, body); return body;
}

export function useApi(name) {
  const [state, setState] = useState({ data: null, sources: {}, error: null });
  const load = useCallback(() => { setState(s => ({ ...s, error: null })); fetchApi(name).then(b => setState({ ...b, error: null }), error => setState({ data: null, sources: {}, error })); }, [name]);
  useEffect(load, [load]);
  return { ...state, retry: load };
}
export const asset = path => `${import.meta.env.BASE_URL}${path}`;
