# Starkregen-Bericht Deutschland (Prototyp)

Zweite Website von stark! Regenberatung: Adresse eingeben, amtliche Wassertiefen auf der Karte sehen, Bericht als PDF kaufen.
Die Wassertiefen werden nicht neu berechnet. Quelle ist die Hinweiskarte Starkregengefahren des BKG (Lizenz dl-de/by-2-0).

    npm install
    npm test         # Tests mit simulierten Diensten
    npm run dev      # lokal unter http://localhost:8787
    npm run deploy   # Cloudflare Workers

## Aufbau
- `web/` Oberfläche, `src/app.js` Server (Adresssuche, Kauf, Bericht)
- `src/hinweiskarte.js` liest die Karte aus: Legendenfarben werden zu Tiefenklassen, unbekannte Farben brechen ab
- `src/flurstueck.js` holt die Grundstücksgrenze aus den offenen ALKIS-Diensten der Länder (Suche über die Anschrift, sonst über den Adresspunkt)
- `src/einzugsgebiet.js` bestimmt aus dem amtlichen Geländemodell (DGM1 über Mapterhorn), von welchen Flächen Wasser zuläuft (Priority-Flood, 2-m-Raster auf 800 m, bei großen Gebieten 8 m auf 4 km)
- `src/worker.js` ist nur der Einstieg für Cloudflare, die Logik steht in `src/app.js`
- `src/bericht.js` PDF, `src/stripe.js` Stripe Checkout. Der Kauf steht in der Stripe-Session, es gibt keine eigene Datenbank.

## Vor dem Verkauf
1. Bericht mit echten Adressen gegen die Karte prüfen
2. `PREIS_CENT` setzen, `DEMO` auf `0`, `wrangler secret put STRIPE_SECRET_KEY`
3. Impressum, Datenschutz, AGB und Widerrufsbelehrung ergänzen, Bestätigung per E-Mail (Erlöschen des Widerrufsrechts) einrichten, rechtlich prüfen lassen
4. Adresssuche: Nominatim erlaubt höchstens 1 Anfrage pro Sekunde und keine Zusagen. Bei mehr Verkehr `GEOCODER` auf einen bezahlten, Nominatim-kompatiblen Dienst stellen
5. Katasterdienste von Nordrhein-Westfalen, Hamburg, Schleswig-Holstein und Sachsen-Anhalt prüfen (`ungetestet` in `src/flurstueck.js`), samt Lizenz und Quellenvermerk. Antwortet ein Dienst nicht, entsteht der Bericht ohne Grenze und Zufluss.
6. Cloudflare Workers Paid einplanen: Rechenzeit und Zahl der Abrufe je Bericht liegen über dem Gratis-Kontingent
7. `noindex` in `web/index.html` entfernen

Bayern, Baden-Württemberg und das Saarland sind gesperrt (`LAENDER` in `src/hinweiskarte.js`), weil dort Daten fehlen (im Saarland das extreme Szenario). Der Kartendienst liefert dort leere Bilder, die sonst wie „trocken“ aussähen.
