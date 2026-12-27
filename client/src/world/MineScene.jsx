import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls, PerformanceMonitor } from '@react-three/drei';
import { Bloom, EffectComposer, N8AO, SMAA, Vignette, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import * as THREE from 'three';
import gsap from 'gsap';
import { QUALITY, useMine } from '../lib/store.js';
import { SUN } from './materials.js';
import { buildMine } from './build.js';
import { heightAt } from './terrain.js';
import { rig } from './rig.js';
import { Air } from './Air.jsx';
import { HERO, LAND, SPOTS, STORY, STORY_CUT, WINDOW, ZONES } from './views.js';

const v = new THREE.Vector3(), OPEN = 1e5;

const ease = t => t * t * t * (t * (t * 6 - 15) + 10);
const mix = (a, b, t) => a.map((n, i) => n + (b[i] - n) * t);
function storyView(t) {
  const i = Math.min(STORY.length - 2, Math.floor(t)), k = ease(THREE.MathUtils.clamp((t - i - .22) / .56, 0, 1)), [p, q, f] = STORY[i], [P, Q, F] = STORY[i + 1], pos = mix(p, P, k), d = Math.hypot(P[0] - p[0], P[2] - p[2]);
  pos[1] += Math.sin(k * Math.PI) * Math.min(d * .22, 90);          // climb over the ground between stations
  return [pos, mix(q, Q, k), f + (F - f) * k];
}

function CameraRig({ controls }) {
  const { camera, size } = useThree(), now = useRef({ pos: new THREE.Vector3(...HERO.from[0]), target: new THREE.Vector3(...HERO.from[1]), fov: 38 }), fresh = useRef(true);
  const view = useMine(s => s.view), zone = useMine(s => s.zone), still = useMine(s => s.still);
  useEffect(() => {
    const c = controls.current; if (view !== 'explore' || !c) return;
    const [p, q] = ZONES[zone].view, wide = Math.max(1, 1.25 / (size.width / size.height)), P = new THREE.Vector3(...p), Q = new THREE.Vector3(...q); P.sub(Q).multiplyScalar(Math.min(wide, 1.7)).add(Q);
    const A = camera.position.clone(), B = c.target.clone().lerp(now.current.target, fresh.current ? 1 : 0), d = A.distanceTo(P), s = { t: 0 }, f0 = camera.fov; fresh.current = false; c.enabled = false;
    const apply = () => { const t = s.t; camera.position.lerpVectors(A, P, t); camera.position.y += Math.sin(t * Math.PI) * Math.min(d * .16, 80); c.target.lerpVectors(B, Q, t); camera.fov = f0 + (45 - f0) * t; camera.updateProjectionMatrix(); c.update(); };
    const tw = gsap.to(s, { t: 1, duration: still ? 0 : THREE.MathUtils.clamp(d / 170, 1.3, 3.4), ease: 'power2.inOut', onUpdate: apply, onComplete: () => { apply(); c.enabled = true; } });
    return () => { tw.kill(); c.enabled = true; };
  }, [view, zone]);
  useEffect(() => { if (view === 'explore') return; if (!fresh.current) { now.current.pos.copy(camera.position); now.current.target.copy(controls.current?.target || now.current.target); now.current.fov = camera.fov; fresh.current = true; } }, [view]);
  const shift = useRef([0, 0]);
  useFrame((_, dt) => {                // keep the subject in the part of the screen that panels leave free
    const s = useMine.getState(), narrow = size.width <= 980, panel = s.view === 'explore' && s.machine, card = s.view === 'story';
    const to = narrow ? [0, panel || card ? size.height * .24 : 0] : [panel ? Math.min(210, size.width * .16) : card ? size.width * .1 : s.view === 'hero' ? -size.width * .13 : 0, 0], k = still ? 1 : 1 - Math.exp(-dt * 4), n = shift.current;
    n[0] += (to[0] - n[0]) * k; n[1] += (to[1] - n[1]) * k; if (Math.abs(n[0]) + Math.abs(n[1]) < .5) { if (camera.view?.enabled) camera.clearViewOffset(); } else camera.setViewOffset(size.width, size.height, n[0], n[1], size.width, size.height);
  });
  useFrame(({ clock, pointer }, dt) => {
    if (view === 'explore') { const g = heightAt(camera.position.x, camera.position.z) + 3; if (camera.position.y < g) camera.position.y = g; return; }
    if (import.meta.env.DEV && window.__pose) { const [p, q, f] = window.__pose; camera.position.set(...p); camera.lookAt(...q); camera.fov = f; camera.updateProjectionMatrix(); return; }   // used by tools/render-stills.mjs
    let pos, target, fov; const t = still ? 0 : clock.elapsedTime;
    if (view === 'story') [pos, target, fov] = storyView(rig.story * (STORY.length - 1));
    else if (view === 'window') { const a = Math.sin(t * .05) * .16 + rig.window * .25; [pos, target, fov] = WINDOW; const x = pos[0] - target[0], z = pos[2] - target[2]; pos = [target[0] + x * Math.cos(a) - z * Math.sin(a), pos[1], target[2] + x * Math.sin(a) + z * Math.cos(a)]; }
    else if (view === 'land') { [pos, target, fov] = LAND; pos = [pos[0] + Math.sin(t * .06) * 14 - rig.land * 40, pos[1] + rig.land * 6, pos[2] - rig.land * 30]; }
    else { const k = still ? .35 : Math.min(1, .5 - .5 * Math.cos(t * .045)); pos = mix(HERO.from[0], HERO.to[0], k); target = mix(HERO.from[1], HERO.to[1], k); fov = 38; pos[1] += rig.hero * 26; pos[2] += rig.hero * 30; }
    const aspect = size.width / size.height; if (aspect < 1.2) fov += (1.2 - aspect) * 34;
    const n = now.current, k = still ? 1 : 1 - Math.exp(-dt * 3.2); n.pos.lerp(v.set(...pos), k); n.target.lerp(v.set(...target), k); n.fov += (fov - n.fov) * k;
    camera.position.copy(n.pos); camera.lookAt(v.copy(n.target).add(still ? ZERO : OFF.set(pointer.x * 2.4, pointer.y * 1.4, 0)));
    if (Math.abs(camera.fov - n.fov) > .01) { camera.fov = n.fov; camera.updateProjectionMatrix(); }
  });
  return null;
}
const ZERO = new THREE.Vector3(), OFF = new THREE.Vector3();

/* A clipping plane opens the ground; the section curtain hangs at the cut. */
function Geology({ mine }) {
  const { gl } = useThree(), plane = useMemo(() => new THREE.Plane(new THREE.Vector3(-1, 0, 0), OPEN), []), x = useRef(900), labels = useRef();
  const geology = useMine(s => s.geology), cut = useMine(s => s.cut), view = useMine(s => s.view), stage = useMine(s => s.stage);
  useEffect(() => { gl.clippingPlanes = [plane]; return () => { gl.clippingPlanes = []; }; }, []);
  const story = view === 'story' && stage === 0, on = (view === 'explore' && geology) || story, still = useMine(s => s.still);
  useFrame((_, dt) => {
    const to = on ? (story ? STORY_CUT : cut) : 620; if (!on && x.current > 610) { mine.section.visible = false; plane.constant = OPEN; if (labels.current) labels.current.visible = false; x.current = 620; return; }
    const last = x.current; x.current += (to - last) * (still ? 1 : 1 - Math.exp(-dt * (on ? 2.6 : 4))); mine.section.visible = true; plane.constant = x.current + .06;
    if (Math.abs(last - x.current) > .01 || !mine.section.userData.set) { mine.section.userData.move(x.current); mine.section.userData.set = true; }
    if (labels.current) { labels.current.visible = on; labels.current.position.x = x.current + 1; }
  });
  return <group ref={labels} visible={false}>{on && [['Overburden', 'sandstone and clay', -30, -360], ['Lignite seam', 'the fuel', -69, -360], ['Aquifer', 'water under pressure', -118, -330], ['Backfill', 'overburden put back', -44, 330]].map(([a, b, y, z]) =>
    <Html key={a} position={[0, y, z]} center zIndexRange={[20, 0]} className="strata"><b>{a}</b><span>{b}</span></Html>)}</group>;
}

function Hotspots() {
  const { view, geology, cut, goTo, zone } = useMine(); if (view !== 'explore') return null;
  return SPOTS.filter(s => !geology || s.at[0] < cut).map(s => <Html key={s.zone} position={s.at} center zIndexRange={[30, 0]}>
    <button className="spot" aria-pressed={zone === s.zone} onClick={() => goTo(s.zone, s.machine)}><i /><span>{s.label}</span></button></Html>);
}
/* The truck marker follows a moving truck. */
function TruckSpot({ mine }) {
  const ref = useRef(), { view, geology, goTo, zone } = useMine(); useFrame(() => { const p = mine.fleet[1].m.position; ref.current?.position.set(p.x, p.y + 9, p.z); });
  return <group ref={ref}>{view === 'explore' && !geology && <Html center zIndexRange={[30, 0]}><button className="spot" aria-pressed={zone === 'haul'} onClick={() => goTo('haul', 'mining-truck')}><i /><span>Mining truck</span></button></Html>}</group>;
}

function Sun({ size, every }) {
  const light = useRef(), n = useRef(0), { scene, gl } = useThree(); useEffect(() => { gl.shadowMap.autoUpdate = false; }, []); useEffect(() => { scene.add(light.current.target); }, []);
  const last = useRef(new THREE.Vector3(1e9, 0, 0)), f = useRef(new THREE.Vector3());
  useFrame(({ camera }) => {          // shadows follow what the camera looks at, in steps so edges stay steady
    camera.getWorldDirection(v); const y = Math.min(v.y, -.12), d = Math.min((camera.position.y + 35) / -y, 300); f.current.copy(camera.position).addScaledVector(v, Math.max(d, 60)).setY(-35); f.current.x = Math.round(f.current.x / 40) * 40; f.current.z = Math.round(f.current.z / 40) * 40;
    if (n.current++ % every === 0) gl.shadowMap.needsUpdate = true;   // machines move slowly, so shadows need not be redrawn every frame
    if (f.current.distanceToSquared(last.current) > 1) { gl.shadowMap.needsUpdate = true; last.current.copy(f.current); light.current.target.position.copy(f.current); light.current.position.copy(f.current).addScaledVector(SUN, 620); }
  });
  return <directionalLight ref={light} color={[1, .70, .43]} intensity={6.4} castShadow shadow-mapSize={[size, size]} shadow-bias={-.0006} shadow-normalBias={.9}><orthographicCamera attach="shadow-camera" args={[-330, 330, 330, -330, 50, 1300]} /></directionalLight>;
}

export function MineScene() {
  const { gl, scene } = useThree(), quality = useMine(s => s.quality), still = useMine(s => s.still), view = useMine(s => s.view), geology = useMine(s => s.geology), set = useMine(s => s.set), [mine, setMine] = useState(null), controls = useRef(), q = QUALITY[quality], sky = useRef(), frames = useRef(0);
  useEffect(() => {
    let live = true, made; frames.current = 0;
    buildMine(q, (progress, step) => live && set({ progress, step })).then(m => {
      if (!live) return; made = m;
      const pm = new THREE.PMREMGenerator(gl), s = new THREE.Scene(), dome = m.sky.clone(); s.add(dome); if (import.meta.env.DEV) window.__mineWorld = m; scene.environment = pm.fromScene(s, .02, .1, 10).texture; scene.environmentIntensity = .55; pm.dispose(); setMine(m);
    }).catch(e => { console.error(e); if (live) set({ webgl: false }); });
    return () => { live = false; setMine(null); made?.root.traverse(o => o.geometry?.dispose()); };
  }, [quality]);
  const { camera } = useThree();
  useFrame(({ clock }, dt) => { if (!mine) return; mine.sky.position.copy(camera.position); if (!still) mine.tick(clock.elapsedTime + 40, Math.min(dt, .05)); else if (!frames.current) mine.tick(40, 0); if (++frames.current === 3) set({ progress: 100, step: 'Ready', ready: true }); });
  return <>
    <fogExp2 attach="fog" args={['#8a6a50', .00044]} />
    <Sun size={q.shadow} every={q.shadowEvery} />
    <hemisphereLight args={[new THREE.Color(.42, .46, .55), new THREE.Color(.20, .12, .07), .62]} />
    {mine && <><primitive object={mine.root} ref={sky} /><Air mine={mine} count={q.dust} still={still} /><Geology mine={mine} /><Hotspots /><TruckSpot mine={mine} /></>}
    <OrbitControls ref={controls} makeDefault enabled={view === 'explore'} enableDamping dampingFactor={.07} minDistance={26} maxDistance={620} maxPolarAngle={1.5} zoomSpeed={.7} rotateSpeed={.6} />
    <CameraRig controls={controls} />
    {!still && <PerformanceMonitor flipflops={3} onDecline={() => useMine.setState(s => ({ dprScale: Math.max(.6, s.dprScale - .15) }))} onIncline={() => useMine.setState(s => ({ dprScale: Math.min(1, s.dprScale + .1) }))} />}
    {q.post && mine && <EffectComposer multisampling={0} enableNormalPass={false}>
      <N8AO halfRes aoRadius={7} distanceFalloff={1.2} intensity={2.2} color="#0a0604" />
      <Bloom mipmapBlur intensity={.5} luminanceThreshold={1.05} luminanceSmoothing={.3} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette offset={.22} darkness={geology ? .4 : .62} />
      <SMAA />
    </EffectComposer>}
  </>;
}
