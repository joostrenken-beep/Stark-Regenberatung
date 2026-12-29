import { chapters, type ChapterId } from './site';
import { services } from '../content';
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

/**
 * Szenen je Kapitel. `at` ist die Position innerhalb des Kapitels (0 = Kapitelanfang,
 * 0.5 = Mitte). Werden Kapitel in der Pflegeseite umsortiert oder ausgeblendet,
 * folgt die Kamerafahrt automatisch der neuen Reihenfolge.
 */
export const chapterScenes: Record<ChapterId, SceneKeyframe[]> = {
  'start': [
    { at: 0, cam: [0, 34, 70], look: [0, 36, 0], rain: 0.12, water: -1, storm: 0, fog: 0.006, flow: 0, stations: 0, green: 0, logo: { scale: 1, x: 0.24, y: 0.02, mx: 0.26, my: 0.33 } },
  ],
  'himmel': [
    { at: 0, cam: [0, 30, 44], look: [0, 16, -20], rain: 0.65, water: -1, storm: 1, fog: 0.012, flow: 0, stations: 0, green: 0, logo: noLogo },
  ],
  'weg-des-wassers': [
    { at: 0, cam: [9, 11, 10], look: [0, 5, -6], rain: 1, water: -0.6, storm: 1, fog: 0.014, flow: 0.2, stations: 0, green: 0, logo: noLogo },
    { at: 0.35, cam: [3.5, 3.2, -12], look: [0, 0.6, -34], rain: 1, water: -0.05, storm: 1, fog: 0.014, flow: 0.7, stations: 0, green: 0, logo: noLogo },
    { at: 0.7, cam: [-7, 4.5, -44], look: [-1, 0, -72], rain: 0.95, water: 0.3, storm: 1, fog: 0.013, flow: 1, stations: 0, green: 0, logo: noLogo },
  ],
  'leistungen': [
    { at: 0, cam: [-5, 6, -50], look: [0, 0.5, -82], rain: 0.8, water: 0.45, storm: 0.9, fog: 0.012, flow: 1, stations: 1, green: 0, logo: noLogo },
    { at: 0.85, cam: [4, 7, -104], look: [0, 0.5, -136], rain: 0.7, water: 0.45, storm: 0.85, fog: 0.011, flow: 1, stations: 1, green: 0, logo: noLogo },
  ],
  'schwammstadt': [
    { at: 0, cam: [22, 20, -20], look: [0, 1, -50], rain: 0.55, water: 0.4, storm: 0.7, fog: 0.009, flow: 0.7, stations: 0, green: 0.15, logo: noLogo },
    { at: 0.6, cam: [-18, 16, -40], look: [0, 1, -70], rain: 0.45, water: 0.05, storm: 0.5, fog: 0.008, flow: 0.25, stations: 0, green: 1, logo: noLogo },
  ],
  'rolle': [
    { at: 0, cam: [28, 48, -60], look: [0, 0, -78], rain: 0.4, water: 0.05, storm: 0.45, fog: 0.007, flow: 0.2, stations: 0, green: 1, logo: noLogo },
  ],
  'arbeitsweise': [
    { at: 0, cam: [-34, 40, -96], look: [0, 0, -66], rain: 0.3, water: 0.08, storm: 0.35, fog: 0.007, flow: 0.15, stations: 0, green: 1, logo: noLogo },
  ],
  'starkregen-spiegel': [
    { at: 0, cam: [6, 70, -64], look: [0, 0, -70], rain: 0.25, water: 0.08, storm: 0.3, fog: 0.005, flow: 1, stations: 0, green: 1, logo: noLogo },
  ],
  'referenzen': [
    { at: 0, cam: [30, 30, -44], look: [0, 1, -72], rain: 0.22, water: 0.1, storm: 0.25, fog: 0.006, flow: 0.4, stations: 0, green: 1, logo: noLogo },
  ],
  'leitfaden': [
    { at: 0, cam: [-22, 24, -26], look: [0, 2, -56], rain: 0.2, water: 0.1, storm: 0.2, fog: 0.006, flow: 0.2, stations: 0, green: 1, logo: noLogo },
  ],
  'ueber-uns': [
    { at: 0, cam: [-20, 13, -150], look: [0, 2, -96], rain: 0.08, water: 0.2, storm: 0, fog: 0.005, flow: 0.1, stations: 0, green: 1, logo: noLogo },
  ],
  'kontakt': [
    { at: 0, cam: [0, 3.4, -182], look: [0, 4.2, -100], rain: 0, water: 0.3, storm: -1, fog: 0.004, flow: 0, stations: 0, green: 1, logo: { scale: 0.3, x: 0, y: 0.32, mx: 0, my: 0.36 } },
    // Logo ist weg, bevor der Claim beim Weiterscrollen dahinter gerät
    { at: 0.04, cam: [0, 3.4, -182], look: [0, 4.2, -100], rain: 0, water: 0.3, storm: -1, fog: 0.004, flow: 0, stations: 0, green: 1, logo: { scale: 0, x: 0, y: 0.31, mx: 0, my: 0.36 } },
  ],
};

/** Absolute Keyframes für die aktuelle Kapitelreihenfolge (s = Kapitelindex + at). */
export const keyframes: SceneKeyframe[] = chapters.flatMap((c, i) => chapterScenes[c.id].map((k) => ({ ...k, at: i + k.at })));

/** Lage (z) der Leistungs-Stationen entlang des Fließwegs – eine je Leistung in inhalt.json */
export const stationZ = services.items.map((_, i, all) => -66 - i * (54 / Math.max(1, all.length - 1)));

/** Qualitätsstufen: Partikelzahlen und Effekte je Gerät */
export type QualityTier = 'high' | 'low' | 'static';

export const qualitySettings = {
  high: { rainDrops: 9000, mist: 1400, dpr: [1, 1.75] as [number, number], reflection: true, antialias: true, houses: 64, trees: 140 },
  low: { rainDrops: 2600, mist: 420, dpr: [1, 1.25] as [number, number], reflection: false, antialias: false, houses: 40, trees: 70 },
} as const;
