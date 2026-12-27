/* PBR materials with procedural weathering, plus the shared sky and haze. */
import * as THREE from 'three';

export const SUN = new THREE.Vector3(.84, .30, .30).normalize();
export const shared = { uTime: { value: 0 }, uNoise: { value: null }, uSun: { value: SUN } };

/* A tiling noise texture: four independent fractal fields in RGBA. */
export function makeNoise(size = 512) {
  const data = new Uint8Array(size * size * 4);
  for (let c = 0; c < 4; c++) {
    const field = new Float32Array(size * size); let amp = 1;
    for (let cells = 4 << (c & 1); cells <= size / 4; cells *= 2, amp *= .56) {
      const g = Float32Array.from({ length: cells * cells }, () => Math.random()), k = cells / size;
      for (let y = 0; y < size; y++) {
        const fy = y * k, j = fy | 0, v = fy - j, b = v * v * (3 - 2 * v), r0 = j * cells, r1 = (j + 1) % cells * cells;
        for (let x = 0; x < size; x++) { const fx = x * k, i = fx | 0, u = fx - i, a = u * u * (3 - 2 * u), i1 = (i + 1) % cells; field[y * size + x] += amp * ((g[r0 + i] * (1 - a) + g[r0 + i1] * a) * (1 - b) + (g[r1 + i] * (1 - a) + g[r1 + i1] * a) * b); }
      }
    }
    let lo = 1e9, hi = -1e9; for (const f of field) { if (f < lo) lo = f; if (f > hi) hi = f; }
    for (let i = 0; i < field.length; i++) data[i * 4 + c] = 255 * (field[i] - lo) / (hi - lo);
  }
  const t = new THREE.DataTexture(data, size, size); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true;
  return shared.uNoise.value = t;
}

/* ---- sky and haze share one colour function, so the ground dissolves into the sky ---- */
const SKY = /* glsl */`
vec3 hazeColor(vec3 d, vec3 s){
  float a = max(dot(normalize(vec3(d.x, max(d.y, 0.) * .6, d.z)), s), 0.);
  vec3 c = mix(vec3(.40, .29, .225), vec3(.84, .47, .22), pow(a, 1.5));
  return c + vec3(1., .56, .22) * (.55 * pow(a, 14.) + .22 * pow(a, 4.));
}`;
THREE.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFogV;\n#endif';
THREE.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvFogV = mvPosition.xyz;\n#endif';
THREE.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\nvarying vec3 vFogV; uniform vec3 fogColor; uniform float fogDensity;\n' + SKY + '\n#endif';
THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
{ float fd = length(vFogV); vec3 fdir = (vec4(vFogV / fd, 0.) * viewMatrix).xyz; float fy = cameraPosition.y + fdir.y * fd;
  float dens = fogDensity * (1. + .9 * smoothstep(20., -80., fy));
  float ff = 1. - exp(-pow(fd * dens, 1.25));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, hazeColor(fdir, normalize(vec3(${SUN.toArray().map(v => v.toFixed(4)).join()}))), ff); }
#endif`;

