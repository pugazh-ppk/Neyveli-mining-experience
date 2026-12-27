/* A small steel-fabrication kit. Parts are placed one by one, then merged into a
   single mesh per material, so a machine with a thousand members costs a few draw calls. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { materials } from './materials.js';

const V = p => p.isVector3 ? p : new THREE.Vector3(...p), UP = new THREE.Vector3(0, 1, 0);

export class Kit {
  parts = {};
  add(mat, geo, { at = [0, 0, 0], turn = [0, 0, 0], quat, scale } = {}) {
    if (!geo.index) geo.setIndex([...Array(geo.attributes.position.count).keys()]);
    geo.applyMatrix4(new THREE.Matrix4().compose(V(at), quat || new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), scale ? V(scale) : new THREE.Vector3(1, 1, 1)));
    (this.parts[mat] ||= []).push(geo); return this;
  }
  box(mat, size, at, turn) { return this.add(mat, new THREE.BoxGeometry(...size), { at, turn }); }
  /* cylinder along an axis: 'x' | 'y' | 'z' */
  cyl(mat, r, len, at, axis = 'y', seg = 20, r2 = r) { return this.add(mat, new THREE.CylinderGeometry(r2, r, len, seg), { at, turn: axis === 'x' ? [0, 0, Math.PI / 2] : axis === 'z' ? [Math.PI / 2, 0, 0] : [0, 0, 0] }); }
  beam(mat, a, b, t = .3, round = false) {
    a = V(a); b = V(b); const d = b.clone().sub(a), L = d.length();
    return this.add(mat, round ? new THREE.CylinderGeometry(t / 2, t / 2, L, 6) : new THREE.BoxGeometry(t, L, t), { at: a.clone().addScaledVector(d, .5), quat: new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()) });
  }
  /* Lattice girder from a to b. It can taper: w/h at the start, w2/h2 at the end. */
  truss(mat, a, b, w, h, bays, t = .32, w2 = w, h2 = h) {
    a = V(a); b = V(b); const dir = b.clone().sub(a).normalize(), side = new THREE.Vector3().crossVectors(dir, UP).normalize(), up = new THREE.Vector3().crossVectors(side, dir), s = t * .55;
    const at = (i, sx, sy) => { const k = i / bays; return a.clone().lerp(b, k).addScaledVector(side, sx * (w + (w2 - w) * k) / 2).addScaledVector(up, sy * (h + (h2 - h) * k) / 2); };
    for (const x of [-1, 1]) for (const y of [-1, 1]) this.beam(mat, at(0, x, y), at(bays, x, y), t);
    for (let i = 0; i <= bays; i++) {
      for (const x of [-1, 1]) this.beam(mat, at(i, x, -1), at(i, x, 1), s);
      for (const y of [-1, 1]) this.beam(mat, at(i, -1, y), at(i, 1, y), s);
      if (i < bays) { const f = i % 2 ? 1 : -1; for (const x of [-1, 1]) this.beam(mat, at(i, x, f), at(i + 1, x, -f), s); this.beam(mat, at(i, f, 1), at(i + 1, -f, 1), s); this.beam(mat, at(i, -f, -1), at(i + 1, f, -1), s); }
    }
    return this;
  }
  rail(mat, pts, h = 1.1) {
    for (let i = 1; i < pts.length; i++) {
      const a = V(pts[i - 1]), b = V(pts[i]), n = Math.max(1, Math.round(a.distanceTo(b) / 2)), u = y => new THREE.Vector3(0, y, 0);
      for (const y of [h, h * .55]) this.beam(mat, a.clone().add(u(y)), b.clone().add(u(y)), .07);
      for (let k = 0; k <= n; k++) { const p = a.clone().lerp(b, k / n); this.beam(mat, p, p.clone().add(u(h)), .07); }
    }
    return this;
  }
  /* Extrude a side profile [[x, y], ...] across the width (z). */
  plate(mat, profile, width, at = [0, 0, 0], turn) {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(profile.map(p => new THREE.Vector2(...p))), { depth: width, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 1 }); g.translate(0, 0, -width / 2);
    return this.add(mat, g, { at, turn });
  }
  /* A crawler track: rounded shoe belt, grousers, road wheels, side frame. */
  crawler(at, len = 12, h = 2.6, w = 2.4) {
    const r = h / 2, s = new THREE.Shape(), [x, y, z] = at; s.absarc(len / 2 - r, r, r, -Math.PI / 2, Math.PI / 2); s.absarc(-len / 2 + r, r, r, Math.PI / 2, Math.PI * 1.5);
    const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 8 }); g.translate(x, y, z - w / 2); this.add('steel', g);
    for (let i = 0, n = Math.round(len / .62); i < n; i++) for (const yy of [.02, h]) this.box('bare', [.34, .14, w + .14], [x - len / 2 + r + (len - h) * i / (n - 1), y + yy, z]);
    for (const e of [-1, 1]) for (let i = 0; i < 6; i++) { const a = (i / 5 - .5) * Math.PI; this.box('bare', [.14, .34, w + .14], [x + e * (len / 2 - r + Math.cos(a) * r), y + r + Math.sin(a) * r, z], [0, 0, e * a]); }
    for (let i = 0, n = Math.round(len / 1.7); i < n; i++) this.cyl('bare', r * .42, w + .1, [x - len / 2 + r + (len - h) * i / (n - 1), y + r * .62, z], 'z', 12);
    return this.box('paint', [len * .72, h * .34, w + .3], [x, y + r * 1.1, z]);
  }
  build(shadow = true) {
    const group = new THREE.Group(), M = materials();
    for (const [k, list] of Object.entries(this.parts)) {
      for (const g of list) for (const n of Object.keys(g.attributes)) if (!['position', 'normal'].includes(n)) g.deleteAttribute(n);
      const m = new THREE.Mesh(mergeGeometries(list), M[k]); m.castShadow = shadow && k !== 'lamp'; m.receiveShadow = true; group.add(m); for (const g of list) g.dispose();
    }
    return group;
  }
}
