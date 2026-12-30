// Flurstücksgrenzen aus den offenen ALKIS-Diensten der Länder (WFS).
import proj4 from './projektion.js';

const AVE = 'ave:Flurstueck';
// ungetestet: Der Dienst weist Rechenzentren ab, Adresse nach öffentlichen Verzeichnissen. Ob er dem Browser
// eines Kunden antwortet, ist noch zu prüfen. Kurze Zeitgrenze, damit der Bericht nicht unnötig wartet.
export const KATASTER = {
  Niedersachsen: { url: 'https://opendata.lgln.niedersachsen.de/doorman/noauth/alkis_wfs_einfach', typ: AVE, quelle: '© LGLN ({jahr}), CC BY 4.0' },
  Bremen: { url: 'https://opendata.lgln.niedersachsen.de/doorman/noauth/alkishb_wfs_sf', typ: 'adv:AX_Flurstueck', quelle: 'GeoBremen ({jahr}), CC BY 4.0' },
  Berlin: { url: 'https://gdi.berlin.de/services/wfs/alkis_flurstuecke', typ: 'alkis_flurstuecke:flurstuecke', quelle: 'Geoportal Berlin / ALKIS, dl-de/zero-2-0' },
  Brandenburg: { url: 'https://isk.geobasis-bb.de/ows/alkis_vereinf_wfs', typ: AVE, quelle: '© GeoBasis-DE/LGB, dl-de/by-2-0' },
  Hessen: { url: 'https://www.gds.hessen.de/wfs2/aaa-suite/cgi-bin/alkis/vereinf/wfs', typ: AVE, quelle: 'Hessische Verwaltung für Bodenmanagement und Geoinformation' },
  'Mecklenburg-Vorpommern': { url: 'https://www.geodaten-mv.de/dienste/alkis_wfs_einfach', typ: AVE, epsg: 25833, quelle: '© GeoBasis-DE/M-V {jahr}' },
  'Rheinland-Pfalz': { url: 'https://geo5.service24.rlp.de/wfs/alkis_rp.fcgi', typ: AVE, quelle: '© GeoBasis-DE / LVermGeoRP ({jahr}), dl-de/by-2-0, www.lvermgeo.rlp.de' },
  Sachsen: { url: 'https://geodienste.sachsen.de/aaa/public_alkis/vereinf/wfs', typ: AVE, quelle: 'Landesamt für Geobasisinformation Sachsen (GeoSN)' },
  'Thüringen': { url: 'https://www.geoproxy.geoportal-th.de/geoproxy/services/adv_alkis_wfs', typ: AVE, quelle: '© GDI-Th, CC BY 4.0' },
  // Der WFS von NRW weist Rechenzentren ab, die neuere OGC-API antwortet.
  'Nordrhein-Westfalen': { ogc: 'https://ogc-api.nrw.de/lika/v1/collections/flurstueck/items', quelle: 'Geobasis NRW, dl-de/zero-2-0' },
  Hamburg: { ungetestet: true, url: 'https://geodienste.hamburg.de/WFS_HH_ALKIS_vereinfacht', typ: AVE, quelle: 'Freie und Hansestadt Hamburg, Landesbetrieb Geoinformation und Vermessung' },
  'Schleswig-Holstein': { ungetestet: true, url: 'https://service.gdi-sh.de/WFS_SH_ALKIS_vereinf_OpenGBD', typ: AVE, quelle: '© GeoBasis-DE/LVermGeo SH' },
  'Sachsen-Anhalt': { ungetestet: true, url: 'https://www.geodatenportal.sachsen-anhalt.de/wss/service/ST_LVermGeo_ALKIS_WFS_OpenData/guest', typ: AVE, quelle: '© GeoBasis-DE / LVermGeo ST' },
};
export const quelle = (land) => KATASTER[land].quelle.replace('{jahr}', new Date().getFullYear());

const tag = (t, namen) => { for (const n of namen) { const m = t.match(new RegExp(`<(?:\\w+:)?${n}(?:\\s[^>]*)?>([^<]+)<`)); if (m) return m[1].trim(); } return ''; };

