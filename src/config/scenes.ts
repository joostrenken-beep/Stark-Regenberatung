/**
 * ZENTRALE SZENEN-KONFIGURATION
 *
 * Die Scroll-Position wird in einen Wert `s` übersetzt:
 *   s = 0  → Kapitel 1 beginnt, s = 1 → Kapitel 2 beginnt, … s = 10 → Kontakt.
 * Zwischen zwei Keyframes wird weich interpoliert. Zusätzliche Keyframes
 * (z. B. at: 2.5) erzeugen Kamerafahrten innerhalb eines Kapitels.
 */
export type Vec3 = [number, number, number];

export interface SceneKeyframe {
  at: number;
  /** Kameraposition */
  cam: Vec3;
  /** Blickpunkt */
  look: Vec3;
  /** Regenintensität 0–1 */
  rain: number;
  /** Wasserspiegel (y). Boden liegt bei 0. */
  water: number;
  /** 0 = ruhiger Abendhimmel, 1 = Unwetter, Werte < 0 → klarer Himmel (bis -1) */
  storm: number;
  /** Nebeldichte */
  fog: number;
  /** Sichtbarkeit der animierten Fließwege 0–1 */
  flow: number;
  /** Sichtbarkeit der Leistungs-Stationen 0–1 */
  stations: number;
  /** Schwammstadt: 0 = grau, 1 = Bäume gewachsen, Gründächer */
  green: number;
  /** Logo: Größe (0 = ausgeblendet) und Position relativ zum Bildausschnitt (-0.5…0.5) */
  logo: { scale: number; x: number; y: number; mx: number; my: number };
}

const noLogo = { scale: 0, x: 0.25, y: 0, mx: 0, my: 0.22 };

export const keyframes: SceneKeyframe[] = [
  // 1 Hero – über den Wolken, das Logo schwebt
  { at: 0, cam: [0, 34, 70], look: [0, 36, 0], rain: 0.12, water: -1, storm: 0, fog: 0.006, flow: 0, stations: 0, green: 0, logo: { scale: 1, x: 0.24, y: 0.02, mx: 0.26, my: 0.33 } },
  // 2 Der Himmel zieht zu
  { at: 1, cam: [0, 30, 44], look: [0, 16, -20], rain: 0.65, water: -1, storm: 1, fog: 0.012, flow: 0, stations: 0, green: 0, logo: noLogo },
  // 3 Der Weg des Wassers – Dach → Straße → Fließwege
  { at: 2, cam: [9, 11, 10], look: [0, 5, -6], rain: 1, water: -0.6, storm: 1, fog: 0.014, flow: 0.2, stations: 0, green: 0, logo: noLogo },
  { at: 2.35, cam: [3.5, 3.2, -12], look: [0, 0.6, -34], rain: 1, water: -0.05, storm: 1, fog: 0.014, flow: 0.7, stations: 0, green: 0, logo: noLogo },
  { at: 2.7, cam: [-7, 4.5, -44], look: [-1, 0, -72], rain: 0.95, water: 0.3, storm: 1, fog: 0.013, flow: 1, stations: 0, green: 0, logo: noLogo },
  // 4 Leistungen – Stationen am Fließweg
  { at: 3, cam: [-5, 6, -50], look: [0, 0.5, -82], rain: 0.8, water: 0.45, storm: 0.9, fog: 0.012, flow: 1, stations: 1, green: 0, logo: noLogo },
  { at: 3.85, cam: [4, 7, -104], look: [0, 0.5, -136], rain: 0.7, water: 0.45, storm: 0.85, fog: 0.011, flow: 1, stations: 1, green: 0, logo: noLogo },
  // 5 Schwammstadt – Bäume wachsen, Dächer werden grün, das Wasser sinkt
  { at: 4, cam: [22, 20, -20], look: [0, 1, -50], rain: 0.55, water: 0.4, storm: 0.7, fog: 0.009, flow: 0.7, stations: 0, green: 0.15, logo: noLogo },
  { at: 4.6, cam: [-18, 16, -40], look: [0, 1, -70], rain: 0.45, water: 0.05, storm: 0.5, fog: 0.008, flow: 0.25, stations: 0, green: 1, logo: noLogo },
  // 6 Die Rolle – Luftbild
  { at: 5, cam: [28, 48, -60], look: [0, 0, -78], rain: 0.4, water: 0.05, storm: 0.45, fog: 0.007, flow: 0.2, stations: 0, green: 1, logo: noLogo },
  // 7 Arbeitsweise
  { at: 6, cam: [-34, 40, -96], look: [0, 0, -66], rain: 0.3, water: 0.08, storm: 0.35, fog: 0.007, flow: 0.15, stations: 0, green: 1, logo: noLogo },
  // 8 Starkregen-Spiegel – Blick von oben auf die Fließwege
  { at: 7, cam: [6, 70, -64], look: [0, 0, -70], rain: 0.25, water: 0.08, storm: 0.3, fog: 0.005, flow: 1, stations: 0, green: 1, logo: noLogo },
  // 9 Leitfaden
  { at: 8, cam: [-22, 24, -26], look: [0, 2, -56], rain: 0.2, water: 0.1, storm: 0.2, fog: 0.006, flow: 0.2, stations: 0, green: 1, logo: noLogo },
  // 10 Über uns – es klart auf
  { at: 9, cam: [-20, 13, -150], look: [0, 2, -96], rain: 0.08, water: 0.2, storm: 0, fog: 0.005, flow: 0.1, stations: 0, green: 1, logo: noLogo },
  // 11 Kontakt – Regen hört auf, Wasser beruhigt sich, Logo kehrt klein zurück
  { at: 10, cam: [0, 3.4, -182], look: [0, 4.2, -100], rain: 0, water: 0.3, storm: -1, fog: 0.004, flow: 0, stations: 0, green: 1, logo: { scale: 0.34, x: 0, y: 0.31, mx: 0, my: 0.36 } },
  // beim Weiterscrollen im Kontaktbereich tritt das Logo zurück
  { at: 10.45, cam: [0, 3.4, -182], look: [0, 4.2, -100], rain: 0, water: 0.3, storm: -1, fog: 0.004, flow: 0, stations: 0, green: 1, logo: { scale: 0, x: 0, y: 0.31, mx: 0, my: 0.36 } },
];

/** Lage (z) der fünf Leistungs-Stationen entlang des Fließwegs */
export const stationZ = [-66, -78, -90, -102, -114];

/** Qualitätsstufen: Partikelzahlen und Effekte je Gerät */
export type QualityTier = 'high' | 'low' | 'static';

export const qualitySettings = {
  high: { rainDrops: 9000, mist: 1400, dpr: [1, 1.75] as [number, number], reflection: true, antialias: true, houses: 64, trees: 140 },
  low: { rainDrops: 2600, mist: 420, dpr: [1, 1.25] as [number, number], reflection: false, antialias: false, houses: 40, trees: 70 },
} as const;
