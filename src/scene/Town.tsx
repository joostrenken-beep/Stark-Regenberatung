import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { sceneColors } from '../config/tokens';
import { stationZ } from '../config/scenes';
import { sceneState } from '../lib/store';
import { flowX, isStreet, terrainHeight } from './terrain';
import { live } from './live';
import { Layer1 } from './Layer1';

/** deterministischer Zufall, damit die Stadt immer gleich aussieht */
function rng(seed: number) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

const greenRoof = new THREE.Color(sceneColors.greenRoof);
const roofBase = new THREE.Color(sceneColors.roof);
const groundTintGreen = new THREE.Color(sceneColors.groundGreenTint);
const white = new THREE.Color('#ffffff');

function Terrain() {
  const mat = useRef<THREE.MeshLambertMaterial>(null);
  useFrame(() => {
    mat.current?.color.copy(white).lerp(groundTintGreen, live.green);
  });
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(520, 520, 200, 200);
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, -80);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const ground = new THREE.Color(sceneColors.ground);
    const street = new THREE.Color(sceneColors.street);
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      pos.setY(i, terrainHeight(x, z));
      tmp.copy(isStreet(x, z) ? street : ground);
      tmp.multiplyScalar(0.85 + Math.random() * 0.15);
      tmp.toArray(colors, i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo}>
      <meshLambertMaterial ref={mat} vertexColors />
    </mesh>
  );
}

function Houses({ count }: { count: number }) {
  const bodies = useRef<THREE.InstancedMesh>(null);
  const roofs = useRef<THREE.InstancedMesh>(null);
  const roofMat = useRef<THREE.MeshLambertMaterial>(null);
  useFrame(() => {
    roofMat.current?.color.copy(roofBase).lerp(greenRoof, live.green * 0.85);
  });
  const roofGeo = useMemo(() => {
    const g = new THREE.CylinderGeometry(1, 1, 1, 3, 1);
    g.rotateZ(Math.PI / 2); // First entlang x
    g.rotateX(-Math.PI / 2); // Spitze nach oben
    g.translate(0, 0.5, 0); // Traufe auf y = 0
    g.scale(1, 1 / 1.5, 1 / Math.sqrt(3)); // Einheitsgröße
    return g;
  }, []);

  useLayoutEffect(() => {
    const r = rng(7);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    const half = Math.floor(count / 2);
    let n = 0;
    for (let side = -1; side <= 1; side += 2) {
      for (let i = 0; i < half; i++) {
        const z = 10 - i * (118 / half) - r() * 2;
        const x = side * (7.5 + r() * 9);
        const w = 4 + r() * 3;
        const d = 4.5 + r() * 2.5;
        const h = 3 + r() * 4;
        const y = terrainHeight(x, z);
        e.set(0, (r() - 0.5) * 0.15, 0);
        q.setFromEuler(e);
        m.compose(new THREE.Vector3(x, y + h / 2 - 0.2, z), q, new THREE.Vector3(w, h, d));
        bodies.current!.setMatrixAt(n, m);
        m.compose(new THREE.Vector3(x, y + h - 0.2, z), q, new THREE.Vector3(w * 1.04, 1.2 + r() * 1.2, d * 1.12));
        roofs.current!.setMatrixAt(n, m);
        n++;
      }
    }
    bodies.current!.count = n;
    roofs.current!.count = n;
    bodies.current!.instanceMatrix.needsUpdate = true;
    roofs.current!.instanceMatrix.needsUpdate = true;
  }, [count]);

  return (
    <>
      <instancedMesh ref={bodies} args={[undefined, undefined, count]}>
        <boxGeometry />
        <meshLambertMaterial color={sceneColors.house} />
      </instancedMesh>
      <instancedMesh ref={roofs} args={[roofGeo, undefined, count]}>
        <meshLambertMaterial ref={roofMat} color={sceneColors.roof} />
      </instancedMesh>
    </>
  );
}

