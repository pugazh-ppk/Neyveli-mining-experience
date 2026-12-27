/* Illustrative models, drawn from the general layout of the machine types used at
   Neyveli. They are not surveyed or manufacturer models. +x is the working end.
   Each builder returns a Group; userData.tick(t, dt) moves it. */
import * as THREE from 'three';
import { Kit } from './kit.js';

const sub = (parent, child, at = [0, 0, 0]) => { child.position.set(...at); parent.add(child); return child; };

function bucketWheel(r, n, width) {
  const k = new Kit();
  for (const z of [-1, 1]) { k.add('paint', new THREE.TorusGeometry(r * .8, r * .045, 8, 40), { at: [0, 0, z * width * .36] }); k.add('steel', new THREE.TorusGeometry(r * .42, r * .035, 8, 30), { at: [0, 0, z * width * .36] }); }
  k.add('steel', new THREE.CylinderGeometry(r * .74, r * .5, width * .3, 40, 1, true), { turn: [Math.PI / 2, 0, 0] });
  k.cyl('bare', r * .16, width * 1.5, [0, 0, 0], 'z', 20).cyl('paint', r * .28, width * .84, [0, 0, 0], 'z', 24);
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), T = [0, 0, a], u = r / 6;
    for (const z of [-1, 1]) k.beam('paint', [c * r * .25, s * r * .25, z * width * .3], [c * r * .8, s * r * .8, z * width * .36], r * .06);
    // bucket: an open curved scoop with a cutting lip and teeth, facing the turn
    const cup = new THREE.CylinderGeometry(u * 1.05, u * 1.05, width * .92, 12, 1, true, 0, Math.PI * 1.15); cup.rotateX(Math.PI / 2); cup.rotateZ(1.9);
    k.add('bare', cup, { at: [c * r * .9, s * r * .9, 0], turn: T });
    for (const z of [-1, 1]) { const side = new THREE.CircleGeometry(u * 1.05, 14, .2, Math.PI * 1.15); side.rotateZ(1.75); k.add('steel', side, { at: [c * r * .9, s * r * .9, z * width * .46], turn: T }); const back = side.clone(); back.index.array.reverse?.(); }
    for (let j = -2; j <= 2; j++) k.box('bare', [u * .62, u * .22, u * .2], [c * r * 1.07 - s * u * .75, s * r * 1.07 + c * u * .75, j * width * .19], [0, 0, a + .8]);
  }
  return k.build();
}

function cabin(k, [x, y, z], w = 3.2, h = 2.7, d = 2.6) {
  k.box('pale', [w, h, d], [x, y, z]).box('glass', [w * .1, h * .52, d * .86], [x + w * .47, y + h * .1, z]).box('glass', [w * .8, h * .46, d + .06], [x + w * .05, y + h * .12, z]).box('steel', [w + .5, .16, d + .5], [x, y + h / 2 + .08, z]);
}

const undercarriage = k => {
  for (const z of [-1, 1]) { k.crawler([-6, 0, z * 7], 13, 2.9, 2.8); k.crawler([8.4, 0, z * 5], 9, 2.7, 2.6); k.beam('paint', [-6, 2.6, z * 7], [-2, 5, z * 2.6], 1.3); k.beam('paint', [8.4, 2.6, z * 5], [2, 5, z * 2], 1.1); }
  return k.box('steel', [3, 1.6, 14], [-6, 2.7, 0]).box('steel', [2.4, 1.4, 10], [8.4, 2.6, 0]).cyl('steel', 6.2, 1.3, [0, 5.3, 0], 'y', 40).cyl('bare', 5.5, .7, [0, 6.2, 0], 'y', 40);
};

