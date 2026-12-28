// Zugriff auf die amtliche Hinweiskarte Starkregengefahren (BKG). Es wird nichts neu berechnet:
// Der Dienst liefert ein eingefärbtes Bild, dessen Legendenfarben hier in Tiefenklassen übersetzt werden.
import { decode } from 'fast-png';
import proj4 from 'proj4';

proj4.defs('EPSG:25832', '+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs');

export const WMS = 'https://sgx.geodatenzentrum.de/wms_starkregen';
export const WMS_BASIS = 'https://sgx.geodatenzentrum.de/wms_basemapde';
export const LAYER = { agw: 'tiefe_agw', extrem: 'tiefe_extrem' };
export const SZENARIEN = [
  { id: 'agw', name: 'Außergewöhnliches Ereignis', info: 'statistisch etwa einmal in 100 Jahren' },
  { id: 'extrem', name: 'Extremes Ereignis', info: '100 mm Regen in einer Stunde (NRW: 90 mm)' },
];

// Legende: Farbe -> Klasse. Stufe 0 = unter 10 cm (in der Karte nicht eingefärbt).
export const KLASSEN = [
  { stufe: 0, text: 'unter 10 cm', rgb: null },
  { stufe: 1, text: '10 bis 30 cm', rgb: [204, 236, 255] },
  { stufe: 2, text: '30 bis 50 cm', rgb: [153, 204, 255] },
  { stufe: 3, text: '50 cm bis 1 m', rgb: [110, 153, 255] },
  { stufe: 4, text: '1 bis 2 m', rgb: [61, 102, 255] },
  { stufe: 5, text: '2 bis 4 m', rgb: [0, 51, 204] },
  { stufe: 6, text: 'über 4 m', rgb: [8, 48, 107] },
];
const FARBEN = new Map(KLASSEN.filter((k) => k.rgb).map((k) => [k.rgb.join(), k.stufe]));

// Länder, für die die Karte laut BKG-Dokumentation (25.09.2026) Daten enthält.
// Saarland steht dort zwar in der Liste, andere Anbieter melden aber fehlende Daten: bis zur Prüfung gesperrt.
export const LAENDER = new Set(['Berlin', 'Brandenburg', 'Bremen', 'Hamburg', 'Hessen', 'Mecklenburg-Vorpommern',
  'Niedersachsen', 'Nordrhein-Westfalen', 'Rheinland-Pfalz', 'Sachsen', 'Sachsen-Anhalt',
  'Schleswig-Holstein', 'Thüringen']);

export const RADIEN = [5, 15, 50];
export const AUSSCHNITT = 120; // Kantenlänge in m, 1 Bildpunkt = 1 m

export function bbox(lon, lat, kante = AUSSCHNITT) {
  const [x, y] = proj4('EPSG:4326', 'EPSG:25832', [lon, lat]);
  const h = kante / 2;
  return [x - h, y - h, x + h, y + h];
}

export function kartenUrl(basis, layer, box, px, transparent = true) {
  return `${basis}?${new URLSearchParams({
    SERVICE: 'WMS', VERSION: '1.3.0', REQUEST: 'GetMap', LAYERS: layer, STYLES: '', CRS: 'EPSG:25832',
    BBOX: box.map((v) => v.toFixed(2)).join(), WIDTH: px, HEIGHT: px, FORMAT: 'image/png',
    TRANSPARENT: transparent ? 'TRUE' : 'FALSE',
  })}`;
}

export async function ladeBild(url, holen = fetch) {
  for (let versuch = 0; ; versuch++) {
    const r = await holen(url);
    // WMS-Fehler kommen teils mit Status 200 als XML
    if (r.ok && (r.headers.get('content-type') || '').startsWith('image/png')) return new Uint8Array(await r.arrayBuffer());
    if (versuch === 2) throw new Error(`Kartendienst antwortet nicht (${r.status})`);
    await new Promise((f) => setTimeout(f, 400 * (versuch + 1)));
  }
}

// PNG -> Raster der Stufen. Unbekannte Farben führen zum Abbruch statt zu einer zu niedrigen Angabe.
export function stufenRaster(png) {
  const bild = decode(png);
  const { width, height, data, channels, palette, depth } = bild;
  const out = new Uint8Array(width * height);
  if (!palette && depth !== 8) throw new Error('Unerwartetes Bildformat des Kartendienstes');
  for (let i = 0; i < out.length; i++) {
    let p;
    if (palette) {
      const bits = depth; const zeile = Math.ceil((width * bits) / 8);
      const x = i % width; const y = (i / width) | 0;
      const byte = data.length === out.length ? data[i] : (data[y * zeile + ((x * bits) >> 3)] >> (8 - bits - ((x * bits) % 8))) & ((1 << bits) - 1);
      p = [...palette[byte]];
      if (bild.transparency && p.length < 4) p.push(bild.transparency[byte] ?? 255);
    } else {
      const o = i * channels;
      if (channels < 3) p = [data[o], data[o], data[o], channels === 2 ? data[o + 1] : 255];
      else p = [data[o], data[o + 1], data[o + 2], channels === 4 ? data[o + 3] : 255];
    }
    if ((p[3] ?? 255) === 0) continue;
    const stufe = FARBEN.get(`${p[0]},${p[1]},${p[2]}`);
    if (stufe === undefined) throw new Error('Unbekannte Farbe in der Hinweiskarte');
    out[i] = stufe;
  }
  return { width, height, stufen: out };
}

export function auswerten({ width, height, stufen }, meterProPixel = 1) {
  const cx = width / 2; const cy = height / 2;
  return RADIEN.map((radius) => {
    let hoechste = 0; let nass = 0; let n = 0;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) * meterProPixel > radius) continue;
      const s = stufen[y * width + x];
      n++; if (s) nass++; if (s > hoechste) hoechste = s;
    }
    return { radius, stufe: hoechste, text: KLASSEN[hoechste].text, anteilNass: n ? nass / n : 0 };
  });
}

export async function standortDaten(lon, lat, { holen = fetch, wms = WMS } = {}) {
  const box = bbox(lon, lat);
  return Promise.all(SZENARIEN.map(async (s) => {
    const png = await ladeBild(kartenUrl(wms, LAYER[s.id], box, AUSSCHNITT), holen);
    return { ...s, png, umkreise: auswerten(stufenRaster(png)) };
  }));
}
