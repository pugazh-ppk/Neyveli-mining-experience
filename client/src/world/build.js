/* Builds the whole mine once, in steps, so the loader can report real progress. */
import * as THREE from 'three';
import { buildTerrain, buildOutland, buildSection, moveSection, seamFace, heightAt, LEVEL, TRENCH, LAKE, noise } from './terrain.js';
import { makeNoise, groundMaterial, sectionMaterial, skyMaterial, materials, shared } from './materials.js';
import { bwe, spreader, stacker, truck, drillRig, powerStation, pylon } from './machines.js';
import { conveyor } from './conveyor.js';
import { Kit } from './kit.js';

const wait = () => new Promise(r => setTimeout(r));
const place = (o, at, turn = 0) => { o.position.set(...at); o.rotation.y = turn; return o; };

/* Trucks keep left, as in India: the loop runs out on one lane and back on the other. */
export function haulLoop() {
  const mid = [[70, -172], [180, -172], [300, -172], [368, -166], [398, -140], [402, -60], [402, 40], [400, 120], [380, 158], [320, 170], [240, 172]], out = [], back = [];
  mid.forEach(([x, z], i) => { const a = mid[Math.max(i - 1, 0)], b = mid[Math.min(i + 1, mid.length - 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L * 5, nz = (b[0] - a[0]) / L * 5; out.push([x - nx, z - nz]); back.unshift([x + nx, z + nz]); });
  return new THREE.CatmullRomCurve3([...out, ...back].map(([x, z]) => new THREE.Vector3(x, heightAt(x, z), z)), true, 'centripetal');
}

/* A branch painted once to a small canvas: leaves around twigs, with clear gaps. */
function leafTexture() {
  const S = 256, c = Object.assign(document.createElement('canvas'), { width: S, height: S }), x = c.getContext('2d'); x.translate(S / 2, S / 2);
  for (let i = 0; i < 420; i++) {
    const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * 104 * (.78 + .22 * Math.sin(a * 5 + 1)), l = 8 + Math.random() * 9, v = 120 + Math.random() * 120 | 0;
    x.save(); x.rotate(a); x.translate(r, 0); x.rotate((Math.random() - .5) * 2.6); x.fillStyle = `rgb(${v},${v},${v * .86 | 0})`; x.beginPath(); x.ellipse(0, 0, l, l * .42, 0, 0, 7); x.fill(); x.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

function trees(count, cards) {
  // the crown: crossed branch cards set around lobes, lit as one rounded mass
  const pos = [], nor = [], uv = [], col3 = [], idx = [], lobes = [[0, 6.3, 0, 2.7], [1.9, 5.1, .6, 2.1], [-1.5, 5.3, 1.4, 2.1], [-.5, 5, -1.9, 2.1], [.4, 7.9, .3, 1.7]];
  const q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), n = new THREE.Vector3(), centre = new THREE.Vector3(0, 5.2, 0);
  for (let i = 0; i < cards; i++) {
    const [lx, ly, lz, lr] = lobes[i % lobes.length], u = Math.random() * 2 - 1, a = Math.random() * 6.28, s = Math.sqrt(1 - u * u), at = new THREE.Vector3(lx + Math.cos(a) * s * lr * .72, ly + u * lr * .6, lz + Math.sin(a) * s * lr * .72), w = 1.25 + Math.random() * .6, k = pos.length / 3;
    q.setFromEuler(e.set(Math.random() * 3, Math.random() * 6, Math.random() * 3)); const shade = .42 + .58 * THREE.MathUtils.smoothstep(at.y, 3.6, 8.6);
    for (const [X, Y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.set(X * w, Y * w, 0).applyQuaternion(q).add(at); n.copy(p).sub(centre).normalize(); n.y += .35; n.normalize(); pos.push(...p); nor.push(...n); uv.push((X + 1) / 2, (Y + 1) / 2); col3.push(shade, shade, shade); }
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  const crown = new THREE.BufferGeometry(); for (const [k, v, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col3, 3]]) crown.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); crown.setIndex(idx);
  const map = leafTexture(), m = new THREE.MeshStandardMaterial({ roughness: 1, vertexColors: true, map, alphaTest: .42, side: THREE.DoubleSide }), leaf = new THREE.InstancedMesh(crown, m, count);
  // keep the rounded lighting on the back of each card too
  m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;'); };
  leaf.customDepthMaterial = new THREE.MeshDepthMaterial({ map, alphaTest: .42, side: THREE.DoubleSide });
  const trunk = new Kit(); trunk.beam('steel', [0, -1, 0], [.15, 3.6, 0], .42); for (const [x, y, z] of lobes) trunk.beam('steel', [.1, 2.6, 0], [x * .8, y - .3, z * .8], .17);
  const woods = []; trunk.build(false).traverse(o => o.isMesh && woods.push(o.geometry)); const stem = new THREE.InstancedMesh(woods[0], new THREE.MeshStandardMaterial({ color: new THREE.Color(.12, .078, .048), roughness: 1 }), count);
  const d = new THREE.Object3D(), col = new THREE.Color(); let k = 0, guard = 0;
  while (k < count && guard++ < count * 40) {
    const far = Math.random() < .3, x = (Math.random() * 2 - 1) * (far ? 900 : 560), z = far ? -330 - Math.random() * 460 : 318 + Math.random() ** 1.3 * 380;
    if (Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz) < 1.18 || Math.hypot(x + 820, z + 540) < 250 || (Math.abs(x + 690) < 85 && z > -330 && z < 60)) continue;
    if (noise(x * .017 + 40, z * .017) < (far ? .56 : .34) || (Math.abs(x + 60) < 26 && z < 600)) continue;
    const s = .75 + Math.random() * .75; d.rotation.set((Math.random() - .5) * .12, Math.random() * 6.28, 0); d.position.set(x, heightAt(x, z) - .2, z); d.scale.set(s * (.9 + Math.random() * .25), s * (.85 + Math.random() * .4), s); d.updateMatrix();
    stem.setMatrixAt(k, d.matrix); leaf.setMatrixAt(k, d.matrix); leaf.setColorAt(k, col.setRGB(.19 + Math.random() * .10, .25 + Math.random() * .09, .045 + Math.random() * .03)); k++;
  }
  leaf.count = stem.count = k; leaf.castShadow = leaf.receiveShadow = true; leaf.frustumCulled = stem.frustumCulled = false; const g = new THREE.Group(); g.add(leaf, stem); return g;
}

function stockpile(len, w, h) {
  const nx = 26, nz = Math.round(len / 2.2), g = new THREE.PlaneGeometry(w, len, nx, nz).rotateX(-Math.PI / 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i) / w * 2, z = p.getZ(i), e = Math.min(1, (len / 2 - Math.abs(z)) / (w * .5)), cones = .86 + .14 * Math.abs(Math.sin(z * .21)); p.setY(i, Math.max(-.4, h * cones * Math.min(1 - Math.abs(x), e) * 1.05 + (noise(p.getX(i) * .7, z * .7) - .5) * .8 - .3)); }
  g.computeVertexNormals(); g.deleteAttribute('uv'); const m = new THREE.Mesh(g, materials().lignite); m.castShadow = m.receiveShadow = true; return m;
}

export async function buildMine(q, report) {
  const root = new THREE.Group(), ticks = [], add = o => { root.add(o); if (o.userData.tick) ticks.push(o.userData); return o; };
  report(8, 'Reading the ground'); await wait();
  makeNoise(q.rich ? 512 : 256);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24), skyMaterial()); sky.frustumCulled = false; sky.renderOrder = -1; add(sky);
  report(20, 'Surveying the benches'); await wait();
  const ground = groundMaterial(q.rich), terrain = add(new THREE.Mesh(buildTerrain(...q.terrain), ground)); terrain.receiveShadow = terrain.castShadow = true;
  const outland = add(new THREE.Mesh(buildOutland(), ground)); outland.position.y = -3;
  const section = new THREE.Mesh(buildSection(), sectionMaterial()); section.visible = false; section.frustumCulled = false; section.renderOrder = 2; add(section);
  section.userData.move = x => { moveSection(section.geometry, x); section.material.userData.seam.value = seamFace(x); };
  const lake = add(new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: new THREE.Color(.018, .034, .034), roughness: .07, metalness: .35 }))); lake.position.set(LAKE.x, LAKE.y, LAKE.z); lake.scale.set(LAKE.rx * 1.3, 1, LAKE.rz * 1.3);

  report(42, 'Assembling the excavators'); await wait();
  const cutter = add(place(bwe(), [40, LEVEL.bench1, -249], Math.PI / 2)), second = add(place(bwe(), [-170, LEVEL.bench2, -163], Math.PI / 2)), seam = add(place(bwe({ lignite: true }), [-20, LEVEL.floor, -9], Math.PI / 2));
  second.userData.tick = (f => t => f.call(second.userData, t + 31))(second.userData.tick); seam.userData.tick = (f => t => f.call(seam.userData, t + 17))(seam.userData.tick);
  report(56, 'Assembling the spreader and stacker'); await wait();
  const dump = add(place(spreader(), [20, LEVEL.dumpHigh, 252], Math.PI / 2 + .25)); add(place(stacker(), [-690, 0, -150]));
  add(place(drillRig(), [212, heightAt(212, -352), -352], .4)); add(place(drillRig(), [120, heightAt(120, -388), -388], -1));

  report(68, 'Laying the conveyors'); await wait();
  const belt = (pts, o) => add(conveyor(pts, { ground: heightAt, detail: q.detail, lumps: q.lumps, spacing: q.detail ? 6 : 12, ...o })), over = (x, z, y = 1.7) => [x, heightAt(x, z) + y, z];
  belt([[-300, LEVEL.bench1 + 1.9, -223], [462, LEVEL.bench1 + 1.9, -223], [464, LEVEL.bench1 + 1.9, 262], [440, LEVEL.dumpHigh + 2.6, 284 - 44], [40, LEVEL.dumpHigh + 2, 240]], { load: 'spoil' });
  belt([[-300, LEVEL.bench2 + 1.9, -137], [364, LEVEL.bench2 + 1.9, -137], [364, LEVEL.bench2 + 1.9, 96], [340, LEVEL.dumpLow + 2.4, 138], [90, LEVEL.dumpLow + 2, 138]], { load: 'spoil', lumps: q.lumps >> 1 });
  belt([[150, LEVEL.floor + 1.9, 18], [-190, LEVEL.floor + 1.9, 18], [TRENCH.x0, LEVEL.floor + 2.2, 22], [TRENCH.x1, 6, 22], [-690, 8, 22]], { width: 3.6, lumps: q.lumps * 2 });
  belt([[-690, 3, 22], over(-690, -262)], { width: 3, lumps: q.lumps }); belt([[-690, 3, -262], [-724, 3, -300], [-790, 40, -470]], { width: 3, lumps: q.lumps >> 1 });
  add(place(stockpile(200, 40, 13), [-722, .2, -150])); add(place(stockpile(170, 40, 11), [-658, .2, -140]));
  if (q.detail) { const rails = new Kit(); for (const x of [-694.5, -685.5]) rails.box('bare', [.3, .3, 260], [x, .3, -130]); root.add(rails.build(false)); }

  report(80, 'Raising the power station'); await wait();
  const plant = add(place(powerStation(), [-840, 0, -560], .35)); plant.updateMatrixWorld();
  const steam = plant.userData.tops.map(([x, y, z, r]) => [...plant.localToWorld(new THREE.Vector3(x, y, z)).toArray(), r]);
  for (let i = 0; i < 7; i++) { const x = -640 + i * 175, z = -640 - i * 34; add(place(pylon(), [x, heightAt(x, z), z], .19)); }
  { const k = new Kit(); for (let i = 0; i < 6; i++) for (const [s, y] of [[-8, 29], [8, 29], [-8, 35], [8, 35], [-8, 41], [8, 41]]) { const A = new THREE.Vector3(-640 + i * 175, y, -640 - i * 34 + s), B = new THREE.Vector3(-465 + i * 175, y, -674 - i * 34 + s); let last = A; for (let j = 1; j <= 8; j++) { const t = j / 8, P = A.clone().lerp(B, t); P.y -= Math.sin(t * Math.PI) * 6; k.beam('steel', last, P, .14); last = P; } } root.add(k.build(false)); }

  report(88, 'Planting the new land'); await wait();
  add(trees(q.trees, q.rich ? 46 : 26));
  const path = haulLoop(), len = path.getLength(), fleet = Array.from({ length: q.rich ? 6 : 4 }, (_, i, n = q.rich ? 6 : 4) => { const m = truck(); root.add(m); m.scale.setScalar(1.35); return { m, at: i / n }; }), a = new THREE.Vector3(), b = new THREE.Vector3();
  const truckTick = (t, dt) => { for (const f of fleet) { f.at = (f.at + dt * 8.5 / len) % 1; path.getPointAt(f.at, a); path.getPointAt((f.at + 6 / len) % 1, b); const y0 = heightAt(a.x, a.z), y1 = heightAt(b.x, b.z); f.m.position.set(a.x, (y0 + y1) / 2 - .1, a.z); f.m.rotation.set(0, -Math.atan2(b.z - a.z, b.x - a.x), Math.atan2(y1 - y0, 6), 'YXZ'); f.m.userData.roll(dt * 8.5 / 1.35); } };
  truckTick(0, 0); ticks.push({ tick: truckTick });
  report(94, 'Checking the light'); await wait();

  const wheelAt = m => m.userData.wheel.getWorldPosition(new THREE.Vector3()), tipV = new THREE.Vector3();
  const emitters = () => [wheelAt(cutter), wheelAt(second), wheelAt(seam), tipV.set(dump.userData.tip[0], dump.userData.tip[1], 0).applyMatrix4(dump.userData.upper.matrixWorld)];
  return { root, sky, section, steam, fleet, emitters, tick(t, dt) { shared.uTime.value = t; for (const u of ticks) u.tick(t, dt); } };
}
