// Kartenanzeige, wird getrennt geladen: Fällt sie aus, laufen Suche und Bericht trotzdem.
import { Map as Karte, Marker, NavigationControl, addProtocol, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { LAYER, WMS, ladeBild } from '../src/hinweiskarte.js';

setWorkerUrl(workerUrl);
const LEER = { type: 'FeatureCollection', features: [] };
const kachel = (l) => `tiefe://${WMS}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=${l}&STYLES=&CRS=EPSG:3857&BBOX={bbox-epsg-3857}&WIDTH=512&HEIGHT=512&FORMAT=image/png&TRANSPARENT=TRUE`; // große Kacheln: weniger Anfragen, weniger Lücken
const raster = (tiles, attribution, tileSize = 256) => ({ type: 'raster', tiles: [tiles], tileSize, attribution });
export const AB_ZOOM = 16; // ab hier sind einzelne Grundstücke groß genug zum Antippen
export async function starteKarte(szenario, gewaehlt, zustand) {
  let offen = 0; let fehlt = false; const melde = () => zustand(offen, fehlt);
  // Eine fehlende Kachel sähe aus wie „trocken“: mehrfach versuchen und sonst deutlich darauf hinweisen
  addProtocol('tiefe', async ({ url }, ab) => {
    const holen = (u, o) => (ab.signal.aborted ? Promise.reject(new Error('abgebrochen')) : fetch(u, o));
    offen++; melde();
    try { return { data: (await ladeBild(url.slice(8), holen, { abstand: 1500, versuche: 9, grenze: 5000 })).buffer }; } catch (e) { if (!ab.signal.aborted) fehlt = true; throw e; } finally { offen--; melde(); }
  });
  const karte = new Karte({ container: 'karte', center: [10.3, 51.2], zoom: 5, maxZoom: 19, attributionControl: { compact: true }, style: { version: 8,
    sources: { basis: { ...raster('https://sgx.geodatenzentrum.de/wmts_basemapde/tile/1.0.0/de_basemapde_web_raster_farbe/default/GLOBAL_WEBMERCATOR/{z}/{y}/{x}.png', '© basemap.de / BKG'), maxzoom: 18 },
      agw: { ...raster(kachel(LAYER.agw), 'Hinweiskarte Starkregengefahren © BKG dl-de/by-2-0', 512), minzoom: 12 }, extrem: { ...raster(kachel(LAYER.extrem), 'Hinweiskarte Starkregengefahren © BKG dl-de/by-2-0', 512), minzoom: 12 },
      nachbarn: { type: 'geojson', data: LEER }, grenze: { type: 'geojson', data: LEER } },
    layers: [{ id: 'basis', type: 'raster', source: 'basis' }, ...['agw', 'extrem'].map((id) => ({ id, type: 'raster', source: id, minzoom: 13,
      layout: { visibility: id === szenario() ? 'visible' : 'none' }, paint: { 'raster-opacity': 0.75, 'raster-resampling': 'nearest' } })),
    { id: 'nachbarn', type: 'line', source: 'nachbarn', minzoom: 15, paint: { 'line-color': '#4d565f', 'line-width': 1 } },
    { id: 'grenze', type: 'line', source: 'grenze', paint: { 'line-color': '#d81e1e', 'line-width': 3 } }] } });
  const bereit = new Promise((f) => { karte.once('style.load', f); });
  karte.addControl(new NavigationControl(), 'top-right');
  let marke;
  const setze = (o) => { marke?.remove(); marke = o && new Marker({ color: '#c62828' }).setLngLat([o.lon, o.lat]).addTo(karte); };
  await bereit;
  karte.on('click', (e) => gewaehlt({ lon: e.lngLat.lng, lat: e.lngLat.lat, nah: karte.getZoom() >= AB_ZOOM }));
  return {
    szenario: (aktiv) => ['agw', 'extrem'].forEach((id) => karte.setLayoutProperty(id, 'visibility', id === aktiv ? 'visible' : 'none')),
    grenze: (d, nachbarn) => { karte.getSource('grenze').setData(d || LEER); karte.getSource('nachbarn').setData(nachbarn || LEER); },
    marke: setze,
    ort: (o) => { setze(o); karte.jumpTo({ center: [o.lon, o.lat], zoom: 17.5 }); },
  };
}
