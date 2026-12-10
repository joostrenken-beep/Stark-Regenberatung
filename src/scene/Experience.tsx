import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { PerformanceMonitor } from '@react-three/drei';
import * as THREE from 'three';
import { qualitySettings } from '../config/scenes';
import { sceneState } from '../lib/store';
import { live, updateLive } from './live';
import { Atmosphere } from './Atmosphere';
import { Rain } from './Rain';
import { Mist } from './Mist';
import { Town } from './Town';
import { Water } from './Water';
import { Logo3D } from './Logo3D';
import { Layer1 } from './Layer1';

/** Kamera folgt der Scroll-Reise (Ebene 3) mit leichter Maus-Parallaxe. */
function CameraRig() {
  const { camera } = useThree();
  const first = useRef(true);
  const par = useRef(new THREE.Vector2());
  useEffect(() => {
    camera.layers.enable(1);
  }, [camera]);
  useFrame((state, dt) => {
    const d = Math.min(dt, 0.1);
    live.time = state.clock.elapsedTime;
    updateLive(d, first.current);
    first.current = false;
    const k = 1 - Math.exp(-d * 2);
    par.current.x += (sceneState.pointer.x - par.current.x) * k;
    par.current.y += (sceneState.pointer.y - par.current.y) * k;
    camera.position.copy(live.cam);
    camera.position.x += par.current.x * 0.6;
    camera.position.y += par.current.y * 0.35;
    camera.lookAt(live.look);
  });
  return null;
}

export default function Experience({ tier }: { tier: 'high' | 'low' }) {
  const q = qualitySettings[tier];
  const [dpr, setDpr] = useState(q.dpr[1]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      sceneState.pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      sceneState.pointer.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  return (
    <div className="scene-layer" aria-hidden="true">
      <Canvas
        dpr={dpr}
        flat
        gl={{ antialias: q.antialias, powerPreference: 'high-performance', alpha: false, stencil: false }}
        camera={{ fov: 50, near: 0.1, far: 1000, position: live.cam.toArray() }}
        onCreated={({ gl }) => {
          gl.setClearColor('#041327');
        }}
      >
        <PerformanceMonitor
          onDecline={() => setDpr((d) => Math.max(q.dpr[0], d - 0.25))}
          onIncline={() => setDpr((d) => Math.min(q.dpr[1], d + 0.25))}
        />
        <CameraRig />
        <Atmosphere />
        <Town houses={q.houses} trees={q.trees} />
        <Water reflection={q.reflection} />
        <Layer1>
          <Rain count={q.rainDrops} />
          <Mist count={q.mist} />
        </Layer1>
        <Logo3D />
      </Canvas>
    </div>
  );
}
