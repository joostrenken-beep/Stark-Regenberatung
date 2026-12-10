import { useLayoutEffect, useRef, type ReactNode } from 'react';
import type * as THREE from 'three';

/** Objekte auf Ebene 1 erscheinen nicht in der Wasserspiegelung (Regen, Nebel, Fließwege). */
export function Layer1({ children }: { children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    ref.current?.traverse((o) => o.layers.set(1));
  });
  return <group ref={ref}>{children}</group>;
}
