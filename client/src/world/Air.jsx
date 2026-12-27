/* Dust in the light, dust thrown up by digging, and steam over the towers. */
import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { shared } from './materials.js';

const soft = /* glsl */`
varying float vA; varying vec3 vC; varying vec2 vR; uniform sampler2D uNoise;
void main(){ vec2 p = gl_PointCoord - .5; p = mat2(vR.x, -vR.y, vR.y, vR.x) * p; float r = length(p) * 2.; float n = texture2D(uNoise, p * .22 + vR * .3).r;
  float a = smoothstep(1., .1, r + (n - .5) * .9) * vA; if (a < .003) discard; gl_FragColor = vec4(vC, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function Air({ mine, count, still }) {
  const motes = useRef(), size = useRef([1, 1]);
  const { points, puffs } = useMemo(() => {
    // drifting motes, wrapped around the camera on the GPU
    const g = new THREE.BufferGeometry(), n = count, p = new Float32Array(n * 3).map(() => Math.random()); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const points = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...shared, uH: { value: 800 } },
      vertexShader: `uniform float uTime, uH; varying float vA; varying vec3 vC; varying vec2 vR; const vec3 B = vec3(150., 80., 150.);
        void main(){ vec3 w = position * B + vec3(uTime * 1.6, sin(uTime * .3 + position.x * 40.) * 1.5, uTime * .5); w = mod(w - cameraPosition + B * .5, B) - B * .5 + cameraPosition;
        vec4 mv = viewMatrix * vec4(w, 1.); gl_Position = projectionMatrix * mv; float d = -mv.z; gl_PointSize = clamp(uH * (.05 + .09 * position.y) / d, 1., 7.);
        vA = .34 * smoothstep(2., 14., d) * smoothstep(75., 30., d); vC = vec3(1., .72, .44); vR = vec2(1., 0.); }`, fragmentShader: soft }));
    points.frustumCulled = false;
    // puffs: digging dust and steam share one buffer
    const N = 4 * 26 + mine.steam.length * 26, G = new THREE.BufferGeometry(); for (const [k, s] of [['position', 3], ['look', 4]]) G.setAttribute(k, new THREE.BufferAttribute(new Float32Array(N * s), s).setUsage(THREE.DynamicDrawUsage)); G.setAttribute('seed', new THREE.BufferAttribute(new Float32Array(N).map(() => Math.random()), 1));
    const puffs = new THREE.Points(G, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...shared, uH: { value: 800 } },
      vertexShader: `attribute vec4 look; attribute float seed; uniform float uH, uTime; varying float vA; varying vec3 vC; varying vec2 vR;
        void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * mv; float d = -mv.z; gl_PointSize = min(uH * look.x / d, 700.); vA = look.y * smoothstep(look.x * .5, look.x * 2., d); vC = mix(vec3(.42, .285, .185), vec3(.74, .60, .49), look.z); float a = seed * 6.3 + uTime * .06 * (seed - .5); vR = vec2(cos(a), sin(a)); }`, fragmentShader: soft }));
    puffs.frustumCulled = false; puffs.renderOrder = 5;
    return { points, puffs };
  }, [mine, count]);
  useFrame(({ gl, camera, clock }) => {
    gl.getDrawingBufferSize(V2); const h = V2.y / Math.tan(camera.fov * Math.PI / 360); points.material.uniforms.uH.value = puffs.material.uniforms.uH.value = h;
    const t = still ? 40 : clock.elapsedTime + 40, P = puffs.geometry.attributes.position, L = puffs.geometry.attributes.look; let i = 0;
    for (const [e, o] of mine.emitters().entries()) for (let k = 0; k < 26; k++, i++) {
      const s = (k * 7.31 + e * 3.7) % 1, life = 5 + s * 4, u = ((t / life + k * .137) % 1), r = e === 3 ? 2 : 1;
      P.setXYZ(i, o.x + Math.sin(k * 5.1) * 3 - u * 17 * (.5 + s), o.y + (e === 3 ? -u * 12 : -3 + u * 9 * s), o.z + Math.cos(k * 3.7) * 3 + u * 6 * r); L.setXYZW(i, 3 + u * 15, .10 * Math.sin(Math.min(u * 4, 1) * 1.57) * (1 - u), 0, 0);
    }
    for (const [e, [x, y, z, r]] of mine.steam.entries()) for (let k = 0; k < 26; k++, i++) {
      const u = (t * (r > 10 ? .013 : .02) + k / 26 + e * .13) % 1, w = Math.sin(k * 9.7);
      P.setXYZ(i, x - u * u * 190 - u * 40 + w * r * .3, y + u * (r > 10 ? 150 : 90) * (1 - u * .35), z - u * 50 + Math.cos(k * 4.3) * r * .3); L.setXYZW(i, r * 1.7 + u * (r > 10 ? 150 : 90), (r > 10 ? .30 : .12) * Math.min(u * 9, 1) * (1 - u) ** 1.4, 1, 0);
    }
    P.needsUpdate = L.needsUpdate = true;
  });
  return <><primitive object={points} ref={motes} /><primitive object={puffs} ref={size} /></>;
}
const V2 = new THREE.Vector2();
