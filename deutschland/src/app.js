// Der Server macht nur leichte Aufgaben (Adresssuche, Kauf, Freigabe). Den Bericht rechnet der Browser des Kunden
// (`berichtDaten.js`), denn der Gratis-Tarif von Cloudflare erlaubt nur 10 ms Rechenzeit je Aufruf.
import { AUSSCHNITT, LAENDER, LAYER, WMS, bbox, kartenUrl, ladeBild } from './hinweiskarte.js';
import { checkoutDaten, stripe } from './stripe.js';

class Fehler extends Error { constructor(status, text) { super(text); this.status = status; } }
const json = (d, status = 200) => Response.json(d, { status, headers: { 'Cache-Control': 'no-store' } });
const demo = (env) => env.DEMO === '1';
const preis = (env) => { const p = Number(env.PREIS_CENT); return Number.isInteger(p) && p >= 50 ? p : null; };

async function frageNominatim(env, felder, umgekehrt) {
  const basis = env.GEOCODER || 'https://nominatim.openstreetmap.org/search';
  const url = `${umgekehrt ? basis.replace(/\/search$/, '/reverse') : basis}?${new URLSearchParams({ format: 'jsonv2', addressdetails: '1', 'accept-language': 'de', ...felder })}`;
  const r = await fetch(url, { headers: { 'User-Agent': env.USER_AGENT || 'starkregen-bericht/0.1' }, cf: { cacheTtl: 86400, cacheEverything: true }, signal: AbortSignal.timeout(10000) }).catch(() => null);
  if (!r?.ok) throw new Fehler(502, 'Die Adresssuche ist gerade nicht erreichbar. Bitte in einer Minute erneut versuchen.');
  return r.json();
}

function ortAus(a) {
  const stadt = a.city || a.town || a.village || a.municipality || '';
  // Stadtstaaten: Nominatim liefert dort nicht immer "state"
  const land = a.state || (['Berlin', 'Hamburg'].includes(stadt) ? stadt : '');
  return { strasse: a.road || a.place || a.hamlet || '', nr: a.house_number || '', plzOrt: `${a.postcode || ''} ${stadt}`.trim(), land, verfuegbar: LAENDER.has(land) };
}

async function nominatim(q, env) {
  const alle = await frageNominatim(env, { limit: '5', countrycodes: 'de', q });
  const treffer = alle.filter((t) => t.address?.house_number).map((t) => {
    const o = ortAus(t.address);
    return { adresse: `${o.strasse} ${o.nr}, ${o.plzOrt}`.replace(/\s+/g, ' ').trim(), ...o, lon: Number(t.lon), lat: Number(t.lat) };
  });
  return { alle, treffer: treffer.filter((o, i) => treffer.findIndex((p) => p.adresse === o.adresse) === i) };
}

async function suche(q, env) {
  q = (q || '').trim();
  if (q.length < 5 || q.length > 200) throw new Fehler(400, 'Bitte Straße, Hausnummer und Ort eingeben.');
  const { alle, treffer } = await nominatim(q, env);
  if (treffer.length) return treffer;
  const ohnePlz = q.replace(/\b\d{5}\b/g, '');
  if (!/\d/.test(ohnePlz)) throw new Fehler(404, 'Bitte auch die Hausnummer eingeben, zum Beispiel „Am Markt 21, Bremen“.');
  // Nicht jede Hausnummer mit Buchstaben ist verzeichnet: „12a“ dann als „12“ anbieten, der Kunde bestätigt
  const ohneBuchstabe = q.replace(/\b(\d{1,4})\s?[a-z]\b/i, '$1');
  if (ohneBuchstabe !== q) { const e = (await nominatim(ohneBuchstabe, env)).treffer; if (e.length) return e.map((o) => ({ ...o, ersatz: true })); }
  throw new Fehler(404, alle.length ? 'Die Straße ist bekannt, aber diese Hausnummer fehlt im Adressverzeichnis. Bitte versuchen Sie eine Hausnummer direkt daneben.' : 'Diese Adresse wurde nicht gefunden. Bitte Straße, Hausnummer und Ort prüfen.');
}

