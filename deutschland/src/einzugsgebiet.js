// Oberirdisches Einzugsgebiet eines Grundstücks aus dem amtlichen Geländemodell (DGM1 der Länder, Kacheln von Mapterhorn).
// Bestimmt nur, woher Wasser dem Gefälle nach zuläuft. Wassertiefen werden hier nicht berechnet.
import proj4 from './projektion.js';
import { ausdehnung, drin, istStrasse } from './flurstueck.js';

const KACHEL = 'https://tiles.mapterhorn.com';
export const STUFEN = [{ kante: 800, zelle: 2, z: 16 }, { kante: 4000, zelle: 8, z: 14 }];

async function hoehenRaster([mx, my], { kante, zelle, z }, { holen, decodeWebp, basis = KACHEL }) {
  const n = Math.round(kante / zelle); const x0 = mx - kante / 2; const y1 = my + kante / 2;
  const welt = 2 ** z * 512;
  const px = (x, y) => { const [lon, lat] = proj4('EPSG:25832', 'EPSG:4326', [x, y]); return [((lon + 180) / 360) * welt, ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * welt]; };
  // Zwischen den vier Ecken linear umrechnen: Fehler auf 4 km weit unter einer Zelle
  const [a, b, c, d] = [px(x0, y1), px(x0 + kante, y1), px(x0, y1 - kante), px(x0 + kante, y1 - kante)];
  const xs = [a, b, c, d].map((p) => Math.floor(p[0] / 512)); const ys = [a, b, c, d].map((p) => Math.floor(p[1] / 512));
  const kacheln = new Map(); const auftraege = [];
  for (let tx = Math.min(...xs); tx <= Math.max(...xs); tx++) for (let ty = Math.min(...ys); ty <= Math.max(...ys); ty++) auftraege.push([tx, ty]);
  await Promise.all(auftraege.map(async ([tx, ty]) => {
    const r = await holen(`${basis}/${z}/${tx}/${ty}.webp`, { signal: AbortSignal.timeout(12000) });
    if (!r.ok) throw new Error(`Geländekachel fehlt (${r.status})`);
    kacheln.set(`${tx}/${ty}`, (await decodeWebp(await r.arrayBuffer())).data);
  }));
  const h = new Float64Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n; const v = (j + 0.5) / n;
    const mix = (k) => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (c[k] * (1 - u) + d[k] * u) * v;
    const gx = Math.floor(mix(0)); const gy = Math.floor(mix(1));
    const t = kacheln.get(`${Math.floor(gx / 512)}/${Math.floor(gy / 512)}`); const o = ((gy % 512) * 512 + (gx % 512)) * 4;
    h[j * n + i] = t[o] * 256 + t[o + 1] + t[o + 2] / 256 - 32768;
  }
  return { n, zelle, x0, y1, h };
}

const NB = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
// Priority-Flood: füllt Senken und gibt je Zelle den Abfluss (Empfänger) sowie die Reihenfolge vom Rand nach innen.
export function abfluss(h, n) {
  const voll = Float64Array.from(h); const zu = new Uint8Array(n * n); const nach = new Int32Array(n * n).fill(-1); const folge = [];
  const heap = []; // [Höhe, Laufnummer, Zelle]
  const kleiner = (p, q) => p[0] < q[0] || (p[0] === q[0] && p[1] < q[1]);
  let nr = 0;
  const rein = (c) => { const e = [voll[c], nr++, c]; let i = heap.push(e) - 1; while (i) { const p = (i - 1) >> 1; if (!kleiner(e, heap[p])) break; heap[i] = heap[p]; i = p; } heap[i] = e; };
  const raus = () => { const top = heap[0]; const e = heap.pop(); if (heap.length) { let i = 0; for (;;) { let k = 2 * i + 1; if (k >= heap.length) break; if (k + 1 < heap.length && kleiner(heap[k + 1], heap[k])) k++; if (!kleiner(heap[k], e)) break; heap[i] = heap[k]; i = k; } heap[i] = e; } return top[2]; };
  for (let i = 0; i < n; i++) for (const c of [i, (n - 1) * n + i, i * n, i * n + n - 1]) if (!zu[c]) { zu[c] = 1; rein(c); }
  while (heap.length) {
    const c = raus(); folge.push(c); const x = c % n; const y = (c / n) | 0;
    // steilstes Gefälle auf der gefüllten Oberfläche; auf ebenen Flächen bleibt der Weg der Füllung
    let steil = 0;
    for (const [dx, dy] of NB) {
      const u = x + dx; const v = y + dy; if (u < 0 || v < 0 || u >= n || v >= n) continue;
      const q = v * n + u;
      if (!zu[q]) { zu[q] = 1; if (voll[q] < voll[c]) voll[q] = voll[c]; nach[q] = c; rein(q); continue; }
      const g = (voll[c] - voll[q]) / Math.hypot(dx, dy);
      if (g > steil) { steil = g; nach[c] = q; }
    }
  }
  return { nach, folge, voll };
}