// Liest Flurstücke aus GML. Ringe: erster Ring je Polygon außen, weitere sind Löcher (Even-Odd-Regel).
export function leseGml(xml, epsg = 25832) {
  const teile = xml.split(/<(?:wfs:|gml:)?(?:member|featureMember)[\s>]/).slice(1);
  return teile.map((t) => {
    const ringe = [...t.matchAll(/<gml:LinearRing[^>]*>([\s\S]*?)<\/gml:LinearRing>|<gml:Ring[^>]*>([\s\S]*?)<\/gml:Ring>/g)].map((m) => {
      const pts = [];
      for (const p of (m[1] || m[2]).matchAll(/<gml:pos(?:List)?[^>]*>([^<]+)</g)) {
        const z = p[1].trim().split(/\s+/).map(Number);
        for (let i = 0; i + 1 < z.length; i += 2) pts.push(epsg === 25832 ? [z[i], z[i + 1]] : proj4(`EPSG:${epsg}`, 'EPSG:25832', [z[i], z[i + 1]]));
      }
      return pts;
    }).filter((r) => r.length > 3 && r.every((p) => p.every(Number.isFinite)));
    const zaehler = tag(t, ['flstnrzae', 'zae', 'zaehler']); const nenner = tag(t, ['flstnrnen', 'nen', 'nenner']);
    return { nummer: tag(t, ['flurstnr']) || (nenner ? `${zaehler}/${nenner}` : zaehler), gemarkung: tag(t, ['gemarkung', 'namgmk']), lage: tag(t, ['lagebeztxt']),
      nutzung: tag(t, ['tntxt']), flaeche: Number(tag(t, ['flaeche', 'afl', 'amtlicheFlaeche'])) || null, ringe };
  }).filter((f) => f.ringe.length);
}

// Gleiche Felder als GeoJSON (OGC API Features), Koordinaten in EPSG:25832
export function leseGeojson({ features = [] }) {
  return features.map(({ properties: p, geometry: g }) => {
    const polygone = g?.type === 'MultiPolygon' ? g.coordinates : g?.type === 'Polygon' ? [g.coordinates] : [];
    return { nummer: p.flstnrnen ? `${p.flstnrzae}/${p.flstnrnen}` : p.flstnrzae || '', gemarkung: p.gemarkung || '', lage: p.lagebeztxt || '',
      nutzung: p.tntxt || '', flaeche: Number(p.flaeche) || null, ringe: polygone.flat().map((ring) => ring.map(([x, y]) => [x, y])) };
  }).filter((f) => f.ringe.length);
}

export function enthaelt(ringe, x, y) {
  let innen = false;
  for (const r of ringe) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const [xi, yi] = r[i]; const [xj, yj] = r[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) innen = !innen;
  }
  return innen;
}

const normal = (s) => s.toLowerCase().replace(/ß/g, 'ss').replace(/str(\.|asse)?(?=[\s\d,]|$)/g, 'str').replace(/[^a-z0-9äöü]/g, '');
// "Sodenstraße 3, 5, 7" oder "Am Markt 21; Domshof 1" gegen Straße und Hausnummer
export function lagePasst(lage, strasse, nr) {
  let aktuell = '';
  for (const teil of lage.split(/[;,]/)) {
    const m = teil.trim().match(/^(.*?)\s*(\d+\s*[a-zA-Z]?)$/);
    if (!m) { aktuell = ''; continue; }
    if (m[1]) aktuell = normal(m[1]);
    if (aktuell === normal(strasse) && normal(m[2]) === normal(nr)) return true;
  }
  return false;
}
export const istStrasse = (f) => /^(stra(ß|ss)enverkehr|weg|platz)\b/i.test(f.nutzung);

function kurzeLage(lage) {
  const teile = lage.split(/\s*[;,]\s*/).filter((t) => t && !/^ohne lage/i.test(t));
  return teile.slice(0, 3).join(', ') + (teile.length > 3 ? ' und weitere' : '');
}
// Auf der Karte gewähltes Grundstück: Adresse aus dem Kataster, wenn es eine Hausnummer nennt, sonst die nächste Adresse
export function ortName(ort, g) {
  const lage = ort.punkt && g ? kurzeLage(g.eigene[0].lage) : '';
  return /\d/.test(lage) ? `${lage}, ${ort.plzOrt}` : ort.adresse;
}
// Größere Flächen passen nicht in den ausgewerteten Kartenausschnitt
export const zuGross = (g) => { const [a, b, c, d] = ausdehnung(g.eigene); return Math.max(c - a, d - b) > 370; };
// Bezeichnung einer Nachbarfläche für Leser ohne Katasterkenntnis: Adresse statt Flurstücksnummer
export function nachbarName({ lage = '', strasse = false, ringe = [] }) {
  const kurz = kurzeLage(lage);
  if (strasse) return kurz ? `Straße oder Weg: ${kurz}` : 'Straße oder Weg';
  if (/\d/.test(kurz)) return `Nachbargrundstück ${kurz}`;
  if (kurz) return `Fläche ohne Hausnummer (${kurz})`;
  return ringe.length ? 'Nachbargrundstück' : 'Angrenzende Fläche';
}
const RICHTUNG = ['Osten', 'Nordosten', 'Norden', 'Nordwesten', 'Westen', 'Südwesten', 'Süden', 'Südosten'];
export const himmelsrichtung = ([x, y], [mx, my]) => RICHTUNG[(Math.round(Math.atan2(y - my, x - mx) / (Math.PI / 4)) + 8) % 8];

