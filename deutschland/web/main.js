import { Map as Karte, Marker, NavigationControl, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
import { geojson, grundstueck } from '../src/flurstueck.js';
import { KLASSEN, LAYER, WMS } from '../src/hinweiskarte.js';

const $ = (id) => document.getElementById(id);
const holen = async (u, o) => { const r = await fetch(u, o); const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.fehler || 'Das hat nicht geklappt.'); return j; };
setWorkerUrl(workerUrl);
const LEER = { type: 'FeatureCollection', features: [] };
let bereit = Promise.resolve();
let info = {}; let ort = null; let karte = null; let marke;

$('legende').innerHTML = KLASSEN.slice(1).map((k) => `<div><i style="background:rgb(${k.rgb})"></i>${k.text}</div>`).join('');

const kachel = (l) => `${WMS}?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=${l}&STYLES=&CRS=EPSG:3857&BBOX={bbox-epsg-3857}&WIDTH=256&HEIGHT=256&FORMAT=image/png&TRANSPARENT=TRUE`;
const raster = (tiles, attribution) => ({ type: 'raster', tiles: [tiles], tileSize: 256, attribution });
try {
  karte = new Karte({ container: 'karte', center: [10.3, 51.2], zoom: 5, maxZoom: 19, attributionControl: { compact: true }, style: { version: 8,
    sources: { basis: { ...raster('https://sgx.geodatenzentrum.de/wmts_basemapde/tile/1.0.0/de_basemapde_web_raster_farbe/default/GLOBAL_WEBMERCATOR/{z}/{y}/{x}.png', '© basemap.de / BKG'), maxzoom: 18 },
      agw: { ...raster(kachel(LAYER.agw), 'Hinweiskarte Starkregengefahren © BKG dl-de/by-2-0'), minzoom: 13 }, extrem: { ...raster(kachel(LAYER.extrem), 'Hinweiskarte Starkregengefahren © BKG dl-de/by-2-0'), minzoom: 13 },
      grenze: { type: 'geojson', data: LEER } },
    layers: [{ id: 'basis', type: 'raster', source: 'basis' }, ...['agw', 'extrem'].map((id) => ({ id, type: 'raster', source: id, minzoom: 13,
      layout: { visibility: id === 'extrem' ? 'visible' : 'none' }, paint: { 'raster-opacity': 0.75, 'raster-resampling': 'nearest' } })),
    { id: 'grenze', type: 'line', source: 'grenze', paint: { 'line-color': '#d81e1e', 'line-width': 3 } }] } });
  bereit = new Promise((f) => { karte.once('style.load', f); });
  karte.addControl(new NavigationControl(), 'top-right');
} catch (e) { console.error(e); $('karte').textContent = 'Die Karte lässt sich in diesem Browser nicht anzeigen. Suche und Bericht funktionieren trotzdem.'; }

document.querySelectorAll('.szenario button').forEach((b) => b.addEventListener('click', () => {
  document.querySelectorAll('.szenario button').forEach((x) => {
    x.setAttribute('aria-pressed', String(x === b));
    karte?.setLayoutProperty(x.dataset.s, 'visibility', x === b ? 'visible' : 'none');
  });
}));

async function zeigeGrundstueck(o) {
  const p = $('grundstueck'); p.textContent = 'Grundstück wird gesucht …';
  const zeichne = (d) => bereit.then(() => { if (ort === o) karte?.getSource('grenze')?.setData(d); });
  zeichne(LEER);
  try {
    const g = await grundstueck(o).catch((e) => { console.error(e); return null; }); if (ort !== o) return;
    p.textContent = g ? `Flurstück ${g.eigene.map((f) => f.nummer).join(', ')}, auf der Karte rot umrandet.${g.art === 'punkt' ? ' Bitte prüfen, ob das Ihr Grundstück ist.' : ''} Grenzen: ${g.quelle}`
      : 'Die Grundstücksgrenze ist hier gerade nicht verfügbar. Der Bericht enthält dann nur die Wassertiefen rund um die Adresse, ohne Grenze und Zufluss.';
    if (g) zeichne(geojson(g));
  } catch { p.textContent = ''; }
}

