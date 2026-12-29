import { geojson, grundstueck } from '../src/flurstueck.js';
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
const karte = import('./karte.js').then((m) => m.starteKarte(() => aktiv)).catch((e) => {
  console.error(e); $('karte').textContent = 'Die Karte lässt sich in diesem Browser nicht anzeigen. Suche und Bericht funktionieren trotzdem.'; return null;
});

document.querySelectorAll('.szenario button').forEach((b) => b.addEventListener('click', () => {
  aktiv = b.dataset.s; karte.then((k) => k?.szenario(aktiv));
  document.querySelectorAll('.szenario button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
}));

async function zeigeGrundstueck(o) {
  const p = $('grundstueck'); p.textContent = 'Grundstück wird gesucht …';
  const zeichne = (d) => karte.then((k) => { if (ort === o) k?.grenze(d); });
  zeichne(null);
  try {
    const g = await grundstueck(o).catch((e) => { console.error(e); return null; }); if (ort !== o) return;
    p.textContent = g ? `Flurstück ${g.eigene.map((f) => f.nummer).join(', ')}, auf der Karte rot umrandet.${g.art === 'punkt' ? ' Bitte prüfen, ob das Ihr Grundstück ist.' : ''} Grenzen: ${g.quelle}`
      : 'Die Grundstücksgrenze ist hier gerade nicht verfügbar. Der Bericht enthält dann nur die Wassertiefen rund um die Adresse, ohne Grenze und Zufluss.';
    if (g) zeichne(geojson(g));
  } catch { p.textContent = ''; }
}

function waehle(o) {
  ort = o; $('treffer').replaceChildren(); $('meldung').textContent = `Gefunden: ${o.adresse}`;
  $('ort').textContent = o.adresse; $('kauf').hidden = false; $('fertig').hidden = true; $('seiten').replaceChildren(); $('zustimmung').checked = false; knopf();
  $('angebot').hidden = !o.verfuegbar; $('keinBericht').hidden = o.verfuegbar;
  $('keinBericht').textContent = `Für ${o.land || 'diese Adresse'} enthält die bundesweite Karte noch keine geprüften Wassertiefen. Eine leere Karte bedeutet hier nicht, dass keine Gefahr besteht.`;
  karte.then((k) => { if (ort === o) k?.ort(o); });
  if (o.verfuegbar) zeigeGrundstueck(o); else $('grundstueck').textContent = '';
}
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
    location.href = (await holen('/api/kauf', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ adresse: ort.adresse, zustimmung: true }) })).url;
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
