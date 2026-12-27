/* A belt conveyor along any 3D path: steel frame, rollers, troughed moving belt,
   a moving load, and loose lumps riding on top. */
import * as THREE from 'three';
import { Kit } from './kit.js';
import { materials, shared } from './materials.js';

const profile = [[-1, .62], [-.55, .12], [0, 0], [.55, .12], [1, .62]], mound = [[-.62, .3], [-.36, .72], [0, .9], [.36, .74], [.62, .3]];

function ribbon(curve, len, w, shape, lift, step) {
  const n = Math.ceil(len / step), pos = [], uv = [], idx = [], m = shape.length, side = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= n; i++) {
    const p = curve.getPointAt(i / n), t = curve.getTangentAt(i / n); side.crossVectors(t, up).normalize();
    shape.forEach(([x, y], j) => { pos.push(p.x + side.x * x * w / 2, p.y + lift + y * w * .42, p.z + side.z * x * w / 2); uv.push(i / n * len, j / (m - 1)); });
    if (i < n) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

/* Texture coordinates slide with time, and the mound bulges move with them. */
function moving(color, speed, amp) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: .92, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.uniforms.uTime = shared.uTime; s.uniforms.uNoise = shared.uNoise;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying vec2 vB; uniform sampler2D uNoise;')
      .replace('#include <begin_vertex>', `vB = vec2(uv.x - uTime * ${speed.toFixed(2)}, uv.y); vec3 transformed = position; ${amp ? `transformed.y += (texture2D(uNoise, vec2(vB.x / 23., uv.y * .15)).r - .55) * ${amp.toFixed(2)} * sin(uv.y * 3.1416);` : ''}`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vB; uniform sampler2D uNoise;')
      .replace('#include <color_fragment>', amp ? 'float g1 = texture2D(uNoise, vB * vec2(.22, .55)).r, g2 = texture2D(uNoise, vB * vec2(.9, 2.)).g; diffuseColor.rgb *= .35 + 1.5 * g1 * g2 + .3 * g2;' : 'diffuseColor.rgb *= .8 + .5 * texture2D(uNoise, vB * vec2(.05, .4)).g + .5 * step(.985, fract(vB.x / 14.));');
  };
  return m;
}
const mats = {};
const mat = kind => mats[kind] ||= kind === 'belt' ? moving(new THREE.Color(.035, .035, .037), 4.2, 0) : kind === 'lignite' ? moving(new THREE.Color(.045, .029, .019), 4.2, .5) : moving(new THREE.Color(.33, .19, .10), 4.2, .5);
let rockGeo;

