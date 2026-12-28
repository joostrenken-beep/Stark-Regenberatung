import { berichtPdf } from './bericht.js';
import { AUSSCHNITT, LAENDER, WMS, WMS_BASIS, bbox, kartenUrl, ladeBild, standortDaten } from './hinweiskarte.js';
import { checkoutDaten, stripe } from './stripe.js';

class Fehler extends Error { constructor(status, text) { super(text); this.status = status; } }
const json = (d, status = 200) => Response.json(d, { status, headers: { 'Cache-Control': 'no-store' } });
const demo = (env) => env.DEMO === '1';
const preis = (env) => { const p = Number(env.PREIS_CENT); return Number.isInteger(p) && p >= 50 ? p : null; };

async function suche(q, env) {
  q = (q || '').trim();
  if (q.length < 5 || q.length > 200) throw new Fehler(400, 'Bitte Straße, Hausnummer und Ort eingeben.');
  const url = `${env.GEOCODER || 'https://nominatim.openstreetmap.org/search'}?${new URLSearchParams({
    format: 'jsonv2', addressdetails: '1', limit: '5', countrycodes: 'de', 'accept-language': 'de', q })}`;
  const r = await fetch(url, { headers: { 'User-Agent': env.USER_AGENT || 'starkregen-bericht/0.1' }, cf: { cacheTtl: 86400, cacheEverything: true } });
  if (!r.ok) throw new Fehler(502, 'Die Adresssuche ist gerade nicht erreichbar.');
  return (await r.json()).filter((t) => t.address?.house_number).map((t) => {
    const a = t.address; const stadt = a.city || a.town || a.village || a.municipality || '';
    // Stadtstaaten: Nominatim liefert dort nicht immer "state"
    const land = a.state || (['Berlin', 'Hamburg'].includes(stadt) ? stadt : '');
    return { adresse: `${a.road || a.place || a.hamlet || ''} ${a.house_number}, ${a.postcode || ''} ${stadt}`.replace(/\s+/g, ' ').trim(),
      land, lon: Number(t.lon), lat: Number(t.lat), verfuegbar: LAENDER.has(land) };
  });
}

// Ort nie ungeprüft vom Browser übernehmen: Bundesland und Punkt kommen aus der eigenen Adresssuche.
async function ortPruefen(adresse, env) {
  const ort = (await suche(adresse, env))[0];
  if (!ort) throw new Fehler(404, 'Adresse nicht gefunden.');
  if (!ort.verfuegbar) throw new Fehler(409, `Für ${ort.land || 'diese Adresse'} gibt es noch keinen Bericht.`);
  return ort;
}

async function pdfAntwort(ort, env, muster) {
  const daten = await standortDaten(ort.lon, ort.lat, { wms: env.WMS || WMS });
  const basisPng = await ladeBild(kartenUrl(env.WMS_BASIS || WMS_BASIS, 'de_basemapde_web_raster_farbe', bbox(ort.lon, ort.lat, AUSSCHNITT), 900, false)).catch(() => null);
  const pdf = await berichtPdf({ ...ort, szenarien: daten, basisPng, muster });
  return new Response(pdf, { headers: { 'Content-Type': 'application/pdf', 'Cache-Control': 'private, no-store',
    'Content-Disposition': 'attachment; filename="Starkregen-Bericht.pdf"' } });
}

async function api(req, env, url) {
  const weg = `${req.method} ${url.pathname}`;
  if (weg === 'GET /api/info') return json({ preisCent: preis(env), demo: demo(env), kaufMoeglich: demo(env) || !!(env.STRIPE_SECRET_KEY && preis(env)) });
  if (weg === 'GET /api/suche') return json(await suche(url.searchParams.get('q'), env));

  if (weg === 'POST /api/kauf') {
    const b = await req.json().catch(() => ({}));
    if (b.zustimmung !== true) throw new Fehler(400, 'Bitte der sofortigen Bereitstellung zustimmen.');
    const ort = await ortPruefen(b.adresse, env);
    if (demo(env)) return json({ url: `/?demo=${encodeURIComponent(ort.adresse)}` });
    if (!env.STRIPE_SECRET_KEY || !preis(env)) throw new Fehler(503, 'Der Verkauf ist noch nicht freigeschaltet.');
    // Vor der Zahlung prüfen, ob sich der Bericht wirklich erstellen lässt.
    await standortDaten(ort.lon, ort.lat, { wms: env.WMS || WMS });
    const s = await stripe(env, 'POST', 'checkout/sessions', checkoutDaten({ ort, preisCent: preis(env), ursprung: url.origin }));
    return json({ url: s.url });
  }

  if (weg === 'GET /api/bericht') {
    if (demo(env) && url.searchParams.has('demo')) return pdfAntwort(await ortPruefen(url.searchParams.get('demo'), env), env, true);
    const id = url.searchParams.get('kauf') || '';
    if (!/^cs_[A-Za-z0-9_]+$/.test(id) || !env.STRIPE_SECRET_KEY) throw new Fehler(404, 'Kauf nicht gefunden.');
    const s = await stripe(env, 'GET', `checkout/sessions/${id}`);
    if (s.metadata?.produkt !== 'starkregen-bericht') throw new Fehler(404, 'Kauf nicht gefunden.');
    if (s.payment_status !== 'paid') throw new Fehler(402, 'Die Zahlung ist noch nicht bestätigt. Bitte später erneut versuchen.');
    const m = s.metadata;
    return pdfAntwort({ adresse: m.adresse, land: m.land, lon: Number(m.lon), lat: Number(m.lat) }, env, false);
  }
  throw new Fehler(404, 'Nicht gefunden.');
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    try { return await api(req, env, url); } catch (e) {
      if (!(e instanceof Fehler)) console.error(e);
      return json({ fehler: e instanceof Fehler ? e.message : 'Das hat gerade nicht geklappt. Bitte später erneut versuchen.' }, e.status || 502);
    }
  },
};