function waehle(o) {
  ort = o; $('treffer').replaceChildren(); $('meldung').textContent = '';
  $('ort').textContent = o.adresse; $('kauf').hidden = false; $('fertig').hidden = true; $('zustimmung').checked = false; knopf();
  $('angebot').hidden = !o.verfuegbar; $('keinBericht').hidden = o.verfuegbar;
  $('keinBericht').textContent = `Für ${o.land || 'diese Adresse'} enthält die bundesweite Karte noch keine geprüften Wassertiefen. Eine leere Karte bedeutet hier nicht, dass keine Gefahr besteht.`;
  if (karte) { marke?.remove(); marke = new Marker({ color: '#c62828' }).setLngLat([o.lon, o.lat]).addTo(karte); karte.jumpTo({ center: [o.lon, o.lat], zoom: 17.5 }); }
  if (o.verfuegbar) zeigeGrundstueck(o); else $('grundstueck').textContent = '';
}
const knopf = () => { $('kaufen').disabled = !($('zustimmung').checked && info.kaufMoeglich); };
$('zustimmung').addEventListener('change', knopf);

$('suche').addEventListener('submit', async (e) => {
  e.preventDefault(); $('kauf').hidden = true; $('treffer').replaceChildren(); $('meldung').textContent = 'Suche läuft …';
  try {
    const t = await holen(`/api/suche?q=${encodeURIComponent($('q').value)}`);
    if (!t.length) { $('meldung').textContent = 'Keine Adresse mit dieser Hausnummer gefunden. Bitte Schreibweise prüfen.'; return; }
    if (t.length === 1) { waehle(t[0]); return; }
    $('meldung').textContent = 'Welche Adresse meinen Sie?';
    $('treffer').replaceChildren(...t.map((o) => { const li = document.createElement('li'); const b = document.createElement('button'); b.type = 'button'; b.textContent = o.adresse; b.onclick = () => waehle(o); li.append(b); return li; }));
  } catch (err) { $('meldung').textContent = err.message; }
});

$('kaufen').addEventListener('click', async () => {
  $('kaufen').disabled = true;
  try {
    // Vor der Zahlung prüfen, ob sich der Bericht auf diesem Gerät wirklich erstellen lässt
    if (!info.demo) {
      $('meldung').textContent = 'Wir prüfen kurz, ob der Bericht erstellt werden kann …';
      await (await import('./bericht.js')).bericht(ort, true).catch((e) => { console.error(e); throw new Error('Der Bericht lässt sich gerade nicht erstellen. Es wurde nichts berechnet. Bitte später erneut versuchen.'); });
    }
    location.href = (await holen('/api/kauf', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ adresse: ort.adresse, zustimmung: true }) })).url;
  } catch (err) { $('meldung').textContent = err.message; knopf(); }
});

const p = new URLSearchParams(location.search);
if (p.has('kauf') || p.has('demo')) {
  $('fertig').hidden = false;
  let datei = null;
  // Der Bericht wird sofort vorbereitet. Gespeichert wird erst beim Tippen, denn iPhone und App-Browser
  // blockieren Downloads, die erst lange nach dem Tippen starten.
  const vorbereiten = async () => {
    $('laden').disabled = true; $('laden').textContent = 'Bericht wird erstellt …'; $('ladeInfo').textContent = 'Das dauert meist 10 bis 30 Sekunden. Bitte lassen Sie die Seite offen.';
    try {
      const { ort: o, muster } = await holen(`/api/bericht${location.search}`);
      const { bericht } = await import('./bericht.js');
      datei = new File([await bericht(o, muster)], 'Starkregen-Bericht.pdf', { type: 'application/pdf' });
      $('oeffnen').href = URL.createObjectURL(datei); $('oeffnen').hidden = false;
      $('laden').textContent = 'Bericht speichern'; $('ladeInfo').textContent = 'Ihr Bericht ist fertig.';
    } catch (err) { $('laden').textContent = 'Erneut versuchen'; $('ladeInfo').textContent = err instanceof TypeError ? 'Die Verbindung wurde unterbrochen. Bitte versuchen Sie es erneut.' : err.message; console.error(err); }
    $('laden').disabled = false;
  };
  $('laden').addEventListener('click', async () => {
    if (!datei) { vorbereiten(); return; }
    // Auf Handy und Tablet öffnet sich das Teilen-Menü mit „In Dateien sichern“
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [datei] })) {
      try { await navigator.share({ files: [datei] }); return; } catch (err) { if (err.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = $('oeffnen').href; a.download = datei.name; document.body.append(a); a.click(); a.remove();
  });
  vorbereiten();
}
if (p.has('abgebrochen')) $('meldung').textContent = 'Der Kauf wurde abgebrochen. Es wurde nichts berechnet.';

holen('/api/info').then((i) => {
  info = i; $('demo').hidden = !i.demo; knopf();
  $('preis').textContent = i.preisCent ? (i.preisCent / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' }) : (i.demo ? 'Preis folgt' : 'Bald verfügbar');
}).catch(() => {});
