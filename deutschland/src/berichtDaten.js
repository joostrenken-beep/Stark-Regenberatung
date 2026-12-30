// Sammelt alle Angaben für den Bericht. Läuft im Browser des Kunden, die Dienste erlauben den direkten Abruf (CORS).
import { berichtPdf, gebietAusschnitt, nahAusschnitt } from './bericht.js';
import { einzugsgebiet } from './einzugsgebiet.js';
import { ausdehnung, grundstueck, ortName } from './flurstueck.js';
import proj4 from './projektion.js';
import { WMS_BASIS, bbox, kanteFuer, kartenUrl, ladeBild, standortDaten } from './hinweiskarte.js';

const basisKarte = (box, px) => ladeBild(kartenUrl(WMS_BASIS, 'de_basemapde_web_raster_farbe', box, px, false)).catch(() => null);

// Grundstück und Zufluss sind Ergänzungen: Fällt ein Landesdienst aus, sagt der Bericht das und zeigt den Rest.
export async function berichtDaten(ort, decodeWebp) {
  const g = await grundstueck(ort).catch((e) => { console.error(e); return null; });
  // Auf der Karte gewählt: Mitte des Grundstücks nehmen, damit der Bericht nicht davon abhängt, wohin getippt wurde
  if (ort.punkt && g) {
    const [a, b, c, d] = ausdehnung(g.eigene); const [lon, lat] = proj4('EPSG:25832', 'EPSG:4326', [(a + c) / 2, (b + d) / 2]);
    ort = { ...ort, lon, lat, adresse: ortName(ort, g) };
  }
  const box = bbox(ort.lon, ort.lat, kanteFuer(ort.lon, ort.lat, g?.eigene));
  const [basisPng, szenarien, zufluss] = await Promise.all([
    basisKarte(box, 900),
    standortDaten(ort.lon, ort.lat, { eigene: g?.eigene }),
    g ? einzugsgebiet(g, { decodeWebp }).catch((e) => { console.error(e); return null; }) : null,
  ]);
  const ausschnitt = zufluss && gebietAusschnitt(zufluss);
  const nah = zufluss && nahAusschnitt(zufluss.nah || zufluss, g.eigene);
  const [zuflussBasis, nahBasis] = await Promise.all([ausschnitt, nah].map((a) => a && basisKarte(a.box, 1100)));
  return { ...ort, szenarien, box, grundstueck: g, zufluss, ausschnitt, nah, basisPng, zuflussBasis, nahBasis };
}

export const erstelleBericht = async (ort, muster, decodeWebp) => berichtPdf({ ...await berichtDaten(ort, decodeWebp), muster });
