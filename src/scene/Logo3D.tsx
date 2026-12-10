import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { colors } from '../config/tokens';
import { resolveLogo, type LogoSource } from '../lib/logo';
import { sceneState } from '../lib/store';
import { live } from './live';

/**
 * Ebene 4: das S-Logo als 3D-Objekt. Nutzt /public/assets/logo.svg (extrudiert),
 * sonst logo.png (als schwebende Fläche), sonst ein Platzhalter-S.
 */
function buildPlaceholder(): THREE.Group {
  const g = new THREE.Group();
  const upper = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.42, 0.62, 0),
    new THREE.Vector3(0.1, 0.82, 0.05),
    new THREE.Vector3(-0.32, 0.68, 0),
    new THREE.Vector3(-0.38, 0.3, -0.05),
    new THREE.Vector3(-0.05, 0.08, 0),
    new THREE.Vector3(0.05, 0.0, 0),
  ]);
  const lower = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.05, 0.0, 0),
    new THREE.Vector3(0.36, -0.15, 0.05),
    new THREE.Vector3(0.4, -0.55, 0),
    new THREE.Vector3(0.02, -0.8, -0.05),
    new THREE.Vector3(-0.42, -0.62, 0),
  ]);
  const mk = (curve: THREE.Curve<THREE.Vector3>, color: string) =>
    new THREE.Mesh(
      new THREE.TubeGeometry(curve, 64, 0.13, 20, false),
      new THREE.MeshStandardMaterial({ color, metalness: 0.25, roughness: 0.3, emissive: color, emissiveIntensity: 0.25 }),
    );
  g.add(mk(upper, colors.brandDark), mk(lower, colors.brandLight));
  for (const [p, c] of [
    [upper.getPoint(0), colors.brandDark],
    [lower.getPoint(1), colors.brandLight],
    [lower.getPoint(0), colors.brandLight],
  ] as const) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.13, 20, 12), new THREE.MeshStandardMaterial({ color: c, metalness: 0.25, roughness: 0.3, emissive: c, emissiveIntensity: 0.25 }));
    cap.position.copy(p);
    g.add(cap);
  }
  return g;
}

function buildFromSvg(text: string): THREE.Group {
  const data = new SVGLoader().parse(text);
  const g = new THREE.Group();
  for (const path of data.paths) {
    const fill = (path.userData?.style as { fill?: string } | undefined)?.fill;
    if (!fill || fill === 'none') continue;
    const color = new THREE.Color().setStyle(fill);
    const hsl = { h: 0, s: 0, l: 0 };
    color.getHSL(hsl, THREE.SRGBColorSpace);
    // Blaue Flächen bekommen den Farbverlauf aus dem Logo (hell oben links → dunkler unten rechts)
    const gradient = hsl.s > 0.4 && color.b > color.r;
    const mat = new THREE.MeshStandardMaterial({
      color: gradient ? '#ffffff' : color,
      vertexColors: gradient,
      metalness: 0.05,
      roughness: 0.35,
      emissive: gradient ? colors.brandBlue : color,
      emissiveIntensity: gradient ? 0.35 : 0.25,
      fog: false,
    });
    for (const shape of SVGLoader.createShapes(path)) {
      const geo = new THREE.ExtrudeGeometry(shape, { depth: 44, bevelEnabled: true, bevelSize: 2.5, bevelThickness: 4, bevelSegments: 4, curveSegments: 28 });
      if (gradient) {
        const pos = geo.attributes.position;
        const cols = new Float32Array(pos.count * 3);
        const a = new THREE.Color(colors.brandLight);
        const b = new THREE.Color(colors.brandBlue);
        const c = new THREE.Color();
        geo.computeBoundingBox();
        const bb = geo.boundingBox!;
        for (let i = 0; i < pos.count; i++) {
          const t = ((pos.getX(i) - bb.min.x) / (bb.max.x - bb.min.x + 1e-3) + (pos.getY(i) - bb.min.y) / (bb.max.y - bb.min.y + 1e-3)) / 2;
          c.copy(a).lerp(b, t).toArray(cols, i * 3);
        }
        geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      }
      g.add(new THREE.Mesh(geo, mat));
    }
  }
  // normieren: Höhe 1.7, zentriert, SVG-y nach oben drehen
  const box = new THREE.Box3().setFromObject(g);
  const s = 1.7 / Math.max(box.max.y - box.min.y, box.max.x - box.min.x, 1e-3);
  const c = box.getCenter(new THREE.Vector3());
  g.children.forEach((m) => {
    const mesh = m as THREE.Mesh;
    mesh.geometry.translate(-c.x, -c.y, -c.z);
  });
  const wrap = new THREE.Group();
  g.scale.set(s, -s, s);
  wrap.add(g);
  return wrap;
}

