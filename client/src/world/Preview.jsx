/* A single machine on a turntable, loaded only when someone asks for it. */
import { useEffect, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { bwe, spreader, stacker, truck } from './machines.js';
import { conveyorSample } from './conveyor.js';
import { makeNoise, shared, skyMaterial, SUN } from './materials.js';
import { useMine } from '../lib/store.js';

const SET = { bwe: [bwe, 80, 13, 9], spreader: [spreader, 98, 11, 22], stacker: [stacker, 64, 9, 11], truck: [truck, 14.5, 2.6, 0], conveyor: [conveyorSample, 27, 2.4, 3] };

function Machine({ model }) {
  const { gl, scene, camera } = useThree(), still = useMine(s => s.still);
  const object = useMemo(() => { if (!shared.uNoise.value) makeNoise(256); return SET[model][0](); }, [model]);
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl), s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), skyMaterial())); const env = pm.fromScene(s, .02, .1, 10).texture; scene.environment = env; scene.environmentIntensity = 1.5; pm.dispose();
    const r = SET[model][1]; camera.position.set(r * .82, r * .42, r * .92); camera.updateProjectionMatrix();
    return () => { env.dispose(); object.traverse(o => o.geometry?.dispose()); };
  }, [object]);
  useFrame(({ clock }, dt) => { if (!still) { shared.uTime.value = clock.elapsedTime + 40; object.userData.tick?.(clock.elapsedTime + 40, Math.min(dt, .05)); } });
  return <primitive object={object} />;
}

export default function Preview({ model, label }) {
  const [, r, y, x] = SET[model], still = useMine(s => s.still);
  return <Canvas shadows={{ type: THREE.PCFShadowMap }} dpr={[1, 1.75]} camera={{ fov: 34, near: .5, far: 900 }} aria-label={`3D model: ${label}. Drag to turn it.`} gl={{ toneMappingExposure: 1 }}>
    <color attach="background" args={['#24221f']} /><hemisphereLight args={['#aeb6c4', '#4a3626', .9]} />
    <directionalLight color={[1, .74, .48]} intensity={4} position={SUN.clone().add(new THREE.Vector3(0, .35, .2)).multiplyScalar(r * 2)} castShadow shadow-mapSize={[2048, 2048]} shadow-normalBias={.12}><orthographicCamera attach="shadow-camera" args={[-r, r, r, -r, 1, r * 5]} /></directionalLight>
    <Machine model={model} />
    <mesh rotation-x={-Math.PI / 2} receiveShadow><circleGeometry args={[r * 1.6, 64]} /><meshStandardMaterial color="#2b2825" roughness={.95} /></mesh>
    <OrbitControls enablePan={false} target={[x, y, 0]} minDistance={r * .5} maxDistance={r * 1.6} maxPolarAngle={1.5} autoRotate={!still} autoRotateSpeed={.7} />
  </Canvas>;
}
