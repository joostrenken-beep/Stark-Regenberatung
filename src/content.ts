/**
 * ============================================================================
 *  TEXTE DER WEBSITE
 * ============================================================================
 *  Alle Texte und die Reihenfolge der Kapitel stehen in src/content/inhalt.json.
 *  Bequem bearbeiten: Pflegeseite …/pflege.html (siehe README, „Website pflegen“).
 *
 *  Vorschau: Die Pflegeseite legt einen Entwurf im Browser ab und öffnet die
 *  Website mit ?vorschau=1 – dann wird der Entwurf statt der veröffentlichten
 *  Fassung angezeigt (nur in diesem Browser, für niemanden sonst).
 * ============================================================================
 */
import published from './content/inhalt.json';

export type Inhalt = typeof published;
export const DRAFT_KEY = 'stark-pflege-entwurf';

function loadDraft(): Inhalt | null {
  if (typeof window === 'undefined') return null;
  try {
    if (!new URLSearchParams(window.location.search).has('vorschau')) return null;
    const raw = localStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as Inhalt) : null;
  } catch {
    return null;
  }
}

const draft = loadDraft();
export const isPreview = draft !== null;
const data: Inhalt = draft ?? published;

const year = String(new Date().getFullYear());
const withYear = (s: string) => s.replaceAll('{jahr}', year);

export const settings = data.einstellungen;
export const chapterList = data.kapitel;
export const brand = data.brand;
export const ui = data.ui;
export const hero = data.hero;
export const storm = data.storm;
export const waterPath = data.waterPath;
export const services = data.services;
export const sponge = data.sponge;
export const role = data.role;
export const process = data.process;
export const spiegel = data.spiegel;
// `??`: ältere Entwürfe aus der Pflegeseite kennen neue Bereiche noch nicht
export const references = data.references ?? published.references;
export const guide = data.guide;
export const about = data.about;
export const contact = data.contact;
export const footer = { ...data.footer, copyright: withYear(data.footer.copyright) };
export const legal = data.legal;
