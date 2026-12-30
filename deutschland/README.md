# Starkregen-Bericht Deutschland (Prototyp)

Zweite Website von stark! Regenberatung: Adresse eingeben, amtliche Wassertiefen auf der Karte sehen, Bericht als PDF kaufen.
Die Wassertiefen werden nicht neu berechnet. Quelle ist die Hinweiskarte Starkregengefahren des BKG (Lizenz dl-de/by-2-0).

    npm install
    npm test         # Tests mit simulierten Diensten
    npm run dev      # lokal unter http://localhost:8787
    npm run deploy   # Cloudflare Workers

## Aufbau
- `web/` Oberfläche, `src/app.js` Server (Adresssuche, Grundstückswahl auf der Karte, Kauf, Freigabe nach Zahlung)
- `web/ansicht.js` zeigt das PDF auf der Seite (pdf.js), `web/karte.js` die Karte. Beide werden getrennt geladen
- `src/berichtDaten.js` erstellt den Bericht im Browser des Kunden. So reicht der Gratis-Tarif von Cloudflare (10 ms Rechenzeit je Aufruf). Die Zahlung prüft der Server. Wer den öffentlichen Programmcode versteht, könnte sich trotzdem ohne Zahlung einen Bericht bauen.
- `src/hinweiskarte.js` liest die Karte aus: Legendenfarben werden zu Tiefenklassen, unbekannte Farben brechen ab
- `src/flurstueck.js` holt die Grundstücksgrenze aus den offenen ALKIS-Diensten der Länder (Suche über die Anschrift, sonst über den Adresspunkt)
- `src/einzugsgebiet.js` bestimmt aus dem amtlichen Geländemodell (DGM1 über Mapterhorn), von welchen Flächen Wasser zuläuft (Priority-Flood, 2-m-Raster auf 800 m, bei großen Gebieten 8 m auf 4 km)
- `src/worker.js` ist nur der Einstieg für Cloudflare, die Logik steht in `src/app.js`
- `src/bericht.js` PDF, `src/stripe.js` Stripe Checkout. Der Kauf steht in der Stripe-Session, es gibt keine eigene Datenbank.

## Bei Cloudflare einrichten (ohne geheime Schlüssel)
Workers & Pages → Create application → GitHub → dieses Repository, dann:
- Name `starkregen-deutschland`, Root directory `deutschland`
- Build command `npm run build`, Deploy command `npx wrangler deploy`

Danach wird jede Änderung auf `main` automatisch veröffentlicht.

## Vor dem Verkauf
1. Bericht mit echten Adressen gegen die Karte prüfen
2. Preis in `wrangler.jsonc` prüfen (`PREIS_CENT`), `DEMO` auf `0`, `wrangler secret put STRIPE_SECRET_KEY`
3. Impressum, Datenschutz, AGB und Widerrufsbelehrung ergänzen und rechtlich prüfen lassen. In Stripe unter „Customer emails“ den Versand für erfolgreiche Zahlungen einschalten: Damit geht die Rechnung samt Bestätigung zum Widerrufsrecht per E-Mail an den Kunden (nur im Live-Betrieb)
4. Adresssuche: Nominatim erlaubt höchstens 1 Anfrage pro Sekunde und keine Zusagen. Bei mehr Verkehr `GEOCODER` auf einen bezahlten, Nominatim-kompatiblen Dienst stellen. Auch jedes Antippen eines Grundstücks auf der Karte ist eine Anfrage
5. Katasterdienste von Hamburg, Schleswig-Holstein und Sachsen-Anhalt im Browser prüfen: Sie weisen Rechenzentren ab (`ungetestet` in `src/flurstueck.js`), samt Lizenz und Quellenvermerk. Antwortet ein Dienst nicht, entsteht der Bericht ohne Grenze und Zufluss.
6. Datenschutzerklärung: Der Browser des Kunden ruft BKG, Katasterdienste der Länder und Mapterhorn direkt ab, sie sehen dabei seine IP-Adresse
7. `noindex` in `web/index.html` entfernen

Bayern, Baden-Württemberg und das Saarland sind gesperrt (`LAENDER` in `src/hinweiskarte.js`), weil dort Daten fehlen (im Saarland das extreme Szenario). Der Kartendienst liefert dort leere Bilder, die sonst wie „trocken“ aussähen.
