# stark! Regenberatung – One-Page-Website

Scroll-Reise in 9 Kapiteln: der Weg eines Regentropfens, mit 3D-Szene (Three.js / React Three Fiber),
Kamerafahrten über GSAP ScrollTrigger und Präsentationsmodus für Termine mit Kommunen.

## Schnellstart

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # Produktions-Build nach dist/
npm run preview   # Build lokal ansehen
```

## Wo ändere ich was?

| Was | Datei |
| --- | --- |
| **Alle Texte** (auch Impressum/Datenschutz) | `src/content.ts` |
| Farben, Schriften, Abstände (Design-Tokens) | `src/config/tokens.ts` |
| Formspree-ID, Kapitelreihenfolge, Asset-Pfade | `src/config/site.ts` |
| Kamerafahrten, Regen, Wasserstand je Kapitel, Partikelzahlen | `src/config/scenes.ts` |
| Leitfaden / späteres Bezahlsystem | `src/config/products.ts`, `src/lib/commerce.ts` |
| Logo | `public/assets/logo.svg` (oder `logo.png`) |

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
2. In `src/config/site.ts` `DEINE_FORM_ID` durch die eigene ID ersetzen.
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
  content.ts          alle Texte
  config/             tokens, site, scenes, products
  chapters/           ein Component je Kapitel
  components/         Header, Menü/Präsentation, Formular, Logo …
  scene/              3D: Himmel, Regen, Nebel, Stadt, Wasser, Logo, Kamera
  lib/                Scroll-Steuerung, Navigation, Qualität, Commerce
  pages/LegalPage.tsx Unterseiten
```
