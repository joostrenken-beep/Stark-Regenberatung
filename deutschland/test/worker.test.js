import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, test } from 'node:test';
import { encode } from 'fast-png';
import { PDFDocument } from 'pdf-lib';
import { worker } from '../src/app.js';
import { erstelleBericht } from '../src/berichtDaten.js';
import { abfluss, zufluss } from '../src/einzugsgebiet.js';
import { enthaelt, himmelsrichtung, lagePasst, leseGeojson, leseGml, nachbarName, ortName, waehle, zuGross } from '../src/flurstueck.js';
import { ladeBild, auswerten, klasseAusFlaeche, bbox, stufenRaster, tiefstePunkte } from '../src/hinweiskarte.js';

const echt = globalThis.fetch;
afterEach(() => { globalThis.fetch = echt; });
function png(farbe, n = 120) { // farbiges Quadrat 20 m östlich der Mitte, sonst transparent
  const data = new Uint8Array(n * n * 4);
  for (let y = 55; y < 65; y++) for (let x = 80; x < 90; x++) data.set([...farbe, 255], (y * n + x) * 4);
  return encode({ width: n, height: n, data, channels: 4, depth: 8 });
}
const treffer = (state) => [{ lon: '8.8', lat: '53.07', address: { road: 'Teststraße', house_number: '1', postcode: '28195', city: 'Ort', state } }];
function mock({ land = 'Bremen', farbe = [110, 153, 255], bezahlt = 'paid', karte = 200 } = {}) {
  const rufe = [];
  globalThis.fetch = async (u, o) => {
    u = String(u); rufe.push({ u, o });
    if (u.includes('/reverse')) return Response.json({ address: { ...treffer(land)[0].address, country_code: 'de' } });
    if (u.includes('nominatim')) return Response.json(treffer(land));
    if (u.includes('GetFeatureInfo')) return Response.json({ features: [{ properties: { Tiefe: 88 } }] });
    if (u.includes('wms_')) return new Response(png(farbe), { status: karte, headers: { 'content-type': 'image/png' } });
    if (u.includes('stripe') && o.method === 'POST') return Response.json({ url: 'https://checkout.stripe.com/x' });
    return Response.json({ payment_status: bezahlt, metadata: { produkt: 'starkregen-bericht', adresse: 'Teststraße 1, 28195 Ort', land, lon: '8.8', lat: '53.07' } });
  };
  return rufe;
}
const env = { STRIPE_SECRET_KEY: 'test', PREIS_CENT: '2900', DEMO: '0' };
const ruf = (pfad, body, e = env) => worker.fetch(new Request(`https://x.de${pfad}`, body && { method: 'POST', body: JSON.stringify(body) }), e);
const kauf = { adresse: 'Teststraße 1, Ort', zustimmung: true };

