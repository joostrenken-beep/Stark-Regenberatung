// Sammelt alle Angaben für den Bericht. Läuft im Browser des Kunden, die Dienste erlauben den direkten Abruf (CORS).
import { berichtPdf, gebietAusschnitt } from './bericht.js';
import { einzugsgebiet } from './einzugsgebiet.js';
import { grundstueck } from './flurstueck.js';
import { WMS_BASIS, bbox, kanteFuer, kartenUrl, ladeBild, standortDaten } from './hinweiskarte.js';

const basisKarte = (box, px) => ladeBild(kartenUrl(WMS_BASIS, 'de_basemapde_web_raster_farbe', box, px, false)).catch(() => null);

// Grundstück und Zufluss sind Ergänzungen: Fällt ein Landesdienst aus, sagt der Bericht das und zeigt den Rest.
export async function berichtDaten(ort, decodeWebp) {
  const g = await grundstueck(ort).catch((e) => { console.error(e); return null; });
  const box = bbox(ort.lon, ort.lat, kanteFuer(ort.lon, ort.lat, g?.eigene));
  const [basisPng, szenarien, zufluss] = await Promise.all([
    basisKarte(box, 900),
    standortDaten(ort.lon, ort.lat, { eigene: g?.eigene }),
    g ? einzugsgebiet(g, { decodeWebp }).catch((e) => { console.error(e); return null; }) : null,
  ]);
  const ausschnitt = zufluss && gebietAusschnitt(zufluss);
  const zuflussBasis = ausschnitt && await basisKarte(ausschnitt.box, 1100);
  return { ...ort, szenarien, box, grundstueck: g, zufluss, ausschnitt, basisPng, zuflussBasis };
}

export const erstelleBericht = async (ort, muster, decodeWebp) => berichtPdf({ ...await berichtDaten(ort, decodeWebp), muster });
