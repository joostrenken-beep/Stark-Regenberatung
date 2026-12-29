# stark! Regenberatung – One-Page-Website

Scroll-Reise in mehreren Kapiteln: der Weg eines Regentropfens, mit 3D-Szene (Three.js / React Three Fiber),
Kamerafahrten über GSAP ScrollTrigger und Präsentationsmodus für Termine mit Kommunen.

## Schnellstart

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # Produktions-Build nach dist/
npm run preview   # Build lokal ansehen
```

## Website pflegen – ohne Programmierkenntnisse

Die **Pflegeseite** liegt unter <https://joostrenken-beep.github.io/Stark-Regenberatung/pflege.html>
(nicht verlinkt, für Suchmaschinen gesperrt).

1. **Einmalig:** Auf der Pflegeseite „Verbindung einrichten“ → Anleitung folgen und einen GitHub-Zugangsschlüssel
   (Fine-grained Token, nur dieses Repository, nur „Contents: Read and write“) einfügen.
2. **Bearbeiten:** Links den Bereich wählen, Texte ändern. Listen (Leistungen, Schritte, Eckdaten …) lassen sich mit
   ↑ ↓ umsortieren, mit ✕ löschen und mit „+ Eintrag hinzufügen“ erweitern.
3. **Kapitel & Reihenfolge:** Kapitel verschieben oder ausblenden. Start bleibt vorn, Kontakt hinten; die 3D-Kamerafahrt
   passt sich an.
4. **Vorschau ansehen:** zeigt die Website mit dem Entwurf – nur im eigenen Browser.
5. **Veröffentlichen:** speichert `src/content/inhalt.json` im Repository. Die Website baut sich automatisch neu und ist
   nach etwa 2 Minuten aktuell. Jede Änderung ist in GitHub nachvollziehbar und kann zurückgenommen werden.

Gelb markierte Felder enthalten noch `[INFORMATION ERGÄNZEN]`. „Sicherung herunterladen/laden“ speichert den Stand als Datei.

## Wo ändere ich was?

| Was | Datei |
| --- | --- |
| **Alle Texte, Kapitel-Reihenfolge, Formspree-Adresse** | `src/content/inhalt.json` (am besten über die Pflegeseite) |
| Farben, Schriften, Abstände (Design-Tokens) | `src/config/tokens.ts` |
| Asset-Pfade, Liste der verfügbaren Kapitel | `src/config/site.ts` |
| Kamerafahrten, Regen, Wasserstand je Kapitel, Partikelzahlen | `src/config/scenes.ts` |
| Leitfaden / späteres Bezahlsystem | `src/config/products.ts`, `src/lib/commerce.ts` |
| Logo | `public/assets/logo.svg` (oder `logo.png`) |

**Ansprechpartner:** Name, Funktion und Qualifikation unter „Über uns“ eintragen, dann erscheint die Person. Für ein Foto
die Datei in `public/assets/` ablegen und in `src/config/site.ts` bei `aboutImage` eintragen.

**Referenzen:** Texte unter „Referenzen“ eintragen und das Kapitel unter „Kapitel & Reihenfolge“ einblenden.

**Vorschaubild beim Teilen:** `public/assets/vorschau.jpg` (1200 × 630), Texte in `index.html` (`og:`-Angaben).

Offene Inhalte sind mit `[INFORMATION ERGÄNZEN]` markiert und auf der Seite gelb hervorgehoben.

### Logo
Aus dem Original-Logo erzeugt und in `public/assets/` abgelegt:

- `logo-full.png` – komplettes Logo mit Schriftzug (transparent)
- `logo-mark.png` – nur das S-Symbol mit Farbverlauf (Kopfzeile, statische Variante)
- `logo.svg` – S-Symbol als Vektor mit zwei Farbflächen; wird im Hero als 3D-Objekt extrudiert,
  der Blauverlauf wird in 3D nachgebildet
- `public/favicon.png` – Favicon/App-Icon

Zum Austauschen Dateien mit gleichem Namen ersetzen. Die Markenfarben stehen in `src/config/tokens.ts`.

### Kontaktformular (Formspree)
1. Auf <https://formspree.io> ein Formular anlegen.
2. Auf der Pflegeseite unter „Einstellungen“ die Formspree-Adresse eintragen und veröffentlichen.
Solange die ID fehlt, zeigt das Formular einen Hinweis statt zu senden.

## Präsentationsmodus

| Taste | Funktion |
| --- | --- |
| `P` oder Button „Präsentation“ | Modus starten/beenden |
| `→` `↓` `Bild↓` `Leertaste` | nächstes Kapitel |
| `←` `↑` `Bild↑` | vorheriges Kapitel |
| `F` | Vollbild |
| `M` | Kapitelmenü |
| `Esc` | beenden |

## Deployment auf GitHub Pages

1. Im Repository: **Settings → Pages → Build and deployment → Source: „GitHub Actions“**.
2. Auf den Branch `main` pushen (oder unter **Actions → „Deploy auf GitHub Pages“ → Run workflow**).
3. Die Seite erscheint unter <https://joostrenken-beep.github.io/Stark-Regenberatung/>.

Der Workflow (`.github/workflows/deploy.yml`) setzt den Vite-`base`-Pfad automatisch auf den
Repository-Namen. Bei eigener Domain im Workflow `VITE_BASE: /` setzen.

## Technik & Performance

- Vite, React, TypeScript, Three.js mit @react-three/fiber/drei, GSAP + ScrollTrigger
- Vier Hintergrund-Ebenen: Partikel/Nebel · 3D-Regen + spiegelndes Wasser (Maus-Wellen) · Kamerafahrt · 3D-Logo
- Qualitätsstufen automatisch (`src/lib/quality.ts`): Handys/schwache Geräte → weniger Partikel,
  keine Echtzeit-Spiegelung, geringere Auflösung; zusätzlich dynamische Auflösung bei Ruckeln.
- `prefers-reduced-motion` oder Button „Animation aus“ → statische Variante ohne WebGL.
- Die 3D-Szene wird getrennt nachgeladen, Texte sind sofort sichtbar.
- Schriften (Inter, Space Grotesk) lokal gebündelt über Fontsource – kein Google-CDN, keine Tracker.
- Impressum und Datenschutz sind eigene Seiten (`impressum.html`, `datenschutz.html`).

## Struktur

```
src/
  content/inhalt.json alle Texte + Kapitel-Reihenfolge (über pflege.html bearbeitbar)
  content.ts          lädt inhalt.json (und den Vorschau-Entwurf)
  pflege/             Pflegeseite
  config/             tokens, site, scenes, products
  chapters/           ein Component je Kapitel
  components/         Header, Menü/Präsentation, Formular, Logo …
  scene/              3D: Himmel, Regen, Nebel, Stadt, Wasser, Logo, Kamera
  lib/                Scroll-Steuerung, Navigation, Qualität, Commerce
  pages/LegalPage.tsx Unterseiten
```