export function bwe({ lignite = false } = {}) {
  const root = new THREE.Group(), base = undercarriage(new Kit()); root.add(base.build());
  const upper = sub(root, new THREE.Group());
  const k = new Kit();
  k.box('paint', [19, 1.5, 9], [-1, 7.4, 0]).box('pale', [10.5, 4.6, 6.6], [-5, 10.4, 0]).box('steel', [11, .3, 7.1], [-5, 12.9, 0]);
  for (let i = 0; i < 5; i++) k.box('steel', [1.1, 1.5, .1], [-9 + i * 2, 10.8, 3.34]).box('steel', [1.1, 1.5, .1], [-9 + i * 2, 10.8, -3.34]);
  k.rail('paint', [[-10.4, 8.1, 4.4], [8.3, 8.1, 4.4]]).rail('paint', [[-10.4, 8.1, -4.4], [8.3, 8.1, -4.4]]);
  // mast and stays
  for (const z of [-1, 1]) {
    k.beam('paint', [3.5, 8, z * 3.4], [-1.5, 31, z * 1.7], .85).beam('paint', [-9, 8, z * 3.4], [-2.5, 31, z * 1.7], .7);
    for (let i = 0; i < 4; i++) { const t = (i + .5) / 4, u = (i + 1) / 4.4; k.beam('paint', [3.5 - 5 * t, 8 + 23 * t, z * (3.4 - 1.7 * t)], [-9 + 6.5 * u, 8 + 23 * u, z * (3.4 - 1.7 * u)], .32); }
    k.beam('steel', [-2, 31, z * 1.6], [-32, 21.4, z * 1.9], .22, true);
  }
  for (let i = 0; i < 5; i++) { const t = i / 4; k.beam('paint', [3.5 - 5 * t, 8 + 23 * t, -3.4 + 1.7 * t], [3.5 - 5 * t, 8 + 23 * t, 3.4 - 1.7 * t], .4); }
  k.box('paint', [3.4, 1.2, 4.8], [-2, 31.3, 0]).cyl('steel', .9, 4.2, [-1, 32.4, 0], 'z', 16).rail('paint', [[-3.6, 31.9, 2.3], [-.4, 31.9, 2.3]]);
  // counterweight boom
  k.truss('paint', [-6, 15.4, 0], [-33, 18.4, 0], 4.6, 4, 9, .36, 4, 3).box('concrete', [6.4, 6.2, 7.6], [-33.6, 18, 0]).box('steel', [7, .5, 8], [-33.6, 21.3, 0]).box('pale', [5, 3, 3.4], [-22, 20.6, 0]);
  k.rail('paint', [[-30, 18.6, 2.4], [-8, 16.6, 2.6]]);
  k.beam('paint', [-6, 13.2, 2], [-6, 8, 3], .6).beam('paint', [-6, 13.2, -2], [-6, 8, -3], .6);
  k.box('lamp', [.5, .3, .2], [1.8, 16, 3.1]).box('lamp', [.5, .3, .2], [1.8, 16, -3.1]);
  upper.add(k.build());
  // wheel boom, hinged on the deck
  const boom = sub(upper, new THREE.Group(), [4, 11, 0]), b = new Kit(), tip = 37;
  b.truss('paint', [0, 0, 0], [tip - 3, 0, 0], 4.4, 4.2, 11, .38, 3, 2.6).box('rubber', [tip - 1, .16, 1.9], [tip / 2, -.4, 0]).box(lignite ? 'lignite' : 'earth', [tip - 4, .5, 1.1], [tip / 2, -.05, 0]);
  for (let i = 0; i < 18; i++) b.cyl('steel', .16, 2.2, [1 + i * 2, -.6, 0], 'z', 8);
  b.rail('paint', [[1, 2.3, 2.5], [tip - 5, 1.6, 1.9]]).box('steel', [tip - 6, .1, .9], [tip / 2 - 2, 1.85, 2.05]);
  b.beam('paint', [tip - 5, 0, 1.4], [tip + 1.5, 0, 1.9], .8).beam('paint', [tip - 5, 0, -1.4], [tip + 1.5, 0, -1.9], .8).box('steel', [3.4, 2.2, 1.6], [tip - 1, .6, -3]).cyl('bare', .75, 2.4, [tip - 1, .6, -4.2], 'z', 16);
  b.box('steel', [2.6, .25, 2.6], [tip - 4, -1.6, 0], [0, 0, -.5]); cabin(b, [tip - 9, 2.2, 3.7]);
  for (const z of [-1, 1]) b.beam('steel', [tip - 6, 1.4, z * 1.5], [-6, 20.2, z * 1.6], .24, true).beam('steel', [tip * .5, 1.9, z * 1.8], [-6, 20.2, z * 1.6], .18, true);
  b.box('lamp', [.3, .4, .7], [tip - 6, 3.9, 3.7]).box('lamp', [.3, .4, .7], [tip - 3, 1.8, -1.2]);
  boom.add(b.build());
  const wheel = sub(boom, bucketWheel(6, 11, 2.7), [tip + 1.6, 0, 0]);
  // discharge boom, low at the back
  const d = new Kit(); d.truss('paint', [-4, 3.4, 0], [-27, 6.4, 0], 3, 2.5, 8, .28).box('rubber', [23.5, .16, 1.8], [-15.6, 5.2, 0], [0, 0, -.13]).box(lignite ? 'lignite' : 'earth', [22, .42, 1], [-15, 5.4, 0], [0, 0, -.13]).box('steel', [2.6, 3.6, 2.6], [-27.6, 4.6, 0]);
  d.crawler([-20, 0, 0], 7, 2, 2).beam('paint', [-20, 2, 0], [-20, 5, 0], .7).rail('paint', [[-26, 7.4, 1.7], [-6, 4.8, 1.7]]);
  root.add(d.build());
  root.userData = { wheel, boom, upper, tip, tick(t) { wheel.rotation.z = -t * .62; upper.rotation.y = Math.sin(t * .11) * .24; boom.rotation.z = -.105 + Math.sin(t * .045) * .035; } };
  root.userData.tick(0);
  return root;
}