function buildFromPng(url: string): THREE.Group {
  const g = new THREE.Group();
  const tex = new THREE.TextureLoader().load(url, (t) => {
    const img = t.image as HTMLImageElement;
    plane.scale.set((1.7 * img.width) / img.height, 1.7, 1);
  });
  tex.colorSpace = THREE.SRGBColorSpace;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide }));
  plane.scale.set(1.7, 1.7, 1);
  g.add(plane);
  return g;
}

export function Logo3D() {
  const [source, setSource] = useState<LogoSource | null>(null);
  useEffect(() => {
    resolveLogo('3d').then(setSource);
  }, []);
  const obj = useMemo(() => {
    if (!source) return null;
    if (source.kind === 'svg') {
      try {
        return buildFromSvg(source.text);
      } catch {
        return buildPlaceholder();
      }
    }
    if (source.kind === 'png') return buildFromPng(source.url);
    return buildPlaceholder();
  }, [source]);

  const group = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);
  const tmp = useMemo(() => ({ fwd: new THREE.Vector3(), right: new THREE.Vector3(), up: new THREE.Vector3(), rot: new THREE.Euler(), q: new THREE.Quaternion(), tilt: new THREE.Vector2() }), []);

  useFrame((state, dt) => {
    const g = group.current;
    if (!g || !inner.current) return;
    const scale = live.logo.scale;
    g.visible = scale > 0.01;
    if (!g.visible) return;
    const cam = state.camera as THREE.PerspectiveCamera;
    const D = 12;
    const vh = 2 * D * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    const vw = vh * cam.aspect;
    const portrait = cam.aspect < 0.85;
    const ox = portrait ? live.logo.mx : live.logo.x;
    const oy = portrait ? live.logo.my : live.logo.y;
    cam.getWorldDirection(tmp.fwd);
    tmp.right.set(1, 0, 0).applyQuaternion(cam.quaternion);
    tmp.up.set(0, 1, 0).applyQuaternion(cam.quaternion);
    const t = state.clock.elapsedTime;
    g.position
      .copy(cam.position)
      .addScaledVector(tmp.fwd, D)
      .addScaledVector(tmp.right, ox * vw)
      .addScaledVector(tmp.up, oy * vh + Math.sin(t * 0.8) * 0.12);
    g.quaternion.copy(cam.quaternion);
    const size = scale * (portrait ? vw * 0.17 : vh * 0.3);
    g.scale.setScalar(size);
    // Maus-Reaktion, weich nachgezogen
    const k = 1 - Math.exp(-dt * 4);
    tmp.tilt.x += (sceneState.pointer.x - tmp.tilt.x) * k;
    tmp.tilt.y += (sceneState.pointer.y - tmp.tilt.y) * k;
    inner.current.rotation.set(-tmp.tilt.y * 0.35 + Math.sin(t * 0.5) * 0.05, Math.sin(t * 0.35) * 0.4 + tmp.tilt.x * 0.6, Math.sin(t * 0.6) * 0.03);
  });

  return (
    <group ref={group} renderOrder={10}>
      <group ref={inner}>{obj && <primitive object={obj} />}</group>
      {/* eigenes, neutrales Licht, damit die Logofarben unabhängig vom Wetter stimmen */}
      <pointLight position={[1.2, 1.4, 2.6]} intensity={9} distance={10} decay={1.4} color="#ffffff" />
    </group>
  );
}
