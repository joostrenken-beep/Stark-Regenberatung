import { geojson, grundstueck, ortName, zuGross } from '../src/flurstueck.js';
import { KLASSEN } from '../src/hinweiskarte.js';

const $ = (id) => document.getElementById(id);
const holen = async (u, o) => {
  const ab = new AbortController(); const uhr = setTimeout(() => ab.abort(), 20000);
  try {
    const r = await fetch(u, { ...o, signal: ab.signal }); const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.fehler || `Das hat nicht geklappt (Fehler ${r.status}).`);
    return j;
  } catch (e) {
    if (e.name === 'AbortError' || e instanceof TypeError) throw new Error('Die Seite bekommt gerade keine Antwort. Bitte Internetverbindung prüfen und erneut versuchen.');
    throw e;
  } finally { clearTimeout(uhr); }
};
let info = {}; let ort = null;

$('legende').innerHTML = KLASSEN.slice(1).map((k) => `<div><i style="background:rgb(${k.rgb})"></i>${k.text}</div>`).join('');

// Alles, was sonst unbemerkt scheitert, sichtbar machen
const melde = (e) => { console.error(e); if (!$('meldung').textContent || /läuft/.test($('meldung').textContent)) $('meldung').textContent = `Es ist ein Fehler aufgetreten: ${e?.message || e}`; };
addEventListener('error', (e) => { if (e.error) melde(e.error); }); addEventListener('unhandledrejection', (e) => melde(e.reason));

let aktiv = 'extrem';
// Bereiche ohne Farbe sehen aus wie „trocken“. Deshalb sagen, wenn noch etwas lädt oder fehlt.
function kartenZustand(offen, fehlt) {
  $('luecke').hidden = !offen && !fehlt;
  $('luecke').textContent = offen ? 'Die Wassertiefen werden noch geladen. Die Karte ist noch nicht vollständig.'
    : 'Der Kartendienst hat einzelne Teile der Karte nicht geliefert. Bereiche ohne Farbe können deshalb unvollständig sein. Bitte die Seite später neu laden.';
}
const karte = import('./karte.js').then((m) => m.starteKarte(() => aktiv, tippen, kartenZustand)).catch((e) => {
  console.error(e); $('karte').textContent = 'Die Karte lässt sich in diesem Browser nicht anzeigen. Suche und Bericht funktionieren trotzdem.'; return null;
});