export function spreader() {
  const root = new THREE.Group(); root.add(undercarriage(new Kit()).build());
  const upper = sub(root, new THREE.Group()), k = new Kit(), L = 58;
  k.box('paint', [16, 1.4, 8], [0, 7.4, 0]).box('pale', [7, 4, 5.6], [-3, 10, 0]).rail('paint', [[-8, 8, 4], [8, 8, 4]]).rail('paint', [[-8, 8, -4], [8, 8, -4]]);
  for (const z of [-1, 1]) k.beam('paint', [4, 8, z * 3], [0, 30, z * 1.4], .8).beam('paint', [-7, 8, z * 3], [-1, 30, z * 1.4], .7).beam('steel', [0, 30, z * 1.4], [L * .92, 22, z * 1.2], .22, true).beam('steel', [0, 30, z * 1.4], [L * .5, 17.6, z * 1.4], .2, true).beam('steel', [-1, 30, z * 1.4], [-24, 16.4, z * 1.5], .22, true);
  for (let i = 1; i < 5; i++) { const t = i / 4; k.beam('paint', [4 - 4 * t, 8 + 22 * t, -3 + 1.6 * t], [4 - 4 * t, 8 + 22 * t, 3 - 1.6 * t], .35); }
  k.truss('paint', [2, 11.5, 0], [L, 21, 0], 4, 3.6, 16, .34, 2.4, 2).box('rubber', [L, .16, 1.9], [L / 2 + 1, 16.1, 0], [0, 0, .168]).box('earth', [L - 1, .5, 1.1], [L / 2 + 1, 16.4, 0], [0, 0, .168]).cyl('steel', .8, 2.6, [L + .5, 21.2, 0], 'z', 18);
  k.rail('paint', [[4, 13.6, 2.2], [L - 3, 22, 1.5]]).box('steel', [2.6, .5, 2.6], [L + 1.4, 20, 0]);
  k.truss('paint', [-4, 12.6, 0], [-22, 14.6, 0], 4, 3, 6, .32).box('concrete', [5.4, 5, 6.6], [-24, 14.4, 0]); cabin(k, [9, 12.6, 4]);
  k.box('lamp', [.3, .4, .7], [L - 2, 22.6, 0]);
  upper.add(k.build());
  const r = new Kit(); r.truss('paint', [-3, 6.6, 0], [-30, 4.6, 0], 3, 2.4, 9, .28).box('rubber', [27, .16, 1.8], [-16.5, 5.6, 0], [0, 0, .074]).box('earth', [26, .45, 1], [-16.5, 5.9, 0], [0, 0, .074]).crawler([-27, 0, 0], 7, 2, 2).beam('paint', [-27, 2, 0], [-27, 3.6, 0], .7).rail('paint', [[-29, 5.8, 1.7], [-6, 7.6, 1.7]]);
  root.add(r.build());
  root.userData = { upper, tip: [L + 1.5, 20], tick(t) { upper.rotation.y = Math.sin(t * .07) * .3; } };
  return root;
}

