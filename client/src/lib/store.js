import { create } from 'zustand';

export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function hasWebGL() { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } }

function guessQuality() {
  const phone = matchMedia('(pointer: coarse)').matches && innerWidth < 900, cores = navigator.hardwareConcurrency || 4, memory = navigator.deviceMemory || 8;
  if (phone || cores <= 4 || memory <= 4) return 'low';
  return cores >= 8 && memory >= 8 ? 'high' : 'medium';
}
const wanted = new URLSearchParams(location.search).get('quality');

export const QUALITY = {
  low: { dpr: 1, shadow: 1024, shadowEvery: 4, terrain: [230, 210], post: false, rich: false, detail: 0, lumps: 24, trees: 500, dust: 180 },
  medium: { dpr: 1.35, shadow: 2048, shadowEvery: 2, terrain: [340, 310], post: true, rich: true, detail: 1, lumps: 90, trees: 1200, dust: 420 },
  high: { dpr: 1.75, shadow: 4096, shadowEvery: 1, terrain: [470, 430], post: true, rich: true, detail: 1, lumps: 160, trees: 2000, dust: 700 }
};

/* view: which part of the page the mine camera is serving
   'hero' | 'story' | 'window' | 'land' | 'explore' */
export const useMine = create((set, get) => ({
  webgl: hasWebGL(), quality: QUALITY[wanted] ? wanted : guessQuality(), dprScale: 1,
  progress: 0, step: 'Starting', ready: false, visible: true,
  view: 'hero', stage: 0, zone: 'overview', machine: null, geology: false, cut: 120, still: reducedMotion.matches,
  set,
  enter(zone = 'overview', machine = null) { set({ view: 'explore', zone, machine, geology: false }); },
  leave() { set({ view: get().lastView || 'hero', machine: null, geology: false }); },
  goTo(zone, machine = null) { set({ zone, machine }); }
}));
reducedMotion.addEventListener('change', e => useMine.setState({ still: e.matches }));