document.querySelectorAll('.szenario button').forEach((b) => b.addEventListener('click', () => {
  aktiv = b.dataset.s; karte.then((k) => k?.szenario(aktiv));
  document.querySelectorAll('.szenario button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
}));

async function zeigeGrundstueck(o, bekannt) {
  const p = $('grundstueck'); p.textContent = 'Grundstück wird gesucht …';
  const zeichne = (g) => karte.then((k) => { if (ort === o) k?.grenze(g && geojson(g.eigene), g && geojson(g.nachbarn)); });
  if (!bekannt) zeichne(null);
  try {
    const g = bekannt || await grundstueck(o).catch((e) => { console.error(e); return null; }); if (ort !== o) return;
    p.textContent = g ? `Auf der Karte rot umrandet (Flurstück ${g.eigene.map((f) => f.nummer).join(', ')}).${g.art === 'punkt' ? ' Bitte prüfen, ob das Ihr Grundstück ist.' : ''} Falsches Grundstück? Tippen Sie auf der Karte auf das richtige. Grenzen: ${g.quelle}`
      : 'Die Grundstücksgrenze ist hier gerade nicht verfügbar. Der Bericht enthält dann nur die Wassertiefen rund um die Adresse, ohne Grenze und Zufluss.';
    if (g) zeichne(g);
  } catch { p.textContent = ''; }
}

function waehle(o, g) {
  ort = o; tippNr++; hinweis(o.verfuegbar ? TIPP : ''); $('treffer').replaceChildren(); $('meldung').textContent = `Gefunden: ${o.adresse}`;
  $('ort').textContent = o.adresse; $('kauf').hidden = false; $('fertig').hidden = true; $('seiten').replaceChildren(); $('zustimmung').checked = false; knopf();
  $('angebot').hidden = !o.verfuegbar; $('keinBericht').hidden = o.verfuegbar;
  $('keinBericht').textContent = `Für ${o.land || 'diese Adresse'} enthält die bundesweite Karte noch keine geprüften Wassertiefen. Eine leere Karte bedeutet hier nicht, dass keine Gefahr besteht.`;
  if (!g) karte.then((k) => { if (ort === o) k?.ort(o); });
  if (o.verfuegbar) zeigeGrundstueck(o, g); else $('grundstueck').textContent = '';
}

// Grundstück durch Tippen auf die Karte wählen. Klappt das nicht, bleibt die bisherige Auswahl bestehen.
const TIPP = 'Anderes Grundstück? Tippen Sie es auf der Karte an.';
let tippNr = 0;
function hinweis(text, fertig) { $('kartenInfo').textContent = text; $('zumBericht').hidden = !fertig; }
async function tippen({ lon, lat, nah }) {
  if (!nah) { hinweis('Bitte näher heranzoomen, bis einzelne Häuser zu sehen sind. Dann das Grundstück antippen.'); return; }
  const nr = ++tippNr; const vorher = ort; const k = await karte; k.marke({ lon, lat }); hinweis('Grundstück wird gesucht …');
  try {
    const o = await holen(`/api/punkt?p=${lon.toFixed(6)},${lat.toFixed(6)}`); if (nr !== tippNr) return;
    if (!o.verfuegbar) throw new Error(`Für ${o.land || 'diese Stelle'} gibt es noch keinen Bericht.`);
    const g = await grundstueck(o).catch((e) => { console.error(e); throw new Error('Die Grundstücksgrenzen sind hier gerade nicht abrufbar. Bitte die Adresse oben eingeben.'); }); if (nr !== tippNr) return;
    if (!g) throw new Error('Hier wurde kein Grundstück gefunden, zum Beispiel weil es eine Straße ist. Bitte direkt auf das Grundstück tippen.');
    if (zuGross(g)) throw new Error('Diese Fläche ist für den Bericht zu groß. Möglich sind Grundstücke bis rund 370 m Länge.');
    waehle({ ...o, adresse: ortName(o, g) }, g); hinweis(`Ausgewählt: ${ort.adresse}`, true);
  } catch (err) { if (nr === tippNr) { hinweis(err.message); k.marke(vorher); } }
}
$('zumBericht').addEventListener('click', () => $('kauf').scrollIntoView({ behavior: 'smooth', block: 'start' }));
const knopf = () => { $('kaufen').disabled = !($('zustimmung').checked && info.kaufMoeglich); };
$('zustimmung').addEventListener('change', knopf);

$('suche').addEventListener('submit', async (e) => {
  e.preventDefault(); $('kauf').hidden = true; $('treffer').replaceChildren(); $('meldung').textContent = 'Suche läuft …';
  try {
    const t = await holen(`/api/suche?q=${encodeURIComponent($('q').value)}`);
    if (t.length === 1 && !t[0].ersatz) { waehle(t[0]); return; }
    $('meldung').textContent = t[0].ersatz ? 'Diese Hausnummer fehlt im Adressverzeichnis. Meinen Sie eine dieser Adressen?' : 'Welche Adresse meinen Sie?';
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
    location.href = (await holen('/api/kauf', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...(ort.punkt ? { punkt: `${ort.lon},${ort.lat}` } : { adresse: ort.adresse }), zustimmung: true }) })).url;
  } catch (err) { $('meldung').textContent = err.message; knopf(); }
});

const p = new URLSearchParams(location.search);
if (p.has('kauf') || p.has('demo')) {
  $('fertig').hidden = false; $('fertig').scrollIntoView({ block: 'center' });
  let datei = null;
  // Der Bericht wird sofort vorbereitet. Gespeichert wird erst beim Tippen, denn iPhone und App-Browser
  // blockieren Downloads, die erst lange nach dem Tippen starten.
  const vorbereiten = async () => {
    $('laden').disabled = true; $('laden').textContent = 'Bericht wird erstellt …'; $('ladeInfo').textContent = 'Das dauert meist 10 bis 30 Sekunden. Bitte lassen Sie die Seite offen.';
    try {
      const { ort: o, muster } = await holen(`/api/bericht${location.search}`);
      const { bericht } = await import('./bericht.js');
      datei = new File([await bericht(o, muster)], 'Starkregen-Bericht.pdf', { type: 'application/pdf' });
      $('oeffnen').hidden = false;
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
    const a = document.createElement('a'); a.href = URL.createObjectURL(datei); a.download = datei.name; document.body.append(a); a.click(); a.remove();
  });
  $('oeffnen').addEventListener('click', async () => {
    $('oeffnen').disabled = true; $('ladeInfo').textContent = 'Ansicht wird geladen …';
    try { await (await import('./ansicht.js')).zeigePdf(datei, $('seiten')); $('ladeInfo').textContent = 'Sie sehen den Bericht weiter unten.'; $('seiten').scrollIntoView({ behavior: 'smooth' }); }
    catch (err) { console.error(err); $('ladeInfo').textContent = 'Die Ansicht klappt in diesem Browser nicht. Bitte nutzen Sie „Bericht speichern“.'; }
    $('oeffnen').disabled = false;
  });
  vorbereiten();
}
if (p.has('abgebrochen')) $('meldung').textContent = 'Der Kauf wurde abgebrochen. Es wurde nichts berechnet.';

holen('/api/info').then((i) => {
  info = i; $('demo').hidden = !i.demo; knopf();
  $('preis').textContent = i.preisCent ? (i.preisCent / 100).toLocaleString('de-DE', { style: 'currency', currency: 'EUR' }) : (i.demo ? 'Preis folgt' : 'Bald verfügbar');
}).catch(() => {});