// Sucht das Grundstück: zuerst über die Anschrift im Kataster, sonst über den Adresspunkt.
export function waehle(alle, [x, y], strasse, nr) {
  const nah = (f) => f.ringe.some((r) => r.some((p) => Math.hypot(p[0] - x, p[1] - y) < 80)) || enthaelt(f.ringe, x, y);
  const perLage = alle.filter((f) => f.lage && nah(f) && lagePasst(f.lage, strasse, nr));
  if (perLage.length) return { eigene: perLage, art: 'anschrift' };
  const f = alle.find((k) => enthaelt(k.ringe, x, y));
  return f && !istStrasse(f) ? { eigene: [f], art: 'punkt' } : null;
}

export async function grundstueck(ort, { holen = fetch } = {}) {
  const k = KATASTER[ort.land];
  if (!k) return null;
  const punkt = proj4('EPSG:4326', 'EPSG:25832', [ort.lon, ort.lat]);
  const epsg = k.epsg || 25832; const crs = `urn:ogc:def:crs:EPSG::${epsg}`;
  const [x, y] = proj4('EPSG:4326', `EPSG:${epsg}`, [ort.lon, ort.lat]);
  const h = 100;
  const auswahl = (alle) => {
    const wahl = waehle(alle, punkt, ort.strasse || '', ort.nr || '');
    return wahl && { ...wahl, ...(ort.punkt && { art: 'karte' }), nachbarn: alle.filter((f) => !wahl.eigene.includes(f)), quelle: quelle(ort.land) };
  };
  if (k.ogc) {
    const ecken = [[x - h, y - h], [x + h, y - h], [x - h, y + h], [x + h, y + h]].map((p) => proj4('EPSG:25832', 'EPSG:4326', p));
    const lon = ecken.map((p) => p[0]); const lat = ecken.map((p) => p[1]);
    const r = await holen(`${k.ogc}?${new URLSearchParams({ f: 'json', limit: '500', crs: 'http://www.opengis.net/def/crs/EPSG/0/25832',
      bbox: [Math.min(...lon), Math.min(...lat), Math.max(...lon), Math.max(...lat)].map((v) => v.toFixed(6)).join() })}`, { signal: AbortSignal.timeout(12000) });
    if (!r.ok) throw new Error(`Katasterdienst ${ort.land}: ${r.status}`);
    return auswahl(leseGeojson(await r.json()));
  }
  const url = `${k.url}?${new URLSearchParams({ SERVICE: 'WFS', VERSION: '2.0.0', REQUEST: 'GetFeature', TYPENAMES: k.typ, SRSNAME: crs,
    BBOX: `${[x - h, y - h, x + h, y + h].map((v) => v.toFixed(1)).join()},${crs}`, COUNT: '500' })}`;
  const r = await holen(url, { signal: AbortSignal.timeout(k.ungetestet ? 6000 : 12000) });
  if (!r.ok) throw new Error(`Katasterdienst ${ort.land}: ${r.status}`);
  return auswahl(leseGml(await r.text(), epsg));
}

export const drin = (flurstuecke, x, y) => flurstuecke.some((f) => enthaelt(f.ringe, x, y));
export function ausdehnung(flurstuecke) {
  const p = flurstuecke.flatMap((f) => f.ringe.flat());
  return [Math.min(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1]))];
}
export const geojson = (flurstuecke) => ({ type: 'FeatureCollection', features: flurstuecke.map((f) => ({ type: 'Feature', properties: { nummer: f.nummer },
  geometry: { type: 'MultiLineString', coordinates: f.ringe.map((r) => r.map((p) => proj4('EPSG:25832', 'EPSG:4326', p))) } })) });
