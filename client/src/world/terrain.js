/* The shape of the mine. One function, heightAt(x, z), is the single source of
   truth: the ground mesh, the geological section, roads and machines all use it.
   Units are metres. North is -z. The pit moves north; backfill follows from the south.
   Step heights are chosen inside the published ranges for Neyveli Mine I
   (45-110 m of overburden, 8-26 m of lignite): here 60 m and 18 m. */
import * as THREE from 'three';

export const LEVEL = { bench1: -20, bench2: -40, seamTop: -60, floor: -78, dumpHigh: -26, dumpLow: -52 };
export const TRENCH = { x0: -255, y0: -77, x1: -640, y1: 3, z: 22 };
export const LAKE = { x: -210, z: 470, rx: 120, rz: 62, y: -2.4 };

const clamp = THREE.MathUtils.clamp;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Value noise, repeatable without a library
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b;
}
export const fbm = (x, y, n = 4) => { let s = 0, a = .5, f = 1; for (let i = 0; i < n; i++) { s += a * noise(x * f, y * f); f *= 2.03; a *= .5; } return s; };

// distance in from the crest -> depth
const DIG = [[0, 0], [18, 20], [85, 20], [102, 40], [170, 40], [186, 60], [235, 60], [250, 78]];
const DUMP = [[0, 0], [34, 26], [85, 26], [117, 52], [180, 52], [212, 78]];
const stepped = (table, d) => {
  if (d <= 0) return 0;
  for (let i = 1; i < table.length; i++) if (d < table[i][0]) { const [a, p] = table[i - 1], [b, q] = table[i]; return p + (q - p) * (d - a) / (b - a); }
  return table[table.length - 1][1];
};

const warpN = x => Math.sin(x * .0058 + .6) * 7 + (noise(x * .022, 3) - .5) * 7;
export const seamFace = x => -56 - warpN(x);

export function groundInfo(x, z) {
  const gully = noise(x * .11 + z * .02, z * .05 + 9) * 3.2;
  const dN = stepped(DIG, z + 300 + warpN(x) - gully * .7);
  const dE = stepped(DIG, 520 - Math.abs(x) + (noise(z * .02, x > 0 ? 5 : 12) - .5) * 14 - gully * .7);
  const dS = stepped(DUMP, 300 - z + (noise(x * .016, 21) - .5) * 16 - gully);
  const depth = Math.min(dN, dE, dS);
  const spoil = dS <= Math.min(dN, dE) + .01 && z > 60 ? 1 : 0;
  return { depth, spoil, dS };
}

export function heightAt(x, z) {
  const { depth, spoil } = groundInfo(x, z);
  let y = -depth;
  const rough = depth > 0 ? .9 : 1.5;
  y += (fbm(x * .06, z * .06, 3) - .45) * rough + (spoil ? (noise(x * .13, z * .16) - .5) * 1.5 : 0);
  if (depth === 0) y += (fbm(x * .008, z * .008, 3) - .45) * 5 * smooth(0, 60, z > 0 ? z - 300 : -300 - z);
  // lignite conveyor trench up the west wall
  const T = TRENCH;
  if (x < T.x0 + 12 && x > T.x1 - 30) {
    const k = clamp((x - T.x0) / (T.x1 - T.x0), 0, 1), line = T.y0 + (T.y1 - T.y0) * k - 2.4;
    y = Math.min(y, line + Math.max(0, Math.abs(z - T.z) - 11 - noise(x * .07, z * .07) * 3) * 1.25);
  }
  const l = Math.hypot((x - LAKE.x) / LAKE.rx, (z - LAKE.z) / LAKE.rz);
  if (l < 1.25) y -= 7 * smooth(1.2, .55, l + (noise(x * .03, z * .03) - .5) * .3);
  return y;
}

const EXT = { x: 960, z0: -820, z1: 720 };

/* Denser in the pit than at the edges. */
export function buildTerrain(nx, nz) {
  const pos = new Float32Array((nx + 1) * (nz + 1) * 3), zone = new Float32Array((nx + 1) * (nz + 1) * 3), index = new Uint32Array(nx * nz * 6);
  const px = t => { const u = t * 2 - 1; return EXT.x * (u * .52 + u * u * u * .48); };
  const pz = t => { const u = t * 2 - 1, v = u * .5 + u * u * u * .5; return v < 0 ? -10 - v * (EXT.z0 + 10) : -10 + v * (EXT.z1 + 10); };
  for (let j = 0, i = 0; j <= nz; j++) for (let k = 0; k <= nx; k++, i++) {
    const x = px(k / nx), z = pz(j / nz), edge = k === 0 || j === 0 || k === nx || j === nz;
    const g = groundInfo(x, z);
    pos[i * 3] = x; pos[i * 3 + 1] = edge ? -6 : heightAt(x, z); pos[i * 3 + 2] = z;
    zone[i * 3] = g.spoil;
    // planted land: the levelled dump, then farmland and scrub around the pit
    zone[i * 3 + 1] = g.depth === 0 ? (z > 300 ? smooth(300, 335, z) : .55 * smooth(10, 120, Math.max(-300 - z, Math.abs(x) - 520))) : (g.spoil && g.dS < 26.5 ? .35 * smooth(.35, .7, fbm(x * .03, z * .03)) : 0);
    zone[i * 3 + 2] = Math.max(smooth(40, 16, Math.abs(x + 690) - 40) * (z > -290 && z < 60 ? 1 : 0), smooth(230, 170, Math.hypot(x + 820, z + 540)));
  }
  for (let j = 0, i = 0; j < nz; j++) for (let k = 0; k < nx; k++) { const a = j * (nx + 1) + k, b = a + nx + 1; index.set([a, b, a + 1, a + 1, b, b + 1], i); i += 6; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('zone', new THREE.BufferAttribute(zone, 3));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  g.computeVertexNormals();
  return g;
}

/* Everything beyond the detailed square, out to the horizon. */
export function buildOutland() {
  const s = new THREE.Shape().absarc(0, 0, 7000, 0, Math.PI * 2), h = new THREE.Path();
  const x = EXT.x - 8, a = EXT.z0 + 8, b = EXT.z1 - 8;
  h.moveTo(-x, -a).lineTo(-x, -b).lineTo(x, -b).lineTo(x, -a).closePath(); s.holes.push(h);
  const g = new THREE.ShapeGeometry(s, 48).rotateX(-Math.PI / 2), n = g.attributes.position.count, zone = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) zone[i * 3 + 1] = .55;
  g.setAttribute('zone', new THREE.BufferAttribute(zone, 3)); g.deleteAttribute('uv');
  return g;
}

/* The cut face for the geological view: a curtain hanging from the ground line. */
const SN = 420, SZ0 = -640, SZ1 = 560, BOTTOM = -165;
export function buildSection() {
  const g = new THREE.BufferGeometry(), idx = [], n = new Float32Array((SN + 1) * 6);
  for (let i = 0; i <= SN; i++) { n[i * 6] = n[i * 6 + 3] = 1; if (i < SN) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((SN + 1) * 6), 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setIndex(idx);
  return g;
}
export function moveSection(g, x) {
  const p = g.attributes.position.array;
  for (let i = 0; i <= SN; i++) { const z = SZ1 + (SZ0 - SZ1) * i / SN, k = i * 6; p[k] = p[k + 3] = x; p[k + 1] = heightAt(x, z) + .05; p[k + 4] = BOTTOM; p[k + 2] = p[k + 5] = z; }
  g.attributes.position.needsUpdate = true; g.computeBoundingSphere();
}
