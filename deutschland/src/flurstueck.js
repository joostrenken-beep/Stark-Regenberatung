// Flurstücksgrenzen aus den offenen ALKIS-Diensten der Länder (WFS).
import proj4 from './projektion.js';

const AVE = 'ave:Flurstueck';
// ungetestet: Der Dienst war aus der Entwicklungsumgebung nicht erreichbar, Adresse nach öffentlichen Verzeichnissen.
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
  'Nordrhein-Westfalen': { ungetestet: true, url: 'https://www.wfs.nrw.de/geobasis/wfs_nw_alkis_vereinfacht', typ: AVE, quelle: 'Geobasis NRW' },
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
  const url = `${k.url}?${new URLSearchParams({ SERVICE: 'WFS', VERSION: '2.0.0', REQUEST: 'GetFeature', TYPENAMES: k.typ, SRSNAME: crs,
    BBOX: `${[x - h, y - h, x + h, y + h].map((v) => v.toFixed(1)).join()},${crs}`, COUNT: '500' })}`;
  const r = await holen(url, { signal: AbortSignal.timeout(12000) });
  if (!r.ok) throw new Error(`Katasterdienst ${ort.land}: ${r.status}`);
  const alle = leseGml(await r.text(), epsg);
  const wahl = waehle(alle, punkt, ort.strasse || '', ort.nr || '');
  if (!wahl) return null;
  return { ...wahl, nachbarn: alle.filter((f) => !wahl.eigene.includes(f)), quelle: quelle(ort.land) };
}

export const drin = (flurstuecke, x, y) => flurstuecke.some((f) => enthaelt(f.ringe, x, y));
export function ausdehnung(flurstuecke) {
  const p = flurstuecke.flatMap((f) => f.ringe.flat());
  return [Math.min(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[0])), Math.max(...p.map((q) => q[1]))];
}
export const geojson = (g) => ({ type: 'FeatureCollection', features: g.eigene.map((f) => ({ type: 'Feature', properties: { nummer: f.nummer },
  geometry: { type: 'MultiLineString', coordinates: f.ringe.map((r) => r.map((p) => proj4('EPSG:25832', 'EPSG:4326', p))) } })) });