export function skyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: shared,
    vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(modelViewMatrix) * position, 1.); gl_Position = p.xyww; }',
    fragmentShader: /* glsl */`varying vec3 vD; uniform vec3 uSun; uniform sampler2D uNoise; uniform float uTime; ${SKY}
    void main(){
      vec3 d = normalize(vD); float h = max(d.y, 0.), a = max(dot(d, uSun), 0.);
      vec3 top = mix(vec3(.055, .085, .125), vec3(.12, .13, .15), pow(a, 2.));
      vec3 c = mix(hazeColor(d, uSun), mix(vec3(.27, .27, .30), vec3(.62, .41, .27), pow(a, 3.)), smoothstep(0., .16, h));
      c = mix(c, top, smoothstep(.08, .75, h));
      vec2 q = d.xz / (h + .16); float n = texture2D(uNoise, q * vec2(.045, .10) + uTime * .0004).r * .65 + texture2D(uNoise, q * vec2(.12, .31) + 4.).g * .35;
      float cl = smoothstep(.50, .80, n) * smoothstep(.015, .20, h) * smoothstep(1.2, .3, h);
      c = mix(c, vec3(.52, .37, .29) + vec3(.80, .38, .14) * (.25 + pow(a, 3.)), cl * .62);
      c += vec3(1., .72, .42) * (smoothstep(.99955, .9998, a) * 9. + pow(a, 420.) * 1.6 + pow(a, 50.) * .28);
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  });
}

/* ---- ground: strata by depth, dust on the flats, bump from noise ---- */
const STRATA = /* glsl */`
uniform sampler2D uNoise; uniform float uTime;
vec3 strata(float y, float w){
  y += w;
  vec3 c = vec3(.235, .078, .034);
  c = mix(c, vec3(.33, .135, .048), smoothstep(-5., -9., y));
  c = mix(c, vec3(.42, .235, .115), smoothstep(-15., -20., y));
  c = mix(c, vec3(.36, .17, .078), smoothstep(-25., -27., y) * smoothstep(-33., -30., y));
  c = mix(c, vec3(.44, .335, .225), smoothstep(-32., -36., y));
  c = mix(c, vec3(.255, .215, .175), smoothstep(-45., -50., y));
  return c;
}
vec3 lignite(float n){ return mix(vec3(.010, .0075, .006), vec3(.050, .029, .017), n * n); }
vec3 spoilMix(float a, float b){ return mix(mix(vec3(.23, .155, .095), vec3(.30, .235, .165), a), vec3(.24, .105, .05), smoothstep(.52, .8, b) * .6); }
`;

export function groundMaterial(rich = true) {
  const m = new THREE.MeshStandardMaterial({ roughness: .96, metalness: 0 }); m.customProgramCacheKey = () => `ground ${rich}`;
  m.onBeforeCompile = s => {
    s.uniforms.uNoise = shared.uNoise; s.uniforms.uTime = shared.uTime;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 zone; varying vec3 vZone, vW, vWN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvZone = zone; vW = position; vWN = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vZone, vW, vWN; float vWet;\n' + STRATA + `