export function stacker() {
  const root = new THREE.Group(), k = new Kit();     // rails run along z
  for (const x of [-4.5, 4.5]) { for (const z of [-7, -4, 4, 7]) { k.box('steel', [1, 1.2, 2.2], [x, .9, z]); for (const s of [-.6, .6]) k.cyl('bare', .45, .5, [x, .45, z + s], 'x', 14); } k.box('paint', [1.4, 1.4, 17], [x, 2.2, 0]); for (const z of [-5.5, 5.5]) k.beam('paint', [x, 2.8, z], [x * .7, 7.6, z * .5], .9); }
  k.box('paint', [9, 1.2, 8], [0, 8, 0]).cyl('bare', 3.6, .8, [0, 9, 0], 'y', 32).rail('paint', [[-4.4, 8.6, 4], [4.4, 8.6, 4]]);
  k.truss('paint', [0, 2, 26], [0, 7.4, 6], 2.8, 2, 6, .26).box('rubber', [1.8, .16, 20], [0, 5, 16], [.263, 0, 0]).box('lignite', [1, .4, 19], [0, 5.25, 16], [.263, 0, 0]);
  root.add(k.build());
  const upper = sub(root, new THREE.Group(), [0, 9.4, 0]), u = new Kit(), L = 31;
  u.box('paint', [9, 1, 5], [-1, .5, 0]).box('pale', [5, 3.2, 4.4], [-5.4, 2.6, 0]);
  for (const z of [-1, 1]) u.beam('paint', [2, 1, z * 2], [-.5, 13, z], .55).beam('paint', [-4, 1, z * 2], [-1, 13, z], .5).beam('steel', [-.5, 13, z], [L * .9, 1.4, z], .17, true).beam('steel', [-1, 13, z], [-15, 3.4, z], .17, true);
  u.truss('paint', [1, 1.6, 0], [L, -.6, 0], 2.8, 2.4, 11, .26, 2.2, 1.8).box('rubber', [L, .14, 1.6], [L / 2 + 1, .5, 0], [0, 0, -.073]).box('lignite', [L - 3, .4, .9], [L / 2, .8, 0], [0, 0, -.073]);
  u.truss('paint', [-7, 2, 0], [-15, 2.6, 0], 2.8, 2.2, 3, .26).box('concrete', [4, 3.6, 4.6], [-16, 2.4, 0]).rail('paint', [[3, 2.8, 1.5], [L - 4, .6, 1.3]]); cabin(u, [5, 3.4, 2.8], 2.8, 2.4, 2.2);
  upper.add(u.build());
  const wheel = sub(upper, bucketWheel(3.5, 8, 1.7), [L + 1.5, -.7, 0]);
  root.userData = { upper, wheel, tick(t) { wheel.rotation.z = -t * .9; upper.rotation.y = Math.sin(t * .09) * .35; } };
  return root;
}

