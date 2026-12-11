import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { sceneColors } from '../config/tokens';
import { sceneState } from '../lib/store';
import { live } from './live';
import { skyColors } from './Atmosphere';

/**
 * Wasseroberfläche: steigt je Kapitel, zeigt Regentropfen-Ringe, reagiert auf die
 * Maus und spiegelt die Szene (auf starken Geräten echte Spiegelung, sonst Himmel).
 */
const RIPPLES = 6;

const vert = /* glsl */ `
uniform mat4 uTextureMatrix;
varying vec3 vWorld;
varying vec4 vReflUv;
#include <fog_pars_vertex>
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vReflUv = uTextureMatrix * world;
  vec4 mvPosition = viewMatrix * world;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const frag = /* glsl */ `
uniform float uTime;
uniform float uRain;
uniform float uCalm;
uniform vec3 uRipples[${RIPPLES}];
uniform vec3 uSkyTop;
uniform vec3 uSkyHorizon;
uniform vec3 uWater;
uniform vec3 uDeep;
uniform float uClear;
uniform sampler2D uReflection;
uniform float uUseReflection;
varying vec3 vWorld;
varying vec4 vReflUv;
#include <fog_pars_fragment>

float hash(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }

// Ringe von Regentropfen (prozedural, pro Rasterzelle ein Tropfen)
vec2 rainRipples(vec2 p) {
  vec2 g = vec2(0.0);
  float cell = 1.4;
  vec2 id = floor(p / cell);
  for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
    vec2 c = id + vec2(float(i), float(j));
    float h = hash(c);
    if (h > uRain) continue;
    vec2 center = (c + vec2(hash(c + 3.1), hash(c + 7.7))) * cell;
    float period = 1.1 + h;
    float t = fract(uTime / period + h * 13.0);
    vec2 d = p - center;
    float r = length(d);
    float front = t * 1.3;
    float w = sin((r - front) * 18.0) * smoothstep(0.35, 0.0, abs(r - front)) * (1.0 - t);
    g += normalize(d + 1e-4) * w;
  }
  return g * 0.55;
}

