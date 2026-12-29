import { chapterList, settings } from '../content';

/**
 * Formspree-Endpoint für das Kontaktformular.
 * 1. Auf https://formspree.io ein Formular anlegen.
 * 2. Die Form-ID (z. B. "xyzabcd") hier statt DEINE_FORM_ID eintragen.
 */
export const FORMSPREE_ENDPOINT = settings.formspreeEndpoint; // in inhalt.json → einstellungen
export const isFormConfigured = () => !FORMSPREE_ENDPOINT.includes('DEINE_FORM_ID');

/** Pfade zu Assets (liegen in /public). Basis-Pfad für GitHub Pages wird automatisch ergänzt. */
const base = import.meta.env.BASE_URL;
export const assets = {
  /** Logo für die 3D-Szene: SVG wird extrudiert, sonst PNG als Fläche, sonst Platzhalter */
  logo3d: [`${base}assets/logo.svg`, `${base}assets/logo-mark.png`, `${base}assets/logo.png`],
  /** Logo für Kopfzeile & Co. (2D): freigestelltes S mit Farbverlauf */
  logo2d: [`${base}assets/logo-mark.png`, `${base}assets/logo.svg`, `${base}assets/logo.png`],
  /** komplettes Logo mit Schriftzug (z. B. für Drucksachen/Unterseiten) */
  logoFull: `${base}assets/logo-full.png`,
  /** Bildschirmfoto des Starkregen-Spiegels */
  spiegelScreenshot: `${base}assets/starkregen-spiegel.jpg`,
  /** Optionales Porträt in „Über uns“ (erscheint neben dem Namen) – null = kein Bild */
  aboutImage: null as string | null,
};

/** Externe Links (in inhalt.json → einstellungen) */
export const links = {
  starkregenSpiegel: settings.starkregenSpiegelUrl,
};

export const pages = {
  home: base,
  impressum: `${base}impressum.html`,
  datenschutz: `${base}datenschutz.html`,
};

/** Alle Kapitel, die es gibt (Komponenten siehe App.tsx). */
export const ALL_CHAPTER_IDS = [
  'start',
  'himmel',
  'weg-des-wassers',
  'leistungen',
  'schwammstadt',
  'rolle',
  'arbeitsweise',
  'starkregen-spiegel',
  'referenzen',
  'leitfaden',
  'ueber-uns',
  'kontakt',
] as const;
export type ChapterId = (typeof ALL_CHAPTER_IDS)[number];

/**
 * Sichtbare Kapitel in der Reihenfolge aus inhalt.json → kapitel.
 * „start“ steht immer vorn, „kontakt“ immer hinten (die Wetter-Geschichte beginnt
 * und endet dort). Die id ist zugleich der Anker (#id) in der URL.
 */
export const chapters: { id: ChapterId; title: string }[] = (() => {
  const known = new Set<string>(ALL_CHAPTER_IDS);
  const list = chapterList.filter((c) => known.has(c.id) && (c.sichtbar || c.id === 'start' || c.id === 'kontakt'));
  const middle = list.filter((c) => c.id !== 'start' && c.id !== 'kontakt');
  const find = (id: string) => chapterList.find((c) => c.id === id);
  return [
    { id: 'start' as ChapterId, title: find('start')?.titel ?? 'Start' },
    ...middle.map((c) => ({ id: c.id as ChapterId, title: c.titel })),
    { id: 'kontakt' as ChapterId, title: find('kontakt')?.titel ?? 'Kontakt' },
  ];
})();