export function truck() {
  const root = new THREE.Group(), k = new Kit();
  k.box('steel', [8.6, .7, 1.8], [0, 1.75, 0]).box('paint', [2.4, 1.5, 3.6], [3.7, 2.2, 0]).box('steel', [.14, 1.15, 2.3], [4.94, 2.25, 0]);
  for (let i = 0; i < 7; i++) k.box('bare', [.06, .06, 2.2], [5.03, 1.78 + i * .16, 0]);
  k.box('steel', [.5, .5, 4.3], [4.9, 1.15, 0]).box('paint', [2.6, .16, 4.5], [3.6, 3.02, 0]); cabin(k, [3.5, 4, 1.05], 1.9, 1.75, 1.8);
  k.box('pale', [1.4, .9, 1.3], [3.5, 3.6, -1.3]).rail('paint', [[2.4, 3.1, 2.2], [4.85, 3.1, 2.2], [4.85, 3.1, -2.2], [2.4, 3.1, -2.2]], .95);
  for (let i = 0; i < 6; i++) k.box('paint', [.08, .06, .55], [5.2, 1.1 + i * .34, 1.6]); k.beam('paint', [5.2, .9, 1.35], [5.0, 3.1, 1.35], .07).beam('paint', [5.2, .9, 1.88], [5.0, 3.1, 1.88], .07);
  k.box('lamp', [.1, .26, .42], [5, 2.6, 1.5]).box('lamp', [.1, .26, .42], [5, 2.6, -1.5]).cyl('steel', .5, 1.2, [.6, 1.6, 1.5], 'x', 14).cyl('steel', .16, 1.6, [2.3, 4, -1.7], 'y', 10);
  root.add(k.build());
  const tray = sub(root, new THREE.Group(), [-4.2, 2.35, 0]), b = new Kit();
  b.plate('paint', [[-.7, .9], [.5, 0], [6.2, .35], [6.5, 2.5], [9.4, 3], [9.4, 3.18], [6.3, 2.75], [5.95, .6], [.55, .25], [-.6, 1.12]], 4.4);
  for (const z of [-1, 1]) { b.plate('paint', [[-.7, .9], [.5, 0], [6.2, .35], [6.5, 2.7], [1, 2.45], [-.4, 1.7]], .14, [0, 0, z * 2.2]); for (let i = 0; i < 5; i++) b.box('paint', [.22, 2.2, .24], [.9 + i * 1.2, 1.3, z * 2.36]); b.box('paint', [6.8, .22, .34], [3.1, 2.6, z * 2.26], [0, 0, .035]); }
  const heap = new THREE.IcosahedronGeometry(1, 4), p = heap.attributes.position; for (let i = 0; i < p.count; i++) { const n = 1 + (Math.sin(p.getX(i) * 7) + Math.sin(p.getZ(i) * 9 + p.getY(i) * 5)) * .05; p.setXYZ(i, p.getX(i) * 3.1 * n, Math.max(p.getY(i), -.3) * 1.15 * n, p.getZ(i) * 2 * n); } heap.computeVertexNormals();
  b.add('earth', heap, { at: [3.1, 1.95, 0] }); tray.add(b.build());
  const wheels = []; const tyre = () => { const w = new Kit(); w.cyl('rubber', 1.16, .78, [0, 0, 0], 'z', 32); for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283; w.box('rubber', [.15, .22, .8], [Math.cos(a) * 1.17, Math.sin(a) * 1.17, 0], [0, 0, a + Math.PI / 2 + .25]); } w.cyl('paint', .56, .82, [0, 0, 0], 'z', 20).cyl('steel', .25, .92, [0, 0, 0], 'z', 14); for (let i = 0; i < 8; i++) w.cyl('bare', .05, .86, [Math.cos(i * .785) * .43, Math.sin(i * .785) * .43, 0], 'z', 6); return w.build(); };
  for (const [x, z] of [[3.1, 1.85], [3.1, -1.85], [-2.7, 1.85], [-2.7, -1.85], [-2.7, .98], [-2.7, -.98]]) wheels.push(sub(root, tyre(), [x, 1.2, z]));
  root.userData = { wheels, tray, roll(d) { for (const w of wheels) w.rotation.z -= d / 1.2; }, tick(t, dt = .016) { this.roll(dt * 2.4); } };
  return root;
}

