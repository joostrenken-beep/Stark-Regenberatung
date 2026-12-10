import { useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { sceneColors } from '../config/tokens';
import { live } from './live';

/**
 * Ebene 2: 3D-Regen. Alle Tropfen werden auf der GPU bewegt (keine CPU-Last).
 * Der Regenraum wandert mit der Kamera; die Intensität blendet Tropfen ein/aus.
 */
const vert = /* glsl */ `
attribute vec4 aSeed;
attribute float aEnd;
uniform float uTime;
uniform vec3 uCenter;
uniform vec3 uBox;
uniform float uIntensity;
uniform float uLength;
varying float vAlpha;
void main() {
  float speed = 0.55 + aSeed.w * 0.35;
  vec3 p = aSeed.xyz;
  p.y = fract(p.y - uTime * speed * 0.62);
  // Position relativ zur Kamera, in einer Box umlaufend
  vec3 rel = (p - 0.5) * uBox;
  vec3 base = uCenter + rel;
  vec3 wind = vec3(0.12, -1.0, 0.04);
  vec3 pos = base + wind * aEnd * uLength * (0.6 + aSeed.w * 0.8);
  float isOn = step(aSeed.w, uIntensity);
  float edge = 1.0 - smoothstep(0.35, 0.5, max(abs(p.x - 0.5), abs(p.z - 0.5)));
  vAlpha = isOn * edge * mix(0.55, 0.12, aEnd);
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;
  vAlpha *= smoothstep(0.5, 2.5, -mv.z);
}`;

const frag = /* glsl */ `
uniform vec3 uColor;
varying float vAlpha;
void main() {
  if (vAlpha < 0.003) discard;
  gl_FragColor = vec4(uColor, vAlpha);
  #include <colorspace_fragment>
}`;

export function Rain({ count }: { count: number }) {
  const { geo, mat } = useMemo(() => {
    const seeds = new Float32Array(count * 2 * 4);
    const ends = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      const s = [Math.random(), Math.random(), Math.random(), Math.random()];
      for (let v = 0; v < 2; v++) {
        seeds.set(s, (i * 2 + v) * 4);
        ends[i * 2 + v] = v;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 2 * 3), 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
    g.setAttribute('aEnd', new THREE.BufferAttribute(ends, 1));
    const m = new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      transparent: true,
      depthWrite: false,
      uniforms: {
        uTime: { value: 0 },
        uCenter: { value: new THREE.Vector3() },
        uBox: { value: new THREE.Vector3(46, 34, 46) },
        uIntensity: { value: 0 },
        uLength: { value: 0.9 },
        uColor: { value: new THREE.Color(sceneColors.rain) },
      },
    });
    return { geo: g, mat: m };
  }, [count]);

  useFrame((state) => {
    const u = mat.uniforms;
    u.uTime.value = state.clock.elapsedTime;
    u.uCenter.value.copy(state.camera.position);
    u.uIntensity.value = live.rain;
    u.uLength.value = 0.5 + live.rain * 0.9;
  });

  return <lineSegments geometry={geo} material={mat} frustumCulled={false} renderOrder={5} />;
}