export function conveyor(points, { ground, width = 3, load = 'lignite', lumps = 120, spacing = 6, detail = 1 } = {}) {
  const curve = new THREE.CurvePath(), P = points.map(p => new THREE.Vector3(...p)); for (let i = 1; i < P.length; i++) curve.add(new THREE.LineCurve3(P[i - 1], P[i]));
  const root = new THREE.Group(), k = new Kit(), up = new THREE.Vector3(0, 1, 0);
  for (let s = 1; s < P.length; s++) {
    const a = P[s - 1], b = P[s], L = a.distanceTo(b), t = b.clone().sub(a).normalize(), side = new THREE.Vector3().crossVectors(t, up).normalize(), n = Math.max(1, Math.round(L / spacing)), h = width / 2 + .35;
    for (const x of [-1, 1]) k.beam('steel', a.clone().addScaledVector(side, x * h).setY(a.y - .1), b.clone().addScaledVector(side, x * h).setY(b.y - .1), .24);
    for (let i = 0; i <= n; i++) {
      const p = a.clone().lerp(b, i / n), g = ground ? ground(p.x, p.z) : p.y - 1.6, clear = p.y - g, L1 = p.clone().addScaledVector(side, -h), R1 = p.clone().addScaledVector(side, h);
      if (clear > 5) {                                    // raised gantry
        if (i % 4 === 0) for (const [q, x] of [[L1, -1], [R1, 1]]) k.beam('steel', q, [q.x + side.x * x * clear * .12, ground(q.x, q.z) - 1, q.z + side.z * x * clear * .12], .5);
        if (i % 4 === 0 && clear > 9) k.beam('steel', [L1.x, L1.y - clear * .5, L1.z], [R1.x, R1.y - clear * .5, R1.z], .3);
      } else for (const q of [L1, R1]) k.beam('steel', q, [q.x, g - .4, q.z], .2);
      if (detail) { const r = new THREE.CylinderGeometry(.13, .13, width * .5, 7); k.add('bare', r, { at: p.clone().setY(p.y - .02), quat: new THREE.Quaternion().setFromUnitVectors(up, side) }); for (const x of [-1, 1]) k.beam('steel', p.clone().addScaledVector(side, x * width * .26).setY(p.y - .02), p.clone().addScaledVector(side, x * h).setY(p.y + width * .24), .12); }
    }
    if (a.y - (ground ? ground(a.x, a.z) : 0) > 5 || b.y - (ground ? ground(b.x, b.z) : 0) > 5) k.truss('steel', a.clone().setY(a.y - 1.2), b.clone().setY(b.y - 1.2), width + .9, 1.9, Math.max(2, Math.round(L / 5)), .16);
    // transfer house and drive at every change of direction
    if (s < P.length - 1) k.box('pale', [6, 5.4, 6], [b.x, b.y + 1.6, b.z]).box('steel', [6.6, .35, 6.6], [b.x, b.y + 4.5, b.z]).box('steel', [6.05, 1, 3], [b.x, b.y + 2.4, b.z]).box('paint', [6.4, .5, 6.4], [b.x, b.y - .9, b.z]);
  }
  root.add(k.build());
  const len = curve.getLength(), step = detail ? 2.2 : 4;
  for (const [kind, shape, lift] of [['belt', profile, 0], [load, mound, .02]]) { const m = new THREE.Mesh(ribbon(curve, len, width, shape, lift, step), mat(kind)); m.receiveShadow = true; root.add(m); }
  if (lumps) {
    if (!rockGeo) { rockGeo = new THREE.IcosahedronGeometry(1, 1); const p = rockGeo.attributes.position; for (let i = 0; i < p.count; i++) { const n = .78 + .34 * Math.abs(Math.sin(p.getX(i) * 9.1 + p.getY(i) * 5.3 + p.getZ(i) * 7.7)); p.setXYZ(i, p.getX(i) * n, p.getY(i) * n * .8, p.getZ(i) * n); } rockGeo.computeVertexNormals(); }
    const rocks = new THREE.InstancedMesh(rockGeo, materials()[load === 'lignite' ? 'lignite' : 'earth'], lumps), d = new THREE.Object3D(), p = new THREE.Vector3(), t = new THREE.Vector3(), sd = new THREE.Vector3();
    const seed = Array.from({ length: lumps }, () => [Math.random(), (Math.random() - .5) * .7, .14 + Math.random() ** 2 * .34, Math.random() * 6]); rocks.frustumCulled = false; root.add(rocks);
    root.userData.tick = time => { for (let i = 0; i < lumps; i++) { const [u, x, r, q] = seed[i], f = (u + time * 4.2 / len) % 1; curve.getPointAt(f, p); curve.getTangentAt(f, t); sd.crossVectors(t, up).normalize(); d.position.copy(p).addScaledVector(sd, x * width * .5); d.position.y += width * (.36 - Math.abs(x) * .22) + .02; d.rotation.set(q, q * 2, q); d.scale.setScalar(r * width / 3 * 1.2); d.updateMatrix(); rocks.setMatrixAt(i, d.matrix); } rocks.instanceMatrix.needsUpdate = true; };
    root.userData.tick(0);
  }
  return root;
}

/* A short stand-alone length for the machinery preview. */
export function conveyorSample() {
  const g = conveyor([[-14, 1.7, 0], [13, 3.6, 0]], { ground: () => 0, width: 3, lumps: 46, spacing: 2.4 }), k = new Kit();
  k.cyl('steel', .75, 3.5, [13.6, 3.1, 0], 'z', 28).cyl('steel', .6, 3.5, [-14.6, 1.3, 0], 'z', 24).box('paint', [2.4, 1.6, 1.4], [12.8, 2.9, 3.1]).cyl('pale', .62, 2.2, [11, 2.8, 3.1], 'x', 20).box('steel', [6, .4, 2.4], [12, 1.7, 3]);
  for (const x of [9.6, 14.4]) for (const z of [-2, 4]) k.beam('steel', [x, 0, z], [x, 3, z], .3); k.plate('paint', [[-1, 0], [2.6, 0], [2.2, 2.2], [-.6, 2.2]], 3.8, [13.2, 3.4, 0]); k.rail('paint', [[-13, 1.7, -2.6], [9, 3.3, -2.6]]).box('steel', [22, .1, .9], [-2, 2.4, -2.6], [0, 0, .07]);
  g.add(k.build()); return g;
}