void main() {
  vec2 p = vWorld.xz;
  float amp = mix(0.04, 0.22, 1.0 - uCalm);
  // Grundwellen (analytische Ableitung)
  vec2 grad = vec2(0.0);
  grad += vec2(0.35, 0.12) * cos(dot(p, vec2(0.35, 0.12)) + uTime * 0.9);
  grad += vec2(-0.18, 0.41) * cos(dot(p, vec2(-0.18, 0.41)) + uTime * 1.2);
  grad += vec2(0.9, -0.6) * 0.35 * cos(dot(p, vec2(0.9, -0.6)) + uTime * 1.9);
  grad += vec2(-1.7, 1.1) * 0.15 * cos(dot(p, vec2(-1.7, 1.1)) + uTime * 2.6);
  grad *= amp;
  // Gegen Flimmern: feine Details ausblenden, wo ein Pixel mehr Fläche abdeckt
  // als die Wellen lang sind (Ferne, flacher Blickwinkel).
  float px = length(fwidth(p));
  float detail = 1.0 - smoothstep(0.025, 0.11, px);
  float coarse = 1.0 - smoothstep(0.08, 0.5, px);
  grad *= mix(0.25, 1.0, coarse);
  if (detail > 0.0) grad += rainRipples(p) * uRain * detail;
  // Maus-Wellen
  for (int k = 0; k < ${RIPPLES}; k++) {
    vec3 rp = uRipples[k];
    float age = uTime - rp.z;
    if (age < 0.0 || age > 4.0) continue;
    vec2 d = p - rp.xy;
    float r = length(d);
    float front = age * 2.2;
    float w = sin((r - front) * 5.0) * exp(-age * 0.9) * smoothstep(1.4, 0.0, abs(r - front));
    grad += normalize(d + 1e-4) * w * 0.6 * coarse;
  }
  vec3 N = normalize(vec3(-grad.x, 1.0, -grad.y));
  vec3 V = normalize(cameraPosition - vWorld);
  float fres = 0.12 + 0.88 * pow(1.0 - max(dot(N, V), 0.0), 4.0);

  vec3 R = reflect(-V, N);
  vec3 sky = mix(uSkyHorizon, uSkyTop, pow(clamp(R.y, 0.0, 1.0), 0.55));
  vec3 refl = sky;
  if (uUseReflection > 0.5) {
    vec4 uv = vReflUv;
    uv.xy += N.xz * 0.9 * uv.w * 0.06 * coarse;
    vec3 scene = texture2DProj(uReflection, uv).rgb;
    refl = scene;
  }
  vec3 base = mix(uDeep, uWater, 0.35 + 0.25 * N.y);
  vec3 col = mix(base, refl, fres);
  vec3 sunDir = normalize(vec3(0.25, 0.32, 1.0));
  // Glanz weicher und gedeckelt, damit einzelne Pixel nicht aufblitzen
  float spec = pow(max(dot(R, sunDir), 0.0), mix(40.0, 140.0, detail));
  col += vec3(1.0, 0.97, 0.9) * min(spec * (0.25 + uClear * 2.0), 0.8);
  gl_FragColor = vec4(col, 0.93);
  #include <fog_fragment>
  #include <colorspace_fragment>
}`;

const bias = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);

export function Water({ reflection }: { reflection: boolean }) {
  const { gl, scene, camera, size } = useThree();
  const mesh = useRef<THREE.Mesh>(null);

  const rt = useMemo(
    () =>
      new THREE.WebGLRenderTarget(256, 256, {
        type: THREE.HalfFloatType,
        samples: 0,
      }),
    [],
  );
  useEffect(() => () => rt.dispose(), [rt]);

  const mat = useMemo(() => {
    const ripples = Array.from({ length: RIPPLES }, () => new THREE.Vector3(0, 0, -100));
    return new THREE.ShaderMaterial({
      vertexShader: vert,
      fragmentShader: frag,
      transparent: true,
      fog: true,
      // Fester Tiefen-Vorrang gegenüber dem fast gleich hohen Gelände (gegen Z-Fighting)
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      uniforms: THREE.UniformsUtils.merge([
        THREE.UniformsLib.fog,
        {
          uTime: { value: 0 },
          uRain: { value: 0 },
          uCalm: { value: 0 },
          uRipples: { value: ripples },
          uSkyTop: { value: new THREE.Color() },
          uSkyHorizon: { value: new THREE.Color() },
          uWater: { value: new THREE.Color(sceneColors.water) },
          uDeep: { value: new THREE.Color(sceneColors.waterDeep) },
          uClear: { value: 0 },
          uReflection: { value: null },
          uUseReflection: { value: 0 },
          uTextureMatrix: { value: new THREE.Matrix4() },
        },
      ]),
    });
  }, []);

  const tools = useMemo(
    () => ({
      virtualCam: new THREE.PerspectiveCamera(),
      plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), 0),
      ray: new THREE.Raycaster(),
      hit: new THREE.Vector3(),
      last: new THREE.Vector2(9999, 9999),
      lastPointer: new THREE.Vector2(),
      dir: new THREE.Vector3(),
      tgt: new THREE.Vector3(),
      slot: 0,
    }),
    [],
  );

  useFrame((state) => {
    const m = mesh.current;
    if (!m) return;
    const u = mat.uniforms;
    const t = state.clock.elapsedTime;
    const y = live.water;
    m.position.y = y;
    m.visible = y > -0.5;
    if (!m.visible) return;

    u.uTime.value = t;
    u.uRain.value = live.rain * 0.85;
    u.uCalm.value = Math.max(0, -live.storm) * 0.8 + (1 - live.rain) * 0.2;
    u.uClear.value = Math.max(0, -live.storm);
    skyColors(live.storm, u.uSkyTop.value, u.uSkyHorizon.value);

    // Maus → Welle an der getroffenen Stelle
    const p = sceneState.pointer;
    if (Math.abs(p.x - tools.lastPointer.x) + Math.abs(p.y - tools.lastPointer.y) > 0.002) {
      tools.lastPointer.set(p.x, p.y);
      tools.plane.constant = -y;
      tools.ray.setFromCamera(new THREE.Vector2(p.x, p.y), camera);
      if (tools.ray.ray.intersectPlane(tools.plane, tools.hit) && tools.hit.distanceTo(camera.position) < 60) {
        if (tools.last.distanceTo(new THREE.Vector2(tools.hit.x, tools.hit.z)) > 1.2) {
          tools.last.set(tools.hit.x, tools.hit.z);
          u.uRipples.value[tools.slot].set(tools.hit.x, tools.hit.z, t);
          tools.slot = (tools.slot + 1) % RIPPLES;
        }
      }
    }

    // Echte Spiegelung (nur auf starken Geräten)
    if (reflection) {
      const dpr = state.viewport.dpr;
      const w = Math.max(64, Math.round(size.width * dpr * 0.5));
      const h = Math.max(64, Math.round(size.height * dpr * 0.5));
      if (rt.width !== w || rt.height !== h) rt.setSize(w, h);

      const cam = camera as THREE.PerspectiveCamera;
      const vc = tools.virtualCam;
      vc.copy(cam, false);
      cam.getWorldDirection(tools.dir);
      tools.tgt.copy(cam.position).addScaledVector(tools.dir, 10);
      vc.position.set(cam.position.x, 2 * y - cam.position.y, cam.position.z);
      tools.tgt.y = 2 * y - tools.tgt.y;
      vc.up.set(0, 1, 0);
      vc.lookAt(tools.tgt);
      vc.layers.set(0);
      vc.updateMatrixWorld();
      vc.updateProjectionMatrix();

      u.uTextureMatrix.value.copy(bias).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);

      tools.plane.constant = -y + 0.02;
      const prevPlanes = gl.clippingPlanes;
      gl.clippingPlanes = [tools.plane];
      m.visible = false;
      gl.setRenderTarget(rt);
      gl.clear();
      gl.render(scene, vc);
      gl.setRenderTarget(null);
      gl.clippingPlanes = prevPlanes;
      m.visible = true;
      u.uReflection.value = rt.texture;
      u.uUseReflection.value = 1;
    } else {
      u.uUseReflection.value = 0;
    }
  });

  return (
    <mesh ref={mesh} material={mat} rotation={[-Math.PI / 2, 0, 0]} position={[0, -1, -80]} renderOrder={1}>
      <planeGeometry args={[520, 520, 1, 1]} />
    </mesh>
  );
}
