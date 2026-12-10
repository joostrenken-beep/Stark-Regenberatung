import * as THREE from 'three';
import { keyframes, type SceneKeyframe } from '../config/scenes';
import { sceneState } from '../lib/store';

/**
 * Pro Frame berechneter, geglätteter Szenenzustand. Wird von CameraRig
 * aktualisiert und von allen Szenen-Elementen gelesen.
 */
export const live = {
  cam: new THREE.Vector3(...keyframes[0].cam),
  look: new THREE.Vector3(...keyframes[0].look),
  rain: keyframes[0].rain,
  water: keyframes[0].water,
  storm: keyframes[0].storm,
  fog: keyframes[0].fog,
  flow: keyframes[0].flow,
  stations: keyframes[0].stations,
  green: keyframes[0].green,
  logo: { ...keyframes[0].logo },
  time: 0,
};

const smooth = (t: number) => t * t * (3 - 2 * t);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const target = {
  cam: new THREE.Vector3(),
  look: new THREE.Vector3(),
};

function sample(s: number) {
  const last = keyframes.length - 1;
  let a: SceneKeyframe = keyframes[0];
  let b: SceneKeyframe = keyframes[last];
  if (s <= keyframes[0].at) b = a;
  else if (s >= keyframes[last].at) a = b;
  else {
    for (let i = 0; i < last; i++) {
      if (s >= keyframes[i].at && s <= keyframes[i + 1].at) {
        a = keyframes[i];
        b = keyframes[i + 1];
        break;
      }
    }
  }
  const t = a === b ? 0 : smooth((s - a.at) / (b.at - a.at));
  return { a, b, t };
}

/** dt in Sekunden; `instant` springt ohne Glättung (z. B. beim ersten Frame). */
export function updateLive(dt: number, instant = false) {
  const { a, b, t } = sample(sceneState.s);
  const k = instant ? 1 : 1 - Math.exp(-dt * 3.2);
  const kc = instant ? 1 : 1 - Math.exp(-dt * 2.4);

  target.cam.set(lerp(a.cam[0], b.cam[0], t), lerp(a.cam[1], b.cam[1], t), lerp(a.cam[2], b.cam[2], t));
  target.look.set(lerp(a.look[0], b.look[0], t), lerp(a.look[1], b.look[1], t), lerp(a.look[2], b.look[2], t));
  live.cam.lerp(target.cam, kc);
  live.look.lerp(target.look, kc);

  live.rain += (lerp(a.rain, b.rain, t) - live.rain) * k;
  live.water += (lerp(a.water, b.water, t) - live.water) * k;
  live.storm += (lerp(a.storm, b.storm, t) - live.storm) * k;
  live.fog += (lerp(a.fog, b.fog, t) - live.fog) * k;
  live.flow += (lerp(a.flow, b.flow, t) - live.flow) * k;
  live.stations += (lerp(a.stations, b.stations, t) - live.stations) * k;
  live.green += (lerp(a.green, b.green, t) - live.green) * k;
  const l = live.logo;
  l.scale += (lerp(a.logo.scale, b.logo.scale, t) - l.scale) * k;
  l.x += (lerp(a.logo.x, b.logo.x, t) - l.x) * k;
  l.y += (lerp(a.logo.y, b.logo.y, t) - l.y) * k;
  l.mx += (lerp(a.logo.mx, b.logo.mx, t) - l.mx) * k;
  l.my += (lerp(a.logo.my, b.logo.my, t) - l.my) * k;
}