test('Klassen und Umkreise', () => {
  const u = auswerten(stufenRaster(png([110, 153, 255])));
  assert.deepEqual(u.map((x) => x.stufe), [0, 0, 3]);
});
test('unbekannte Farbe bricht ab', () => assert.throws(() => stufenRaster(png([1, 2, 3])), /Unbekannte Farbe/));
const um = (m) => (x, y) => Math.hypot(x - 59.5, y - 59.5) <= m;
test('Punkte der höchsten Klasse', () => {
  const r = stufenRaster(png([110, 153, 255]));
  assert.equal(tiefstePunkte(r, um(15)).length, 0);
  const p = tiefstePunkte(r, um(50)); assert.equal(p.length, 4);
  assert.ok(p.every(([x, y]) => r.stufen[y * 120 + x] === 3));
});
test('UTM-Umrechnung', () => { const b = bbox(9, 0); assert.ok(Math.abs((b[0] + b[2]) / 2 - 500000) < 0.01); });
test('Kauf legt Stripe-Session mit serverseitigem Preis an', async () => {
  const rufe = mock(); const r = await ruf('/api/kauf', { ...kauf, preisCent: 1 });
  assert.equal((await r.json()).url, 'https://checkout.stripe.com/x');
  assert.equal(rufe.at(-1).o.body.get('line_items[0][price_data][unit_amount]'), '2900');
  assert.equal(rufe.at(-1).o.body.get('invoice_creation[enabled]'), 'true');
  assert.match(rufe.at(-1).o.body.get('invoice_creation[invoice_data][footer]'), /Widerrufsrecht damit erlischt/);
});
test('kein Kauf ohne Zustimmung, in Bayern, bei Kartenfehler oder ohne Preis', async () => {
  mock(); assert.equal((await ruf('/api/kauf', { ...kauf, zustimmung: false })).status, 400);
  let rufe = mock({ land: 'Bayern' }); assert.equal((await ruf('/api/kauf', kauf)).status, 409);
  assert.ok(!rufe.some((x) => x.u.includes('stripe')));
  rufe = mock({ karte: 503 }); assert.equal((await ruf('/api/kauf', kauf)).status, 502);
  assert.ok(!rufe.some((x) => x.u.includes('stripe')));
  mock(); assert.equal((await ruf('/api/kauf', kauf, { ...env, PREIS_CENT: '' })).status, 503);
});
test('Bericht nur nach Zahlung', async () => {
  mock({ bezahlt: 'unpaid' }); assert.equal((await ruf('/api/bericht?kauf=cs_test_1')).status, 402);
  mock(); assert.equal((await ruf('/api/bericht?demo=Teststraße 1, Ort')).status, 404);
  mock(); const r = await ruf('/api/bericht?kauf=cs_test_1');
  const { ort, muster } = await r.json(); assert.equal(ort.adresse, 'Teststraße 1, 28195 Ort'); assert.equal(muster, false);
  const kein = async () => { throw new Error('kein Gelände im Test'); };
  assert.equal((await PDFDocument.load(await erstelleBericht(ort, muster, kein))).getPageCount(), 2);
  mock({ farbe: [1, 2, 3] }); await assert.rejects(erstelleBericht(ort, muster, kein), /Unbekannte Farbe/);
});

