// Kartenanzeige, wird getrennt geladen: Fällt sie aus, laufen Suche und Bericht trotzdem.
import { Map as Karte, Marker, NavigationControl, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { LAYER, WMS } from '../src/hinweiskarte.js';

setWorkerUrl(workerUrl);
const LEER = { type: 'FeatureCollection', features: [] };
const kachel = (l) => `${WMS}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=${l}&STYLES=&CRS=EPSG:3857&BBOX={bbox-epsg-3857}&WIDTH=256&HEIGHT=256&FORMAT=image/png&TRANSPARENT=TRUE`;
const raster = (tiles, attribution) => ({ type: 'raster', tiles: [tiles], tileSize: 256, attribution });
export async function starteKarte(szenario) {
  const karte = new Karte({ container: 'karte', center: [10.3, 51.2], zoom: 5, maxZoom: 19, attributionControl: { compact: true }, style: { version: 8,
    sources: { basis: { ...raster('https://sgx.geodatenzentrum.de/wmts_basemapde/tile/1.0.0/de_basemapde_web_raster_farbe/default/GLOBAL_WEBMERCATOR/{z}/{y}/{x}.png', '© basemap.de / BKG'), maxzoom: 18 },
      agw: { ...raster(kachel(LAYER.agw), 'Hinweiskarte Starkregengefahren © BKG dl-de/by-2-0'), minzoom: 13 }, extrem: { ...raster(kachel(LAYER.extrem), 'Hinweiskarte Starkregengefahren © BKG dl-de/by-2-0'), minzoom: 13 },
      grenze: { type: 'geojson', data: LEER } },
    layers: [{ id: 'basis', type: 'raster', source: 'basis' }, ...['agw', 'extrem'].map((id) => ({ id, type: 'raster', source: id, minzoom: 13,
      layout: { visibility: id === szenario() ? 'visible' : 'none' }, paint: { 'raster-opacity': 0.75, 'raster-resampling': 'nearest' } })),
    { id: 'grenze', type: 'line', source: 'grenze', paint: { 'line-color': '#d81e1e', 'line-width': 3 } }] } });
  const bereit = new Promise((f) => { karte.once('style.load', f); });
  karte.addControl(new NavigationControl(), 'top-right');
  let marke;
  await bereit;
  return {
    szenario: (aktiv) => ['agw', 'extrem'].forEach((id) => karte.setLayoutProperty(id, 'visibility', id === aktiv ? 'visible' : 'none')),
    grenze: (d) => karte.getSource('grenze').setData(d || LEER),
    ort: (o) => { marke?.remove(); marke = new Marker({ color: '#c62828' }).setLngLat([o.lon, o.lat]).addTo(karte); karte.jumpTo({ center: [o.lon, o.lat], zoom: 17.5 }); },
  };
}
