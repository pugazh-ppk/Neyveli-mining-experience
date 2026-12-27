/* One canvas serves the whole page. Sections that show the mine are windows onto it. */
import { Component } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import { QUALITY, useMine } from '../lib/store.js';
import { MineScene } from './MineScene.jsx';

class Guard extends Component { state = { failed: false }; static getDerivedStateFromError() { return { failed: true }; } componentDidCatch(e) { console.error(e); useMine.setState({ webgl: false }); } render() { return this.state.failed ? null : this.props.children; } }

export default function MineCanvas() {
  const { quality, dprScale, visible, view, still } = useMine(), q = QUALITY[quality];
  return <Guard><Canvas key={quality} className="mine-canvas" data-live={view === 'explore'} shadows={{ type: THREE.PCFShadowMap }} dpr={Math.min(devicePixelRatio, q.dpr) * dprScale} frameloop={visible ? 'always' : 'never'}
    camera={{ fov: 38, near: 1, far: 9000, position: [112, 16, 178] }} gl={{ antialias: !q.post, powerPreference: 'high-performance', toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.3 }}
    onCreated={({ gl }) => { if (import.meta.env.DEV) window.__mine = gl; gl.domElement.addEventListener('webglcontextlost', () => useMine.setState({ webgl: false })); }}>
    <MineScene />
  </Canvas></Guard>;
}