const quadrat = (x, y, a, extra = {}) => ({ nummer: '1', lage: '', nutzung: '', ringe: [[[x, y], [x + a, y], [x + a, y + a], [x, y + a], [x, y]]], ...extra });
test('Hang nach Süden: Wasser kommt nur von Norden', () => {
  const n = 50; const zelle = 2; const h = new Float64Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) h[j * n + i] = 100 - j * 0.2; // Zeile 0 = Norden = oben
  const eigene = [quadrat(40, 40, 20)]; const nord = quadrat(40, 60, 20, { nummer: 'Nord' }); const sued = quadrat(40, 20, 20, { nummer: 'Süd' });
  const e = zufluss({ n, zelle, x0: 0, y1: 100, h }, eigene, [nord, sued]);
  assert.equal(e.eigenM2, 400); assert.equal(e.aussenM2, 800); // Streifen 20 m breit, 40 m lang
  assert.deepEqual(e.ueber.map((u) => [u.nummer, u.m2]), [['Nord', 800]]); assert.ok(e.randBeruehrt);
  const [u] = e.ueber; assert.ok(enthaelt(u.ringe, ...u.von)); assert.ok(enthaelt(eigene[0].ringe, ...u.nach)); assert.equal(himmelsrichtung(u.von, [50, 50]), 'Norden');
});
test('Auf der Karte gewähltes Grundstück: Punkt wird geprüft, gekauft und wieder ausgegeben', async () => {
  mock(); const o = await (await ruf('/api/punkt?p=8.81234567,53.07')).json();
  assert.equal(o.punkt, true); assert.equal(o.adresse, 'Grundstück bei Teststraße 1, 28195 Ort'); assert.equal(o.strasse, ''); assert.equal(o.land, 'Bremen'); assert.equal(o.lon, 8.812346);
  assert.equal((await ruf('/api/punkt?p=2.35,48.85')).status, 400); assert.equal((await ruf('/api/punkt?p=x')).status, 400);
  const rufe = mock(); assert.equal((await ruf('/api/kauf', { punkt: '8.8,53.07', zustimmung: true })).status, 200);
  const b = rufe.at(-1).o.body; assert.equal(b.get('metadata[punkt]'), '1'); assert.equal(b.get('metadata[lon]'), '8.8'); assert.equal(b.get('metadata[strasse]'), '');
  mock({ land: 'Bayern' }); assert.equal((await ruf('/api/kauf', { punkt: '11.5,48.1', zustimmung: true })).status, 409);
  mock(); const demo = { ...env, DEMO: '1' }; const { url } = await (await ruf('/api/kauf', { punkt: '8.8,53.07', zustimmung: true }, demo)).json();
  assert.equal((await (await ruf(`/api/bericht${url.slice(1)}`, undefined, demo)).json()).ort.punkt, true);
  const g = (lage, a = 20) => ({ eigene: [quadrat(0, 0, a, { lage })] });
  assert.equal(ortName(o, g('Aweg 3')), 'Aweg 3, 28195 Ort'); assert.equal(ortName(o, g('Aweg')), o.adresse); assert.equal(ortName({ adresse: 'X' }, g('Aweg 3')), 'X');
  assert.ok(zuGross(g('', 400))); assert.ok(!zuGross(g('', 100)));
});
test('Nachbarn werden mit Adresse statt Flurstücksnummer benannt', () => {
  const ringe = [[]];
  assert.equal(nachbarName({ lage: 'Aweg 33', ringe }), 'Nachbargrundstück Aweg 33'); assert.equal(nachbarName({ lage: 'Aweg', strasse: true, ringe }), 'Straße oder Weg: Aweg');
  assert.equal(nachbarName({ lage: 'Aweg', ringe }), 'Fläche ohne Hausnummer (Aweg)'); assert.equal(nachbarName({ lage: 'ohne Lage', ringe }), 'Nachbargrundstück');
  assert.equal(nachbarName({ lage: 'Aweg 1, 2, 3, 4', ringe }), 'Nachbargrundstück Aweg 1, 2, 3 und weitere'); assert.equal(nachbarName({}), 'Angrenzende Fläche');
  assert.equal(himmelsrichtung([0, 0], [10, 10]), 'Südwesten'); assert.equal(himmelsrichtung([20, 10], [10, 10]), 'Osten');
});
test('Senke wird gefüllt und jede Zelle hat einen Abfluss zum Rand', () => {
  const n = 20; const h = new Float64Array(n * n).fill(10); h[10 * n + 10] = 5;
  const { nach, folge } = abfluss(h, n); assert.equal(folge.length, n * n);
  for (let c = 0; c < n * n; c++) { let q = c; let k = 0; while (nach[q] >= 0 && k++ < n * n) q = nach[q]; assert.ok(k < n * n); }
});
test('Anschrift im Kataster', () => {
  assert.ok(lagePasst('Sodenstraße 3, 5, 7', 'Sodenstr.', '5')); assert.ok(lagePasst('Am Markt 21; Domshof 1', 'Domshof', '1'));
  assert.ok(lagePasst('Wismarsche Str. 128', 'Wismarsche Straße', '128')); assert.ok(lagePasst('Gregor-Mendel-Straße 41 A', 'Gregor-Mendel-Straße', '41a'));
  assert.ok(!lagePasst('Sodenstraße 15', 'Sodenstraße', '5')); assert.ok(!lagePasst('Alaunstraße 24', 'Bautzner Straße', '24'));
});
test('GML mit Loch und Auswahl, Straße wird nie als Grundstück genommen', () => {
  const ring = (k) => `<gml:LinearRing><gml:posList>${k}</gml:posList></gml:LinearRing>`;
  const [f] = leseGml(`<x><wfs:member><ave:Flurstueck><ave:flstnrzae>12</ave:flstnrzae><ave:flstnrnen>3</ave:flstnrnen><ave:flaeche>96</ave:flaeche><gml:exterior>${ring('0 0 10 0 10 10 0 10 0 0')}</gml:exterior><gml:interior>${ring('4 4 6 4 6 6 4 6 4 4')}</gml:interior></ave:Flurstueck></wfs:member></x>`);
  assert.equal(f.nummer, '12/3'); assert.equal(f.flaeche, 96); assert.ok(enthaelt(f.ringe, 1, 1)); assert.ok(!enthaelt(f.ringe, 5, 5));
  assert.equal(waehle([quadrat(0, 0, 10, { nutzung: 'Straßenverkehr;100' })], [5, 5], 'A', '1'), null);
  assert.equal(waehle([quadrat(0, 0, 10), quadrat(10, 0, 10, { nummer: '2', lage: 'Aweg 1' })], [5, 5], 'Aweg', '1').eigene[0].nummer, '2');
});
test('Beide Cloudflare-Konfigurationen stimmen überein', () => {
  const lese = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8').replace(/^\s*\/\/.*$/gm, ''));
  const [a, b] = [lese('../wrangler.jsonc'), lese('../../wrangler.jsonc')];
  for (const k of ['name', 'compatibility_date', 'vars', 'previews']) assert.deepEqual(a[k], b[k]);
});
test('Hängender Kartendienst: der zweite Versuch rettet das Bild, Dauerfehler werden gemeldet', async () => {
  const png = () => new Response(new Uint8Array([1]), { headers: { 'content-type': 'image/png' } }); let n = 0;
  const haengt = (u, { signal }) => (n++ ? Promise.resolve(png()) : new Promise((_, r) => { signal.addEventListener('abort', () => r(signal.reason)); }));
  assert.deepEqual(await ladeBild('x', haengt, { abstand: 20 }), new Uint8Array([1])); assert.equal(n, 2);
  let m = 0; await assert.rejects(ladeBild('x', async () => { m++; return new Response('', { status: 503 }); }, { abstand: 20 }), /503/); assert.equal(m, 7);
});
test('Flurstücke als GeoJSON (NRW)', () => {
  const ring = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]];
  const [f] = leseGeojson({ features: [{ properties: { flstnrzae: '304', flstnrnen: '2', lagebeztxt: 'Domkloster 4', flaeche: 92 }, geometry: { type: 'MultiPolygon', coordinates: [[ring]] } }, { properties: {}, geometry: null }] });
  assert.equal(f.nummer, '304/2'); assert.ok(enthaelt(f.ringe, 5, 5)); assert.equal(waehle([f], [5, 5], 'Domkloster', '4').art, 'anschrift');
});
test('Suche: Hausnummer mit Buchstabe, fehlende Hausnummer, Ausfall', async () => {
  const strasse = [{ lon: '8', lat: '53', address: { road: 'Weg' } }];
  globalThis.fetch = async (u) => Response.json(/12a/.test(u) ? strasse : treffer('Bremen'));
  const [o] = await (await ruf('/api/suche?q=Weg 12a, Ort')).json(); assert.equal(o.ersatz, true);
  globalThis.fetch = async () => Response.json(strasse);
  assert.match((await (await ruf('/api/suche?q=Weg 99, 28195 Ort')).json()).fehler, /Hausnummer fehlt/);
  assert.match((await (await ruf('/api/suche?q=Weg, 28195 Ort')).json()).fehler, /auch die Hausnummer/);
  globalThis.fetch = async () => { throw new Error('weg'); }; assert.equal((await ruf('/api/suche?q=Weg 1, Ort')).status, 502);
});
test('Kleine Flecken bestimmen die Klasse nicht, werden aber genannt', () => {
  const k = klasseAusFlaeche([5000, 300, 40, 0, 0, 0, 3]);
  assert.equal(k.stufe, 2); assert.equal(k.m2, 43); assert.deepEqual(k.spitze, { stufe: 6, text: 'über 4 m', m2: 3 });
  assert.equal(klasseAusFlaeche([5000, 0, 0, 0, 0, 4, 6]).stufe, 5); // zusammen 10 m² ab 2 m
  assert.equal(klasseAusFlaeche([40, 0, 0, 5, 0, 0, 0]).stufe, 3); // kleiner Bereich: 10 % genügen
  const leer = klasseAusFlaeche([100, 0, 0, 0, 0, 0, 0]); assert.equal(leer.stufe, 0); assert.equal(leer.spitze, null);
});
