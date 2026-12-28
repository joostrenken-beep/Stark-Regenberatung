# Starkregen-Bericht Deutschland (Prototyp)

Zweite Website von stark! Regenberatung: Adresse eingeben, amtliche Wassertiefen auf der Karte sehen, Bericht als PDF kaufen.
Es wird nichts neu berechnet. Quelle ist die Hinweiskarte Starkregengefahren des BKG (Lizenz dl-de/by-2-0).

    npm install
    npm test         # Tests mit simulierten Diensten
    npm run dev      # lokal unter http://localhost:8787
    npm run deploy   # Cloudflare Workers

## Aufbau
- `web/` Oberfläche, `src/worker.js` Server (Adresssuche, Kauf, Bericht)
- `src/hinweiskarte.js` liest die Karte aus: Legendenfarben werden zu Tiefenklassen, unbekannte Farben brechen ab
- `src/bericht.js` PDF, `src/stripe.js` Stripe Checkout. Der Kauf steht in der Stripe-Session, es gibt keine eigene Datenbank.

## Vor dem Verkauf
1. Bericht mit echten Adressen gegen die Karte prüfen
2. `PREIS_CENT` setzen, `DEMO` auf `0`, `wrangler secret put STRIPE_SECRET_KEY`
3. Impressum, Datenschutz, AGB und Widerrufsbelehrung ergänzen, Bestätigung per E-Mail (Erlöschen des Widerrufsrechts) einrichten, rechtlich prüfen lassen
4. Adresssuche: Nominatim erlaubt höchstens 1 Anfrage pro Sekunde und keine Zusagen. Bei mehr Verkehr `GEOCODER` auf einen bezahlten, Nominatim-kompatiblen Dienst stellen
5. `noindex` in `web/index.html` entfernen

Bayern, Baden-Württemberg und das Saarland sind gesperrt (`LAENDER` in `src/hinweiskarte.js`), weil dort Daten fehlen (im Saarland das extreme Szenario). Der Kartendienst liefert dort leere Bilder, die sonst wie „trocken“ aussähen.
