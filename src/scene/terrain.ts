/** Geländemodell: sanftes Gefälle Richtung Senke/See (negatives z), Straße und Fließweg als Rinnen. */
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const smoothstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/** x-Lage des Hauptfließwegs in Abhängigkeit von z */
export function flowX(z: number) {
  if (z > -40) return 0;
  return Math.sin((z + 40) * 0.06) * 3 * smoothstep(-40, -60, z);
}

export function terrainHeight(x: number, z: number) {
  let h = 0.9 + clamp(z, -230, 60) * 0.006;
  // Hügel am Rand
  h += Math.max(0, Math.abs(x) - 34) * 0.06 + Math.max(0, -z - 235) * 0.08 + Math.max(0, z - 50) * 0.05;
  h += Math.sin(x * 0.11) * Math.cos(z * 0.07) * 0.25 * smoothstep(20, 40, Math.abs(x));
  // Straße
  const onStreet = smoothstep(4.2, 3.2, Math.abs(x)) * smoothstep(-115, -105, z) * smoothstep(14, 8, z);
  h -= onStreet * 0.12;
  // Fließweg-Rinne
  const dx = x - flowX(z);
  h -= 0.32 * Math.exp(-(dx * dx) / 5) * smoothstep(-30, -50, z);
  return h;
}

export function isStreet(x: number, z: number) {
  return Math.abs(x) < 3.6 && z < 12 && z > -112;
}
