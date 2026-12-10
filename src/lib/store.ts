/**
 * Kleiner, schneller Zustandsspeicher zwischen Scroll (DOM) und 3D-Szene.
 * Werte wie `s` ändern sich pro Frame und lösen bewusst KEIN React-Rendering aus.
 * Nur Kapitelwechsel werden an React gemeldet.
 */
type Listener = () => void;

export const sceneState = {
  /** kontinuierliche Kapitelposition, siehe config/scenes.ts */
  s: 0,
  /** Maus/Touch in -1…1 */
  pointer: { x: 0, y: 0 },
  /** aktive Leistungs-Station (-1 = keine) */
  station: -1,
};

let chapter = 0;
const listeners = new Set<Listener>();

export function setChapter(i: number) {
  if (i === chapter) return;
  chapter = i;
  listeners.forEach((l) => l());
}
export const getChapter = () => chapter;
export function subscribeChapter(l: Listener) {
  listeners.add(l);
  return () => listeners.delete(l);
}