vec2 lift(vec2 u, float e){ vec2 d = vec2(e, 0.); float h = texture2D(uNoise, u).r; return vec2(texture2D(uNoise, u + d.xy).r - h, texture2D(uNoise, u + d.yx).r - h); }`)
      .replace('#include <color_fragment>', /* glsl */`
      {
        vec3 n = normalize(vWN); float steep = smoothstep(.965, .80, n.y);
        vec2 flatUv = vW.xz, wallUv = vec2(vW.x + vW.z * .8, vW.y);
        vec4 big = texture2D(uNoise, flatUv / 610.), mid = texture2D(uNoise, flatUv / 97.);
        vec2 turned = mat2(.79, .61, -.61, .79) * flatUv;
        vec4 fine = mix(texture2D(uNoise, flatUv / 17.) * .45 + texture2D(uNoise, turned / 43.) * .55, texture2D(uNoise, wallUv / vec2(23., 9.)), steep);
        vec4 grit = ${rich ? 'mix(texture2D(uNoise, flatUv / 3.7), texture2D(uNoise, wallUv / vec2(4.6, 3.1)), steep)' : 'fine'};
        float near = smoothstep(150., 25., length(vViewPosition)), crumb = mix(.5, texture2D(uNoise, mix(turned, wallUv, steep) / 1.37).r, near), clod = mix(.5, smoothstep(.46, .60, texture2D(uNoise, mix(turned, wallUv, steep) / 2.9).b), near);
        float y = vW.y, warp = (big.r - .5) * 5. + (mid.g - .5) * 2.;
        // the wall as the buckets left it: beds, and shallow curved scars
        float scar = texture2D(uNoise, vec2(wallUv.x / 9. + sin(wallUv.y * .28) * .05, wallUv.y / 70.)).b;
        vec3 wall = strata(y, warp) * (.66 + .5 * fine.r) * (.74 + .5 * scar);
        wall *= .86 + .22 * smoothstep(.35, .65, texture2D(uNoise, vec2(wallUv.x / 300., y / 7.)).a);
        // benches: the bed underfoot, buried in dust and combed by crawler tracks
        float track = texture2D(uNoise, vec2(vW.x / 210., vW.z / 7.)).g;
        vec3 flatC = mix(strata(y - 1.5, warp), vec3(.27, .165, .095), .5) * (.58 + .62 * mid.r) * (.80 + .36 * track) * (.86 + .26 * grit.g);
        vec3 c = mix(flatC, wall, steep);
        // lignite, only on the digging side
        float seam = smoothstep(-58.8, -60.6, y + (fine.g - .5) * 1.6 * steep) * (1. - vZone.x);
        float swept = smoothstep(.40, .70, mid.b * .6 + big.g * .5) * (1. - steep) * smoothstep(-70., -76., y);
        vec3 lig = lignite(fine.r * .6 + grit.r * .5) * (.8 + .8 * scar * steep) * .85; lig = mix(lig, vec3(.078, .058, .043) * (.7 + .5 * mid.r), swept * .62);
        c = mix(c, lig, seam);
        // backfill
        vec3 sp = spoilMix(mid.r, big.b * .6 + mid.a * .4) * (.62 + .5 * fine.r) * (.84 + .3 * grit.g);
        c = mix(c, sp, vZone.x);
        // plants, and the pale earth between them
        float patch_ = smoothstep(.24, .58, mid.g * .5 + big.r * .32 + fine.b * .26 + vZone.y * .34 - .22);
        float field = floor(vW.x / 120. + big.a * 1.4) + floor(vW.z / 85. + big.b * 1.2) * 7.; field = fract(sin(field * 12.9) * 437.);
        vec3 leaf = mix(vec3(.040, .058, .018), vec3(.088, .096, .030), fine.r) * (.7 + .55 * mid.a);
        if (vZone.y > .5 && vZone.y < .6 && (abs(vW.x) > 620. || vW.z < -420.)) leaf = mix(leaf, mix(vec3(.13, .115, .045), vec3(.035, .062, .02), field), .55);
        vec3 earth = vec3(.20, .092, .045) * (.7 + .5 * mid.r) * (.85 + .3 * grit.r);
        c = mix(c, mix(earth, leaf, patch_), smoothstep(.0, .25, vZone.y) * (1. - steep * .6));
        // yards: coal dust on hardstanding
        c = mix(c, mix(vec3(.10, .085, .072), vec3(.030, .024, .020), smoothstep(.3, .7, mid.g)) * (.75 + .4 * fine.r), vZone.z);
        // shallow wet patches on the pit floor
        vWet = smoothstep(.62, .70, mid.a * .55 + big.b * .5) * smoothstep(-76., -78.2, y) * (1. - steep);
        c *= (.62 + .76 * crumb) * (.80 + .40 * clod);
        c *= 1. - .55 * vWet;
        diffuseColor.rgb = c;
      }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .16, vWet);')
      .replace('#include <normal_fragment_maps>', `{
        // relief from the same noise, sampled at neighbouring points so it stays smooth up close
        vec3 n = normalize(vWN); float st = smoothstep(.965, .80, n.y), far = smoothstep(700., 40., length(vViewPosition)) * (1. - vWet);
        float close = smoothstep(260., 60., length(vViewPosition));
        vec2 f = lift(vW.xz / 17., .004) * 4. * close + lift(vec2(vW.x * .79 + vW.z * .61, vW.z * .79 - vW.x * .61) / 43., .004) * 4. ${rich ? '+ lift(vW.xz / 3.7, .006) * 2.2 * smoothstep(160., 20., length(vViewPosition))' : ''};
        vec2 w = lift(vec2(vW.x + vW.z * .8, vW.y) / vec2(23., 9.), .004) * 7. ${rich ? '+ lift(vec2(vW.x + vW.z * .8, vW.y) / 3.6, .006) * 2.4 * smoothstep(160., 20., length(vViewPosition))' : ''};
        vec3 side = normalize(vec3(n.z, 0., -n.x) + vec3(1e-4, 0., 0.)); side *= sign(side.x + side.z * .8);
        vec3 rel = mix(vec3(f.x, 0., f.y), side * w.x + vec3(0., w.y, 0.), st);
        normal = normalize((viewMatrix * vec4(normalize(n - rel * far * 1.5), 0.)).xyz);
      }`);
  };
  return m;
}

