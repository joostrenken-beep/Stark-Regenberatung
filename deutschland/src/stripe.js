// Schlanke Stripe-Anbindung ohne SDK. Der Kauf steht vollständig in der Checkout-Session,
// deshalb braucht die Website keine eigene Kundendatenbank.
export async function stripe(env, methode, pfad, daten) {
  const r = await fetch(`${env.STRIPE_API || 'https://api.stripe.com'}/v1/${pfad}`, {
    method: methode,
    headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: daten ? new URLSearchParams(daten) : undefined,
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`Stripe: ${j.error?.message || r.status}`);
  return j;
}

export function checkoutDaten({ ort, preisCent, ursprung }) {
  return {
    mode: 'payment', locale: 'de',
    success_url: `${ursprung}/?kauf={CHECKOUT_SESSION_ID}`,
    cancel_url: `${ursprung}/?abgebrochen=1`,
    'line_items[0][quantity]': '1',
    'line_items[0][price_data][currency]': 'eur',
    'line_items[0][price_data][unit_amount]': String(preisCent),
    'line_items[0][price_data][product_data][name]': 'Starkregen-Bericht als PDF',
    'line_items[0][price_data][product_data][description]': ort.adresse.slice(0, 300),
    'metadata[produkt]': 'starkregen-bericht',
    'metadata[lon]': String(ort.lon), 'metadata[lat]': String(ort.lat),
    'metadata[land]': ort.land, 'metadata[strasse]': ort.strasse.slice(0, 200), 'metadata[nr]': ort.nr.slice(0, 40), 'metadata[adresse]': ort.adresse.slice(0, 480),
    'metadata[widerruf_zugestimmt]': new Date().toISOString(),
  };
}