/** Schwammstadt: Bäume und Grünzüge wachsen mit live.green */
function Trees({ count }: { count: number }) {
  const crowns = useRef<THREE.InstancedMesh>(null);
  const trunks = useRef<THREE.InstancedMesh>(null);
  const last = useRef(-1);
  const spots = useMemo(() => {
    const r = rng(11);
    const out: { x: number; y: number; z: number; s: number; d: number }[] = [];
    let guard = 0;
    while (out.length < count && guard++ < count * 40) {
      const x = (r() - 0.5) * 80;
      const z = 22 - r() * 190;
      const ax = Math.abs(x);
      if (ax < 4.4 && z > -112) continue; // Straße
      if (ax > 5.6 && ax < 18 && z > -112 && z < 13) continue; // Häuser
      const y = terrainHeight(x, z);
      if (y < 0.12) continue; // nicht im See
      // d: Verzögerung, damit die Bäume nacheinander wachsen (Grünzug am Fließweg zuerst)
      const nearFlow = Math.abs(x - flowX(z)) < 9 ? 0 : 0.35;
      out.push({ x, y, z, s: 0.7 + r() * 0.8, d: nearFlow + r() * 0.3 });
    }
    return out;
  }, [count]);
  const geos = useMemo(() => {
    const crown = new THREE.IcosahedronGeometry(1, 1);
    crown.scale(1.1, 1.35, 1.1);
    crown.translate(0, 2.2, 0);
    const trunk = new THREE.CylinderGeometry(0.12, 0.18, 1.2, 6);
    trunk.translate(0, 0.6, 0);
    return { crown, trunk };
  }, []);
  const m = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const v = useMemo(() => new THREE.Vector3(), []);
  const sc = useMemo(() => new THREE.Vector3(), []);

  useFrame(() => {
    const g = live.green;
    if (!crowns.current || !trunks.current) return;
    const visible = g > 0.01;
    crowns.current.visible = trunks.current.visible = visible;
    if (!visible || Math.abs(g - last.current) < 0.004) return;
    last.current = g;
    spots.forEach((p, i) => {
      const t = Math.min(1, Math.max(0, (g - p.d) / 0.35));
      const e = t * t * (3 - 2 * t);
      const s = Math.max(0.0001, e * p.s);
      v.set(p.x, p.y - 0.1, p.z);
      sc.set(s, s, s);
      m.compose(v, q, sc);
      crowns.current!.setMatrixAt(i, m);
      trunks.current!.setMatrixAt(i, m);
    });
    crowns.current.instanceMatrix.needsUpdate = true;
    trunks.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <instancedMesh ref={crowns} args={[geos.crown, undefined, spots.length]} frustumCulled={false}>
        <meshLambertMaterial color={sceneColors.tree} flatShading />
      </instancedMesh>
      <instancedMesh ref={trunks} args={[geos.trunk, undefined, spots.length]} frustumCulled={false}>
        <meshLambertMaterial color={sceneColors.trunk} />
      </instancedMesh>
    </>
  );
}

/** Animierte Fließwege: Linien, auf denen „Wasser“ Richtung Senke wandert */
const flowVert = /* glsl */ `
varying vec2 vUv;
#include <fog_pars_vertex>
void main() {
  vUv = uv;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const flowFrag = /* glsl */ `
uniform float uTime;
uniform float uVis;
uniform vec3 uColor;
uniform float uLen;
varying vec2 vUv;
#include <fog_pars_fragment>
void main() {
  float d = fract(vUv.x * uLen * 0.25 - uTime * 0.6);
  float dash = smoothstep(0.0, 0.15, d) * (1.0 - smoothstep(0.35, 0.7, d));
  float a = (0.25 + dash * 0.75) * uVis;
  if (a < 0.01) discard;
  gl_FragColor = vec4(uColor * (0.7 + dash * 0.8), a);
  #include <fog_fragment>
  #include <colorspace_fragment>
}`;

function FlowPaths() {
  const items = useMemo(() => {
    const paths: THREE.Vector3[][] = [];
    const lift = (x: number, z: number) => new THREE.Vector3(x, terrainHeight(x, z) + 0.12, z);
    // Hauptweg: Straße → Rinne → Senke
    const main: THREE.Vector3[] = [];
    for (let z = 8; z >= -150; z -= 4) main.push(lift(flowX(z) + (z > -40 ? -1.2 : 0), z));
    paths.push(main);
    // Zuläufe von den Grundstücken
    const r = rng(3);
    for (let i = 0; i < 9; i++) {
      const side = i % 2 ? 1 : -1;
      const z0 = 4 - i * 10 - r() * 4;
      const x0 = side * (9 + r() * 5);
      const pts = [lift(x0, z0), lift(x0 * 0.6, z0 - 2), lift(side * 2.2, z0 - 5), lift(side * 1.2 - 1.2, z0 - 9)];
      paths.push(pts);
    }
    return paths.map((pts) => {
      const curve = new THREE.CatmullRomCurve3(pts);
      const len = curve.getLength();
      const geo = new THREE.TubeGeometry(curve, Math.max(8, Math.round(len / 1.2)), pts.length > 10 ? 0.16 : 0.09, 5, false);
      const mat = new THREE.ShaderMaterial({
        vertexShader: flowVert,
        fragmentShader: flowFrag,
        transparent: true,
        depthWrite: false,
        fog: true,
        blending: THREE.AdditiveBlending,
        uniforms: THREE.UniformsUtils.merge([
          THREE.UniformsLib.fog,
          { uTime: { value: 0 }, uVis: { value: 0 }, uColor: { value: new THREE.Color(sceneColors.flow) }, uLen: { value: len } },
        ]),
      });
      return { geo, mat };
    });
  }, []);

  useFrame((s) => {
    for (const { mat } of items) {
      mat.uniforms.uTime.value = s.clock.elapsedTime;
      mat.uniforms.uVis.value = live.flow;
    }
  });

  return (
    <Layer1>
      {items.map((it, i) => (
        <mesh key={i} geometry={it.geo} material={it.mat} renderOrder={2} />
      ))}
    </Layer1>
  );
}

/** Stationen am Fließweg – je eine pro Leistung */
function Stations() {
  const refs = useRef<(THREE.Group | null)[]>([]);
  const ringMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: sceneColors.station, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }),
    [],
  );
  const mats = useMemo(
    () =>
      stationZ.map(
        () =>
          new THREE.MeshBasicMaterial({ color: sceneColors.station, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }),
      ),
    [],
  );
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    refs.current.forEach((g, i) => {
      if (!g) return;
      const active = sceneState.station === i ? 1 : 0;
      const target = live.stations * (0.25 + active * 0.75);
      const m = mats[i];
      m.opacity += (target - m.opacity) * 0.08;
      g.visible = m.opacity > 0.01;
      const wl = Math.max(live.water, terrainHeight(g.position.x, g.position.z));
      g.children[1].position.y = wl - g.position.y + 0.06;
      const sc = 1 + Math.sin(t * 2 + i) * 0.08 + active * 0.4;
      g.children[1].scale.set(sc, sc, sc);
    });
    ringMat.opacity = live.stations * 0.6;
  });
  return (
    <group>
      {stationZ.map((z, i) => {
        const x = flowX(z);
        const y = terrainHeight(x, z);
        return (
          <group key={z} position={[x, y, z]} ref={(el) => {
            refs.current[i] = el;
          }}>
            <mesh position={[0, 6, 0]} material={mats[i]}>
              <cylinderGeometry args={[0.07, 0.25, 12, 8, 1, true]} />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} material={ringMat}>
              <ringGeometry args={[0.9, 1.05, 40]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

export function Town({ houses, trees }: { houses: number; trees: number }) {
  return (
    <group>
      <Terrain />
      <Houses count={houses} />
      <Trees count={trees} />
      <FlowPaths />
      <Stations />
    </group>
  );
}
