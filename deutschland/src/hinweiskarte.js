// Zugriff auf die amtliche Hinweiskarte Starkregengefahren (BKG). Es wird nichts neu berechnet:
// Der Dienst liefert ein eingefärbtes Bild, dessen Legendenfarben hier in Tiefenklassen übersetzt werden.
import { decode } from 'fast-png';
import proj4 from './projektion.js';
import { ausdehnung, drin } from './flurstueck.js';


export const WMS = 'https://sgx.geodatenzentrum.de/wms_starkregen';
export const WMS_BASIS = 'https://sgx.geodatenzentrum.de/wms_basemapde';
export const LAYER = { agw: 'tiefe_agw', extrem: 'tiefe_extrem' };
export const SZENARIEN = [
  { id: 'agw', name: 'Außergewöhnliches Ereignis', info: 'statistisch etwa einmal in 100 Jahren' },
  { id: 'extrem', name: 'Extremes Ereignis', info: '100 mm Regen in einer Stunde (NRW: 90 mm)' },
];

// Legende: Farbe -> Klasse. Stufe 0 = unter 10 cm (in der Karte nicht eingefärbt).
export const KLASSEN = [
  { stufe: 0, text: 'unter 10 cm', rgb: null, abCm: 0 },
  { stufe: 1, text: '10 bis 30 cm', abCm: 10, rgb: [204, 236, 255] },
  { stufe: 2, text: '30 bis 50 cm', abCm: 30, rgb: [153, 204, 255] },
  { stufe: 3, text: '50 cm bis 1 m', abCm: 50, rgb: [110, 153, 255] },
  { stufe: 4, text: '1 bis 2 m', abCm: 100, rgb: [61, 102, 255] },
  { stufe: 5, text: '2 bis 4 m', abCm: 200, rgb: [0, 51, 204] },
  { stufe: 6, text: 'über 4 m', abCm: 400, rgb: [8, 48, 107] },
];
const FARBEN = new Map(KLASSEN.filter((k) => k.rgb).map((k) => [k.rgb.join(), k.stufe]));

// Länder, für die die Karte laut BKG-Dokumentation (25.09.2026) Daten enthält.
// Saarland ist gesperrt: Der Dienst hat dort nur das 100-jährliche Szenario, das extreme fehlt (Stand 28.12.2026).
// Wichtig: Wo Daten fehlen, ist das Bild leer und sähe wie „trocken“ aus. Deshalb diese feste Liste.
export const LAENDER = new Set(['Berlin', 'Brandenburg', 'Bremen', 'Hamburg', 'Hessen', 'Mecklenburg-Vorpommern',
  'Niedersachsen', 'Nordrhein-Westfalen', 'Rheinland-Pfalz', 'Sachsen', 'Sachsen-Anhalt',
  'Schleswig-Holstein', 'Thüringen']);

export const RADIEN = [5, 15, 50];
export const AUSSCHNITT = 120; // Kantenlänge in m, 1 Bildpunkt = 1 m
// Ausschnitt so groß, dass das ganze Grundstück darauf passt (höchstens 400 m)
export function kanteFuer(lon, lat, eigene) {
  if (!eigene) return AUSSCHNITT;
  const [x, y] = proj4('EPSG:4326', 'EPSG:25832', [lon, lat]); const [a, b, c, d] = ausdehnung(eigene);
  return Math.min(400, Math.max(AUSSCHNITT, 2 * Math.ceil(Math.max(x - a, c - x, y - b, d - y) + 12)));
}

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

// Der Dienst lässt einzelne Anfragen gelegentlich hängen, eine zweite Anfrage kommt dann meist sofort durch.
// Deshalb startet nach kurzer Zeit ein weiterer Versuch, ohne den ersten aufzugeben. Die erste gute Antwort zählt.
export async function ladeBild(url, holen = fetch, { abstand = 2500, versuche = 7, grenze = 6000 } = {}) {
  const abbrueche = []; let grund = '';
  const versuch = async () => {
    const ab = new AbortController(); const uhr = setTimeout(() => ab.abort(), grenze); abbrueche.push(() => { clearTimeout(uhr); ab.abort(); });
    const r = await holen(url, { signal: ab.signal });
    clearTimeout(uhr); // Die Grenze gilt bis zur Antwort, der Download darf auf langsamen Leitungen länger dauern
    // WMS-Fehler kommen teils mit Status 200 als XML
    if (!r.ok || !(r.headers.get('content-type') || '').startsWith('image/png')) throw new Error(r.status);
    return new Uint8Array(await r.arrayBuffer());
  };
  const laufend = [];
  try {
    for (let i = 0; i < versuche; i++) {
      const v = versuch(); v.catch((e) => { grund = e.name === 'Error' ? e.message : e.name; }); laufend.push(v);
      let uhr; const pause = new Promise((f) => { uhr = setTimeout(f, abstand); });
      // Bei einem Fehler nur kurz warten, bei Stille den vollen Abstand
      const bild = await Promise.race([Promise.any(laufend).catch(() => new Promise((f) => setTimeout(f, Math.min(abstand, 400 * (i + 1))))), pause]);
      clearTimeout(uhr);
      if (bild) return bild;
    }
    return await Promise.any(laufend);
  } catch { throw new Error(`Kartendienst antwortet nicht (${grund})`); } finally { abbrueche.forEach((f) => f()); }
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

// Eine Tiefe zählt erst, wenn sie zusammen auf mindestens 10 m² vorkommt (bei Bereichen unter 100 m² auf 10 % der Fläche).
// Sonst bestimmt ein einzelner Bildpunkt den Bericht. Kleinere, tiefere Flecken bleiben als `spitze` erhalten und werden genannt.
export const MINDESTFLAECHE = 10;
export function klasseAusFlaeche(anzahl, m2JeBildpunkt = 1) {
  const gesamt = anzahl.reduce((a, b) => a + b, 0) * m2JeBildpunkt; const schwelle = Math.min(MINDESTFLAECHE, gesamt / 10);
  const ab = anzahl.map((_, s) => anzahl.slice(s).reduce((a, b) => a + b, 0) * m2JeBildpunkt); // Fläche ab dieser Klasse
  let stufe = 0; let hoechste = 0;
  for (let s = 1; s < anzahl.length; s++) { if (ab[s] > 0) hoechste = s; if (ab[s] > 0 && ab[s] >= schwelle) stufe = s; }
  return { stufe, text: KLASSEN[stufe].text, m2: stufe ? ab[stufe] : 0,
    spitze: hoechste > stufe ? { stufe: hoechste, text: KLASSEN[hoechste].text, m2: ab[stufe + 1] } : null };
}

export function auswerten({ width, height, stufen }, meterProPixel = 1) {
  const cx = width / 2; const cy = height / 2;
  return RADIEN.map((radius) => {
    const anzahl = KLASSEN.map(() => 0);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) * meterProPixel <= radius) anzahl[stufen[y * width + x]]++;
    }
    return { radius, ...klasseAusFlaeche(anzahl, meterProPixel ** 2) };
  });
}