export function zufluss(raster, eigene, nachbarn = []) {
  const { n, zelle, x0, y1, h } = raster; const { nach, folge } = abfluss(h, n);
  const mitte = (c) => [x0 + ((c % n) + 0.5) * zelle, y1 - (((c / n) | 0) + 0.5) * zelle];
  const eigen = new Uint8Array(n * n); const [bx0, by0, bx1, by1] = ausdehnung(eigene);
  for (let c = 0; c < n * n; c++) { const [x, y] = mitte(c); if (x >= bx0 && x <= bx1 && y >= by0 && y <= by1 && drin(eigene, x, y)) eigen[c] = 1; }
  const gebiet = Uint8Array.from(eigen); let randBeruehrt = false;
  for (const c of folge) { if (!gebiet[c] && nach[c] >= 0 && gebiet[nach[c]]) gebiet[c] = 1; }
  // Fläche je Zelle talwärts aufsummieren, ohne den Weg durch das eigene Grundstück mitzuzählen
  const summe = new Float64Array(n * n); const eintritte = new Map(); let aussen = 0;
  for (let k = folge.length - 1; k >= 0; k--) {
    const c = folge[k]; if (!gebiet[c] || eigen[c]) continue;
    const x = c % n; const y = (c / n) | 0; if (!x || !y || x === n - 1 || y === n - 1) randBeruehrt = true;
    summe[c] += zelle * zelle; aussen += zelle * zelle;
    const z = nach[c];
    if (eigen[z]) {
      const [mx, my] = mitte(c); const f = nachbarn.find((q) => drin([q], mx, my));
      const e = eintritte.get(f || null) || { m2: 0, groesste: 0 }; eintritte.set(f || null, e);
      e.m2 += summe[c];
      // Stelle mit dem größten Zulauf merken: dort sitzt im Bericht der Pfeil
      if (summe[c] > e.groesste) { e.groesste = summe[c]; e.von = [mx, my]; e.nach = mitte(z); }
    } else summe[z] += summe[c];
  }
  let zellenEigen = 0; for (const e of eigen) zellenEigen += e;
  const ueber = [...eintritte].map(([f, { m2, von, nach: ziel }]) => ({ nummer: f?.nummer || '', lage: f?.lage || '', strasse: !!f && istStrasse(f), ringe: f?.ringe || [], m2, von, nach: ziel })).sort((p, q) => q.m2 - p.m2);
  return { ...raster, gebiet, eigen, eigenM2: zellenEigen * zelle * zelle, aussenM2: aussen, randBeruehrt, ueber };
}

// Reicht das Gebiet über den feinen Ausschnitt hinaus, wird einmal größer und gröber gerechnet.
export async function einzugsgebiet(g, { holen = fetch, decodeWebp, basis }) {
  const [x0, y0, x1, y1] = ausdehnung(g.eigene); const mitte = [(x0 + x1) / 2, (y0 + y1) / 2];
  if (Math.max(x1 - x0, y1 - y0) > 500) return null;
  const rechne = async (s) => zufluss(await hoehenRaster(mitte, s, { holen, decodeWebp, basis }), g.eigene, g.nachbarn);
  const fein = await rechne(STUFEN[0]);
  if (!fein.randBeruehrt) return fein;
  const grob = await rechne(STUFEN[1]).catch(() => null);
  // Das grobe Ergebnis nur nehmen, wenn das Grundstück darin noch aus mehreren Zellen besteht
  return grob && grob.eigenM2 >= 4 * 64 ? { ...grob, ueber: fein.ueber, ueberTeilweise: true, nah: fein } : fein;
}