/* The geological section. seam: position of the lignite face at this cut. */
export function sectionMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: .9, side: THREE.DoubleSide }); m.userData.seam = { value: -56 };
  m.onBeforeCompile = s => {
    s.uniforms.uNoise = shared.uNoise; s.uniforms.uTime = shared.uTime; s.uniforms.uSeam = m.userData.seam;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = position;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; uniform float uSeam;\n' + STRATA)
      .replace('#include <color_fragment>', /* glsl */`
      vec2 u = vec2(vW.z, vW.y); vec4 a = texture2D(uNoise, u / vec2(210., 46.)), b = texture2D(uNoise, u / vec2(31., 9.)), g4 = texture2D(uNoise, u / 5.);
      float y = vW.y, w = (a.r - .5) * 3.; vec3 c;
      if (y < -78.) {
        vec3 clay = vec3(.27, .23, .19), sand = vec3(.075, .15, .175) * (.75 + .5 * b.r);
        float flow = texture2D(uNoise, u / vec2(60., 14.) + vec2(uTime * .03, 0.)).b; sand += vec3(.02, .06, .08) * smoothstep(.55, .75, flow);
        c = mix(clay, sand, smoothstep(-86., -88., y + w)); c = mix(c, vec3(.17, .15, .13), smoothstep(-146., -149., y + w));
      } else if (vW.z > uSeam) c = spoilMix(b.r, a.b) * (.7 + .5 * a.a);
      else { c = strata(y, w); c = mix(c, lignite(b.r) * .9 + .002, smoothstep(-59.4, -60.4, y + (b.g - .5) * 1.2)); }
      c *= .78 + .28 * b.g + .18 * g4.r; c *= .9 + .16 * smoothstep(.4, .6, texture2D(uNoise, vec2(vW.z / 400., y / 5.)).g);
      diffuseColor.rgb = c;`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb * .22;');
  };
  return m;
}

/* ---- machine paint: dust settles on top, rust and wear break up the colour ---- */
function weathered(params, { dust = .5, wear = .5 } = {}) {
  const m = new THREE.MeshStandardMaterial(params);
  m.customProgramCacheKey = () => `weathered ${dust} ${wear}`;     // the numbers are written into the shader, so each pair needs its own program
  m.onBeforeCompile = s => {
    s.uniforms.uNoise = shared.uNoise;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO, vON;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position; vON = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO, vON; uniform sampler2D uNoise; float vGrime;')
      .replace('#include <color_fragment>', `{
        vec2 u = abs(vON.y) > .7 ? vO.xz : vec2(vO.x + vO.z, vO.y); vec4 a = texture2D(uNoise, u / 11.), b = texture2D(uNoise, u / vec2(1.9, 5.));
        float rust = smoothstep(.60, .78, a.r * .6 + b.g * .45) * ${wear.toFixed(2)}, streak = smoothstep(.45, .8, b.b) * .35 * ${wear.toFixed(2)};
        diffuseColor.rgb = mix(diffuseColor.rgb * (1. - streak), vec3(.115, .048, .022), rust * .75);
        float top = smoothstep(.2, .9, vON.y) * .75 + .22; float d = ${dust.toFixed(2)} * top * (.45 + .8 * a.b);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.27, .17, .10), clamp(d, 0., .85)); vGrime = clamp(rust + d, 0., 1.);
        diffuseColor.rgb *= .82 + .36 * texture2D(uNoise, u / 1.7).r;
      }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, .95, vGrime);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * (1. - vGrime * .8);');
  };
  return m;
}
const col = (r, g, b) => new THREE.Color(r, g, b);
let set;
export function materials() {
  return set ||= {
    paint: weathered({ color: col(.72, .33, .02), roughness: .46, metalness: .25 }, { dust: .42, wear: .55 }),
    pale: weathered({ color: col(.52, .50, .45), roughness: .55, metalness: .2 }, { dust: .5, wear: .6 }),
    steel: weathered({ color: col(.115, .12, .125), roughness: .5, metalness: .65 }, { dust: .45, wear: .5 }),
    bare: weathered({ color: col(.36, .34, .32), roughness: .32, metalness: .92 }, { dust: .28, wear: .35 }),
    rubber: weathered({ color: col(.018, .018, .019), roughness: .85, metalness: 0 }, { dust: .5, wear: 0 }),
    red: weathered({ color: col(.42, .035, .02), roughness: .55, metalness: .1 }, { dust: .3, wear: .3 }),
    concrete: weathered({ color: col(.34, .32, .29), roughness: .94, metalness: 0 }, { dust: .25, wear: .25 }),
    lignite: weathered({ color: col(.020, .014, .010), roughness: .82, metalness: 0 }, { dust: .06, wear: 0 }),
    earth: weathered({ color: col(.24, .135, .07), roughness: .97, metalness: 0 }, { dust: .2, wear: 0 }),
    glass: new THREE.MeshStandardMaterial({ color: col(.02, .03, .035), roughness: .08, metalness: .9 }),
    lamp: new THREE.MeshStandardMaterial({ color: '#000', emissive: col(1, .72, .36), emissiveIntensity: 5 })
  };
}