// Bildpunkte der höchsten Klasse (bis `hoechsteStufe`) im Bereich, gleichmäßig ausgedünnt. Höchstens 4 je Szenario,
// damit der Kartendienst nicht unnötig belastet wird.
export function tiefstePunkte({ width, height, stufen }, innen, hoechstens = 4, hoechsteStufe = Infinity) {
  let max = 1; let punkte = [];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (!innen(x, y)) continue;
    const s = stufen[y * width + x];
    if (s > hoechsteStufe) continue;
    if (s > max) { max = s; punkte = []; }
    if (s === max) punkte.push([x, y]);
  }
  const schritt = Math.max(1, punkte.length / hoechstens);
  return Array.from({ length: Math.min(hoechstens, punkte.length) }, (_, i) => punkte[Math.floor(i * schritt)]);
}

// Tiefe in cm an einem Bildpunkt; null = keine Angabe (der Dienst meldet dann -9999)
async function tiefeCm(wms, layer, box, kante, [i, j], holen) {
  const r = await holen(`${kartenUrl(wms, layer, box, kante).replace('GetMap', 'GetFeatureInfo')}&${new URLSearchParams({
    QUERY_LAYERS: layer, I: i, J: j, INFO_FORMAT: 'application/json', FEATURE_COUNT: 20 })}`, { signal: AbortSignal.timeout(4000) });
  // An Landesgrenzen und Randkacheln antworten mehrere Länder, die nicht zuständigen mit 0 oder -9999.
  const werte = r.ok ? (await r.json()).features.map((f) => f.properties?.Tiefe).filter((v) => Number.isFinite(v) && v >= 0) : [];
  return werte.length ? Math.max(...werte) : null;
}

export async function standortDaten(lon, lat, { holen = fetch, wms = WMS, eigene = null } = {}) {
  const kante = kanteFuer(lon, lat, eigene); const box = bbox(lon, lat, kante);
  // Gewertet wird das Grundstück, wenn seine Grenzen bekannt sind, sonst der Umkreis von 15 m.
  const maske = eigene && Uint8Array.from({ length: kante * kante }, (_, c) => +drin(eigene, box[0] + (c % kante) + 0.5, box[3] - ((c / kante) | 0) - 0.5));
  const innen = maske ? (x, y) => maske[y * kante + x] : (x, y) => Math.hypot(x + 0.5 - kante / 2, y + 0.5 - kante / 2) <= 15;
  const roh = await Promise.all(SZENARIEN.map(async (s) => {
    const png = await ladeBild(kartenUrl(wms, LAYER[s.id], box, kante), holen);
    const raster = stufenRaster(png); const anzahl = KLASSEN.map(() => 0);
    raster.stufen.forEach((k, c) => { if (innen(c % kante, (c / kante) | 0)) anzahl[k]++; });
    return { s, png, raster, bereich: klasseAusFlaeche(anzahl) };
  }));
  // Beide Szenarien an denselben Punkten abfragen, damit die Werte vergleichbar sind
  const punkte = [...new Map(roh.flatMap((r) => tiefstePunkte(r.raster, innen, 4, r.bereich.stufe)).map((p) => [p.join(), p])).values()];
  return Promise.all(roh.map(async ({ s, png, raster, bereich }) => {
    const { stufe } = bereich;
    // Zentimeterwerte sind eine Ergänzung: Fällt die Punktabfrage aus, bleibt der Bericht bei den Klassen.
    const werte = stufe ? await Promise.all(punkte.map((p) => tiefeCm(wms, LAYER[s.id], box, kante, p, holen).catch(() => tiefeCm(wms, LAYER[s.id], box, kante, p, holen)).catch(() => null))) : [];
    // Nur Werte übernehmen, die zur Farbe der Karte passen (Bildpunkte liegen teils auf Zellgrenzen)
    const cm = werte.filter((v) => v !== null && v >= KLASSEN[stufe].abCm && v <= (KLASSEN[stufe + 1]?.abCm ?? Infinity));
    return { ...s, png, kante, umkreise: auswerten(raster), bereich, cmMax: cm.length ? Math.max(...cm) : null };
  }));
}