// Auf der Karte gewählte Stelle: Bundesland und nächste Adresse nachschlagen. Straße und Nummer bleiben leer,
// damit das Grundstück unter dem Punkt gilt und nicht das der nächsten Adresse.
async function ortAmPunkt(punkt, env) {
  const [lon, lat] = String(punkt || '').split(',').map(Number);
  if (!(lon > 5 && lon < 16 && lat > 47 && lat < 56)) throw new Fehler(400, 'Diese Stelle liegt nicht in Deutschland.');
  const t = await frageNominatim(env, { zoom: '18', lon: lon.toFixed(6), lat: lat.toFixed(6) }, true);
  if (t.address?.country_code !== 'de') throw new Fehler(404, 'Diese Stelle liegt nicht in Deutschland.');
  const o = ortAus(t.address); const nahe = `${o.strasse} ${o.nr}`.trim();
  return { adresse: `Grundstück ${nahe ? `bei ${nahe}, ` : 'in '}${o.plzOrt}`, ...o, strasse: '', nr: '', punkt: true, lon: Number(lon.toFixed(6)), lat: Number(lat.toFixed(6)) };
}

// Ort nie ungeprüft vom Browser übernehmen: Bundesland und Punkt kommen aus der eigenen Adresssuche.
async function ortPruefen({ adresse, punkt }, env) {
  const ort = punkt ? await ortAmPunkt(punkt, env) : (await suche(adresse, env))[0];
  if (ort.ersatz) throw new Fehler(404, 'Adresse nicht gefunden.');
  if (!ort.verfuegbar) throw new Fehler(409, `Für ${ort.land || 'diese Adresse'} gibt es noch keinen Bericht.`);
  return ort;
}

async function api(req, env, url) {
  const weg = `${req.method} ${url.pathname}`;
  if (weg === 'GET /api/info') return json({ preisCent: preis(env), demo: demo(env), kaufMoeglich: demo(env) || !!(env.STRIPE_SECRET_KEY && preis(env)) });
  if (weg === 'GET /api/suche') return json(await suche(url.searchParams.get('q'), env));

  if (weg === 'GET /api/punkt') return json(await ortAmPunkt(url.searchParams.get('p'), env));

  if (weg === 'POST /api/kauf') {
    const b = await req.json().catch(() => ({}));
    if (b.zustimmung !== true) throw new Fehler(400, 'Bitte der sofortigen Bereitstellung zustimmen.');
    const ort = await ortPruefen(b, env);
    if (demo(env)) return json({ url: ort.punkt ? `/?demo=1&punkt=${ort.lon},${ort.lat}` : `/?demo=${encodeURIComponent(ort.adresse)}` });
    if (!env.STRIPE_SECRET_KEY || !preis(env)) throw new Fehler(503, 'Der Verkauf ist noch nicht freigeschaltet.');
    // Nichts verkaufen, wenn der Kartendienst ausfällt. Den ganzen Bericht prüft vorher schon der Browser.
    await ladeBild(kartenUrl(env.WMS || WMS, LAYER.agw, bbox(ort.lon, ort.lat), AUSSCHNITT));
    const s = await stripe(env, 'POST', 'checkout/sessions', checkoutDaten({ ort, preisCent: preis(env), ursprung: url.origin }));
    return json({ url: s.url });
  }

  // Gibt nach geprüfter Zahlung die gekaufte Adresse für den Bericht frei
  if (weg === 'GET /api/bericht') {
    if (demo(env) && url.searchParams.has('demo')) return json({ ort: await ortPruefen({ adresse: url.searchParams.get('demo'), punkt: url.searchParams.get('punkt') }, env), muster: true });
    const id = url.searchParams.get('kauf') || '';
    if (!/^cs_[A-Za-z0-9_]+$/.test(id) || !env.STRIPE_SECRET_KEY) throw new Fehler(404, 'Kauf nicht gefunden.');
    const s = await stripe(env, 'GET', `checkout/sessions/${id}`);
    if (s.metadata?.produkt !== 'starkregen-bericht') throw new Fehler(404, 'Kauf nicht gefunden.');
    if (s.payment_status !== 'paid') throw new Fehler(402, 'Die Zahlung ist noch nicht bestätigt. Bitte später erneut versuchen.');
    const m = s.metadata;
    return json({ ort: { adresse: m.adresse, land: m.land, strasse: m.strasse || '', nr: m.nr || '', plzOrt: m.plzOrt || '', punkt: m.punkt === '1', lon: Number(m.lon), lat: Number(m.lat) }, muster: false });
  }
  throw new Fehler(404, 'Nicht gefunden.');
}

export const worker = {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(req);
    try { return await api(req, env, url); } catch (e) {
      if (!(e instanceof Fehler)) console.error(e);
      return json({ fehler: e instanceof Fehler ? e.message : 'Das hat gerade nicht geklappt. Bitte später erneut versuchen.' }, e.status || 502);
    }
  },
};
