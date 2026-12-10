import { chapterTitles } from '../content';

/**
 * Formspree-Endpoint für das Kontaktformular.
 * 1. Auf https://formspree.io ein Formular anlegen.
 * 2. Die Form-ID (z. B. "xyzabcd") hier statt DEINE_FORM_ID eintragen.
 */
export const FORMSPREE_ENDPOINT = 'https://formspree.io/f/DEINE_FORM_ID';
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
  /** Optionales Teamfoto für „Über uns“ – null = kein Bild */
  aboutImage: null as string | null,
};

/** Externe Links */
export const links = {
  starkregenSpiegel: 'https://joostrenken-beep.github.io/starkregen-spiegel/',
};

export const pages = {
  home: base,
  impressum: `${base}impressum.html`,
  datenschutz: `${base}datenschutz.html`,
};

/** Reihenfolge der Kapitel. Die id ist zugleich der Anker (#id) in der URL. */
export const chapters = [
  { id: 'start', title: chapterTitles.hero },
  { id: 'himmel', title: chapterTitles.storm },
  { id: 'weg-des-wassers', title: chapterTitles.path },
  { id: 'leistungen', title: chapterTitles.services },
  { id: 'schwammstadt', title: chapterTitles.sponge },
  { id: 'rolle', title: chapterTitles.role },
  { id: 'arbeitsweise', title: chapterTitles.process },
  { id: 'starkregen-spiegel', title: chapterTitles.spiegel },
  { id: 'leitfaden', title: chapterTitles.guide },
  { id: 'ueber-uns', title: chapterTitles.about },
  { id: 'kontakt', title: chapterTitles.contact },
] as const;

export type ChapterId = (typeof chapters)[number]['id'];
