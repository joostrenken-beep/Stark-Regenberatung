import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { live } from './live';

/**
 * Ebene 1: feine, langsam schwebende Tröpfchen und Nebel als Grundstimmung.
 */
const vert = /* glsl */ `
attribute vec4 aSeed;
uniform float uTime;
uniform vec3 uCenter;
uniform float uPixelRatio;
varying float vAlpha;
void main() {
  vec3 p = aSeed.xyz + vec3(uTime * 0.004, -uTime * 0.006 * (0.4 + aSeed.w), uTime * 0.003);
  p = fract(p);
  vec3 pos = uCenter + (p - 0.5) * vec3(60.0, 30.0, 60.0);
  pos.x += sin(uTime * 0.3 + aSeed.w * 12.0) * 0.4;
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;
  float size = mix(1.5, 5.0, aSeed.w);
  gl_PointSize = size * uPixelRatio * (18.0 / max(1.0, -mv.z));
  vAlpha = (0.08 + 0.18 * aSeed.w) * smoothstep(1.0, 4.0, -mv.z) * (1.0 - smoothstep(18.0, 30.0, -mv.z));
}`;
const frag = /* glsl */ `
uniform float uOpacity;
varying float vAlpha;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d) * vAlpha * uOpacity;
  if (a < 0.002) discard;
  gl_FragColor = vec4(vec3(0.86, 0.93, 1.0), a);
  #include <colorspace_fragment>
}`;

export function Mist({ count }: { count: number }) {
  const { geo, mat } = useMemo(() => {
    const seeds = new Float32Array(count * 4);
    for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random();
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
    const m = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uCenter: { value: new THREE.Vector3() },
        uPixelRatio: { value: 1 },
        uOpacity: { value: 1 },
      },
    });
    return { geo: g, mat: m };
  }, [count]);

  useFrame((state) => {
    const u = mat.uniforms;
    u.uTime.value = state.clock.elapsedTime;
    u.uCenter.value.copy(state.camera.position);
    u.uPixelRatio.value = state.viewport.dpr;
    u.uOpacity.value = 0.7 + Math.max(0, live.storm) * 0.6 - Math.max(0, -live.storm) * 0.4;
  });

  return <points geometry={geo} material={mat} frustumCulled={false} renderOrder={4} />;
}
