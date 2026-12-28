import assert from 'node:assert/strict';
import { afterEach, test } from 'node:test';
import { encode } from 'fast-png';
import { PDFDocument } from 'pdf-lib';
import worker from '../src/worker.js';
import { auswerten, bbox, stufenRaster, tiefstePunkte } from '../src/hinweiskarte.js';

const echt = globalThis.fetch;
afterEach(() => { globalThis.fetch = echt; });
function png(farbe, n = 120) { // farbiges Quadrat 20 m östlich der Mitte, sonst transparent
  const data = new Uint8Array(n * n * 4);
  for (let y = 55; y < 65; y++) for (let x = 80; x < 90; x++) data.set([...farbe, 255], (y * n + x) * 4);
  return encode({ width: n, height: n, data, channels: 4, depth: 8 });
}
const treffer = (state) => [{ lon: '8.8', lat: '53.07', address: { road: 'Teststraße', house_number: '1', postcode: '28195', city: 'Ort', state } }];
function mock({ land = 'Bremen', farbe = [110, 153, 255], bezahlt = 'paid' } = {}) {
  const rufe = [];
  globalThis.fetch = async (u, o) => {
    u = String(u); rufe.push({ u, o });
    if (u.includes('nominatim')) return Response.json(treffer(land));
    if (u.includes('GetFeatureInfo')) return Response.json({ features: [{ properties: { Tiefe: 88 } }] });
    if (u.includes('wms_')) return new Response(png(farbe), { headers: { 'content-type': 'image/png' } });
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
test('Punkte der höchsten Klasse', () => {
  const r = stufenRaster(png([110, 153, 255]));
  assert.equal(tiefstePunkte(r, 15).length, 0);
  const p = tiefstePunkte(r, 50); assert.equal(p.length, 8);
  assert.ok(p.every(([x, y]) => r.stufen[y * 120 + x] === 3));
});
test('UTM-Umrechnung', () => { const b = bbox(9, 0); assert.ok(Math.abs((b[0] + b[2]) / 2 - 500000) < 0.01); });
test('Kauf legt Stripe-Session mit serverseitigem Preis an', async () => {
  const rufe = mock(); const r = await ruf('/api/kauf', { ...kauf, preisCent: 1 });
  assert.equal((await r.json()).url, 'https://checkout.stripe.com/x');
  assert.equal(rufe.at(-1).o.body.get('line_items[0][price_data][unit_amount]'), '2900');
});
test('kein Kauf ohne Zustimmung, in Bayern, bei Kartenfehler oder ohne Preis', async () => {
  mock(); assert.equal((await ruf('/api/kauf', { ...kauf, zustimmung: false })).status, 400);
  let rufe = mock({ land: 'Bayern' }); assert.equal((await ruf('/api/kauf', kauf)).status, 409);
  assert.ok(!rufe.some((x) => x.u.includes('stripe')));
  rufe = mock({ farbe: [1, 2, 3] }); assert.equal((await ruf('/api/kauf', kauf)).status, 502);
  assert.ok(!rufe.some((x) => x.u.includes('stripe')));
  mock(); assert.equal((await ruf('/api/kauf', kauf, { ...env, PREIS_CENT: '' })).status, 503);
});
test('Bericht nur nach Zahlung', async () => {
  mock({ bezahlt: 'unpaid' }); assert.equal((await ruf('/api/bericht?kauf=cs_test_1')).status, 402);
  mock(); assert.equal((await ruf('/api/bericht?demo=Teststraße 1, Ort')).status, 404);
  mock(); const r = await ruf('/api/bericht?kauf=cs_test_1');
  assert.equal(r.headers.get('content-type'), 'application/pdf');
  assert.equal((await PDFDocument.load(await r.arrayBuffer())).getPageCount(), 2);
});