export function drillRig() {
  const root = new THREE.Group(), k = new Kit();
  k.crawler([0, 0, 1.7], 6, 1.3, .9).crawler([0, 0, -1.7], 6, 1.3, .9).box('paint', [6.6, .7, 3], [0, 1.7, 0]).box('pale', [2.8, 2, 2.4], [-1.6, 3, 0]); cabin(k, [1.6, 3.2, .9], 1.6, 2, 1.4);
  k.truss('paint', [3.4, .8, 0], [3.4, 15, 0], 1.1, 1.1, 11, .13).cyl('bare', .16, 15.6, [4.1, 7.4, 0], 'y', 10).box('steel', [1, 1.3, 1], [4, 9, 0]).beam('paint', [-1, 2, .7], [3.1, 8, .5], .2).beam('paint', [-1, 2, -.7], [3.1, 8, -.5], .2);
  for (let i = 0; i < 6; i++) k.cyl('bare', .14, 5, [-1.5, 2.15 + (i % 2) * .3, -1.6 - i * .3], 'x', 8);
  k.box('lamp', [.2, .2, .4], [3.4, 15.2, 0]);
  root.add(k.build()); return root;
}

/* ---- the power station and its towers, seen from a distance ---- */
export function powerStation() {
  const root = new THREE.Group(), k = new Kit(), tops = [];
  const tower = [[45, 0], [40.5, 12], [35.5, 30], [30.5, 52], [27.6, 74], [27.4, 84], [29.4, 104], [30.6, 112]].map(p => new THREE.Vector2(...p));
  for (const [x, z] of [[-150, -130], [-40, -150], [-215, -30]]) {
    const outer = new THREE.LatheGeometry(tower, 56), inner = new THREE.LatheGeometry(tower.map(p => new THREE.Vector2(p.x - 1, p.y)).reverse(), 56);
    k.add('concrete', outer, { at: [x, 7, z] }).add('concrete', inner, { at: [x, 7, z] }); for (let i = 0; i < 36; i++) { const a = i / 36 * 6.283, b = a + (i % 2 ? .09 : -.09); k.beam('concrete', [x + Math.cos(a) * 47, 0, z + Math.sin(a) * 47], [x + Math.cos(b) * 45, 7.4, z + Math.sin(b) * 45], 1); }
    tops.push([x, 122, z, 26]);
  }
  for (let i = 0; i < 3; i++) {
    const x = 34 + i * 62;
    k.box('pale', [36, 74, 34], [x, 37, 0]).box('steel', [37, 2, 35], [x, 75, 0]).box('steel', [36.6, 10, 34.6], [x, 52, 0]).box('pale', [60, 26, 26], [x, 13, 34]).box('steel', [22, 18, 26], [x, 19, -34]);
    for (let j = 0; j < 7; j++) { k.beam('steel', [x - 18.2 + j * 6, 0, 17.4], [x - 18.2 + j * 6, 74, 17.4], .7); k.box('steel', [36.8, .7, .7], [x, 6 + j * 11, 17.6]); }
    for (let j = 0; j < 4; j++) k.box('steel', [4, 7, 20], [x - 9 + j * 6, 13, -52]).box('lamp', [1.4, .5, .3], [x - 13 + j * 9, 24 + j * 11, 18.2]);
    k.beam('steel', [x, 24, -44], [x, 24, -72], 6);
  }
  for (const x of [50, 140]) { for (let i = 0; i < 12; i++) k.cyl(i > 7 && i % 2 === 0 ? 'red' : 'concrete', 7.4 - i * .3, 14.05, [x, 7 + i * 14, -80], 'y', 28, 7.4 - (i + 1) * .3); k.box('lamp', [.8, .8, .8], [x + 4, 169, -80]); tops.push([x, 170, -80, 4]); }
  k.box('pale', [180, 24, 24], [96, 12, 62]); root.add(k.build(false)); root.userData.tops = tops; return root;
}

export function pylon() {
  const k = new Kit(); k.truss('steel', [0, 0, 0], [0, 26, .01], 7, 7, 5, .3, 2.2, 2.2).truss('steel', [0, 26, 0], [0, 44, .01], 2.2, 2.2, 6, .22, 1, 1);
  for (const y of [29, 35, 41]) for (const s of [-1, 1]) k.beam('steel', [0, y + 1.6, 0], [s * 8, y, 0], .2).beam('steel', [0, y, 0], [s * 8, y, 0], .2);
  return k.build(false);
}
export const MODELS = { bwe, spreader, stacker, truck, conveyor: null };
