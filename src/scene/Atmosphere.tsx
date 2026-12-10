import { useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { sceneColors } from '../config/tokens';
import { live } from './live';

const c = (hex: string) => new THREE.Color(hex);
const pal = {
  topCalm: c(sceneColors.skyTopCalm),
  horCalm: c(sceneColors.skyHorizonCalm),
  topStorm: c(sceneColors.skyTopStorm),
  horStorm: c(sceneColors.skyHorizonStorm),
  topClear: c(sceneColors.skyTopClear),
  horClear: c(sceneColors.skyHorizonClear),
};

/** Liefert Himmelsfarben für den aktuellen Wetterzustand. */
export function skyColors(storm: number, top: THREE.Color, hor: THREE.Color) {
  if (storm >= 0) {
    top.copy(pal.topCalm).lerp(pal.topStorm, storm);
    hor.copy(pal.horCalm).lerp(pal.horStorm, storm);
  } else {
    top.copy(pal.topCalm).lerp(pal.topClear, -storm);
    hor.copy(pal.horCalm).lerp(pal.horClear, -storm);
  }
}

const vert = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = normalize(position);
  vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  gl_Position = p.xyww;
}`;

const frag = /* glsl */ `
uniform vec3 uTop;
uniform vec3 uHorizon;
uniform float uClear;
uniform float uStorm;
uniform float uTime;
varying vec3 vDir;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), u.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), u.x), u.y);
}
float fbm(vec2 p){ float v=0.0, a=0.5; for(int i=0;i<4;i++){ v+=a*noise(p); p*=2.03; a*=0.5; } return v; }

void main() {
  float h = clamp(vDir.y, -1.0, 1.0);
  float t = pow(clamp(h, 0.0, 1.0), 0.55);
  vec3 col = mix(uHorizon, uTop, t);
  // Wolkenschleier – dichter bei Unwetter
  vec2 uv = vDir.xz / max(0.12, vDir.y + 0.18) * 0.9 + vec2(uTime * 0.012, uTime * 0.004);
  float cl = fbm(uv);
  float cover = mix(0.25, 0.85, clamp(uStorm, 0.0, 1.0)) * (1.0 - uClear);
  col = mix(col, uHorizon * 0.85 + 0.03, smoothstep(0.35, 0.9, cl) * cover * smoothstep(-0.02, 0.25, h));
  // sanfte Sonne bei klarem Himmel
  vec3 sunDir = normalize(vec3(0.25, 0.32, -1.0));
  float sun = pow(max(dot(normalize(vDir), sunDir), 0.0), 220.0) * 1.4 + pow(max(dot(normalize(vDir), sunDir), 0.0), 6.0) * 0.18;
  col += vec3(1.0, 0.96, 0.85) * sun * uClear;
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}`;

export function Atmosphere() {
  const { scene, camera } = useThree();
  const mesh = useRef<THREE.Mesh>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const sun = useRef<THREE.DirectionalLight>(null);

  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vert,
        fragmentShader: frag,
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          uTop: { value: new THREE.Color() },
          uHorizon: { value: new THREE.Color() },
          uClear: { value: 0 },
          uStorm: { value: 0 },
          uTime: { value: 0 },
        },
      }),
    [],
  );
  const fog = useMemo(() => new THREE.FogExp2(sceneColors.skyHorizonCalm, 0.01), []);
  useMemo(() => {
    scene.fog = fog;
  }, [scene, fog]);

  useFrame((state) => {
    const u = mat.uniforms;
    skyColors(live.storm, u.uTop.value, u.uHorizon.value);
    u.uClear.value = Math.max(0, -live.storm);
    u.uStorm.value = live.storm;
    u.uTime.value = state.clock.elapsedTime;
    fog.color.copy(u.uHorizon.value);
    fog.density = live.fog;
    mesh.current?.position.copy(camera.position);
    const bright = 1 - Math.max(0, live.storm) * 0.45 + Math.max(0, -live.storm) * 0.5;
    if (hemi.current) {
      hemi.current.intensity = 1.5 * bright;
      hemi.current.color.copy(u.uHorizon.value);
    }
    if (sun.current) sun.current.intensity = 1.4 * bright;
  });

  return (
    <>
      <mesh ref={mesh} material={mat} renderOrder={-10} frustumCulled={false}>
        <sphereGeometry args={[450, 32, 16]} />
      </mesh>
      <hemisphereLight ref={hemi} args={['#8fbde6', '#0a1420', 1.1]} />
      <directionalLight ref={sun} position={[20, 40, 30]} intensity={1.4} color="#dbeaff" />
    </>
  );
}
