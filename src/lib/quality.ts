import { useSyncExternalStore } from 'react';
import type { QualityTier } from '../config/scenes';

const KEY = 'stark-motion';

export function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Erkennt schwache Geräte und Handys → einfachere Effekte. */
export function detectTier(): QualityTier {
  if (typeof window === 'undefined') return 'static';
  const override = localStorage.getItem(KEY);
  if (override === 'off') return 'static';
  if (prefersReducedMotion() && override !== 'on') return 'static';

  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
  if (!gl) return 'static';

  const nav = navigator as Navigator & { deviceMemory?: number };
  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const small = Math.min(window.innerWidth, window.innerHeight) < 700;
  const weakCpu = (nav.hardwareConcurrency ?? 8) <= 4;
  const weakMem = (nav.deviceMemory ?? 8) <= 4;
  if (coarse || small || weakCpu || weakMem) return 'low';
  return 'high';
}

let tier: QualityTier = detectTier();
const subs = new Set<() => void>();

export function setMotionEnabled(on: boolean) {
  localStorage.setItem(KEY, on ? 'on' : 'off');
  tier = detectTier();
  subs.forEach((f) => f());
}

export function useQualityTier() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      const onChange = () => {
        tier = detectTier();
        f();
      };
      mq.addEventListener('change', onChange);
      return () => {
        subs.delete(f);
        mq.removeEventListener('change', onChange);
      };
    },
    () => tier,
  );
}
