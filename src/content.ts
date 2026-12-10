/**
 * ============================================================================
 *  ALLE TEXTE DER WEBSITE
 * ============================================================================
 *  Hier können Sie jeden Text ändern, ohne Programmierkenntnisse.
 *
 *  So geht's:
 *  - Nur den Text zwischen den Anführungszeichen ändern: 'So wie hier.'
 *  - Steht im Text selbst ein Apostroph ('), dann den Text in `Backticks` setzen.
 *  - Kommas am Zeilenende stehen lassen.
 *  - Stellen mit [INFORMATION ERGÄNZEN] warten noch auf echte Inhalte.
 *  - Den Markennamen immer so schreiben: stark! Regenberatung
 * ============================================================================
 */

export const brand = {
  name: 'stark! Regenberatung',
  claim: ['60 Sekunden.', 'Ein Gedanke.', 'Zukunft gestalten.'],
  tagline: 'Innovative Ideen für die Wasserwirtschaft',
  logoAlt: 'stark! Regenberatung – Logo',
  region: 'Bremen und Niedersachsen',
};

export const ui = {
  skipLink: 'Zum Inhalt springen',
  chapterMenu: 'Kapitel',
  chapterMenuTitle: 'Kapitelübersicht',
  close: 'Schließen',
  contactCta: 'Kontakt',
  scrollHint: 'Scrollen',
  presentationStart: 'Präsentation',
  presentationHelp: '← → Kapitel · F Vollbild · M Menü · Esc Beenden',
  presentationActive: 'Präsentationsmodus',
  motionOff: 'Animation aus',
  motionOn: 'Animation an',
  chapterLabel: 'Kapitel',
};

/** Kapitel 1 – Hero (Claim und Tagline stehen bewusst erst im Kontaktbereich bzw. Footer) */
export const hero = {
  titleLines: ['stark!', 'Regenberatung'],
  intro: 'Beratung für Siedlungswasserwirtschaft. Für Kommunen und Behörden in Bremen und Niedersachsen.',
  topics: ['Regenwasser', 'Starkregen', 'Schwammstadt', 'Entwässerungskonzepte', 'Innovation'],
  topicsLabel: 'Themen',
  cta: 'Gespräch vereinbaren',
};

/** Kapitel 2 – Der Himmel zieht zu */
export const storm = {
  eyebrow: 'Der Himmel zieht zu',
  title: 'Starkregen trifft jede Kommune.',
  text: [
    'Nicht irgendwann. Nicht irgendwo anders.',
    'Die Frage ist nicht, ob es passiert. Sondern wie gut Sie vorbereitet sind.',
  ],
};

/** Kapitel 3 – Der Weg des Wassers (drei Etappen) */
export const waterPath = {
  eyebrow: 'Der Weg des Wassers',
  title: 'Wasser sucht sich seinen Weg.',
  beats: [
    { title: 'Vom Dach.', text: 'Es beginnt auf Dächern und in Fallrohren. Leise. Überall gleichzeitig.' },
    { title: 'Über die Straße.', text: 'Dann fließt es über Straßen, Gehwege und Einfahrten. Kanäle sind nicht für jedes Ereignis bemessen.' },
    { title: 'In die Fließwege.', text: 'Am Ende entscheidet das Gelände. Wer die Fließwege kennt, kann handeln. Bevor das Wasser steigt.' },
  ],
};

/** Kapitel 4 – Leistungen */
export const services = {
  eyebrow: 'Leistungen',
  title: 'Fünf Hebel. Ein Ziel.',
  intro: 'Entlang des Fließwegs: Hier setzen wir an.',
  items: [
    {
      id: 'regenwasser',
      title: 'Regenwassermanagement',
      text: 'Regenwasser zurückhalten, versickern, nutzen. Konzepte, die zum Ort passen.',
    },
    {
      id: 'starkregen',
      title: 'Starkregenvorsorge',
      text: 'Risiken erkennen, bevor sie teuer werden. Von der Analyse bis zur Maßnahme.',
    },
    {
      id: 'gep',
      title: 'Generalentwässerungspläne (GEP)',
      text: 'Wir erstellen Generalentwässerungspläne. Oder begleiten Sie fachlich bei der Erstellung.',
    },
    {
      id: 'arbeitsgruppen',
      title: 'Arbeitsgruppen Starkregen',
      text: 'Starkregen betrifft viele Ressorts. Wir leiten Arbeitsgruppen und halten den Faden.',
    },
    {
      id: 'koordination',
      title: 'Koordination Kommune & Auftragnehmer',
      text: 'Wir übersetzen zwischen Verwaltung und Auftragnehmer. Damit Anforderungen ankommen und Ergebnisse passen.',
    },
  ],
};

/** Kapitel 5 – Schwammstadt & grüne Themen */
export const sponge = {
  eyebrow: 'Schwammstadt',
  title: 'Die Stadt als Schwamm.',
  intro: 'Wasser nicht nur ableiten. Halten, versickern, verdunsten, nutzen. Grün ist Infrastruktur.',
  items: [
    {
      id: 'schwammstadt',
      title: 'Schwammstadt',
      text: 'Gründächer, Mulden, Bäume und offene Flächen nehmen Regen auf. Das entlastet Kanäle und kühlt die Stadt.',
    },
    {
      id: 'entwaesserungskonzepte',
      title: 'Entwässerungskonzepte',
      text: 'Konzepte, die Kanal, Oberfläche und Grün zusammendenken. Für Bestand und Neubaugebiete.',
    },
    {
      id: 'innovation',
      title: 'Innovation',
      text: 'Neue Werkzeuge, offene Daten, digitale Anwendungen. Damit Entscheidungen schneller und besser werden.',
    },
  ],
};

/** Kapitel 8 – Projekt Starkregen-Spiegel (Angaben aus dem Projekt-README / der App) */
export const spiegel = {
  eyebrow: 'Projekt',
  title: 'Starkregen-Spiegel.',
  text: 'Adresse eingeben. Sehen, wie Oberflächenwasser bei Starkregen über und um das Grundstück fließt, wo es sich sammelt und wie hoch es an der Hauswand stehen könnte.',
  facts: [
    'Gebiet: Stadt Osterholz-Scharmbeck, 147 km²',
    'Regen-Szenarien von 30 bis 80 mm in einer Stunde (KOSTRA-DWD-2020)',
    'Grundstücks-Steckbrief mit Selbstschutz-Tipps und PDF-Export',
    'Web-App für Handy und Desktop',
  ],
  disclaimer: 'Orientierungshilfe – keine amtliche Starkregengefahrenkarte, keine Haftung.',
  cta: 'Starkregen-Spiegel öffnen',
  ctaHint: '(öffnet die App in einem neuen Tab)',
  kommunen: 'Interesse an einem Starkregen-Spiegel für Ihre Kommune? Sprechen Sie uns an.',
  imageAlt: 'Bildschirmfoto des Starkregen-Spiegels auf dem Handy: Karte von Osterholz-Scharmbeck mit blau eingefärbten Fließwegen und Wasseransammlungen, Adresssuche und Regler für die Regenmenge.',
  imageCredit: 'Kartengrundlage: basemap.de © BKG, DGM1/ALKIS © LGLN (dl-de/by-2-0)',
};

/** Kapitel 6 – Die Rolle */
export const role = {
  eyebrow: 'Die Rolle',
  title: 'Das Bindeglied.',
  text: [
    'Kommune und Auftragnehmer sprechen oft unterschiedliche Sprachen.',
    'stark! Regenberatung steht dazwischen. Wir vermitteln, koordinieren und halten beide Seiten im Gespräch.',
  ],
  diagram: {
    left: { title: 'Kommune', sub: 'Ziele · Anforderungen' },
    center: { title: 'stark!', sub: 'Vermitteln · Koordinieren' },
    right: { title: 'Auftragnehmer', sub: 'Planung · Umsetzung' },
    toRight: 'Anforderungen',
    toLeft: 'Ergebnisse',
    ariaLabel:
      'Grafik: stark! Regenberatung steht in der Mitte und verbindet die Kommune auf der linken Seite mit dem Auftragnehmer auf der rechten Seite. Informationen fließen in beide Richtungen.',
  },
};

/** Kapitel 7 – Arbeitsweise (3 bis 5 Schritte) */
export const process = {
  eyebrow: 'Arbeitsweise',
  title: 'So arbeiten wir.',
  intro: '[INFORMATION ERGÄNZEN]',
  steps: [
    { title: '[INFORMATION ERGÄNZEN]', text: '[INFORMATION ERGÄNZEN]' },
    { title: '[INFORMATION ERGÄNZEN]', text: '[INFORMATION ERGÄNZEN]' },
    { title: '[INFORMATION ERGÄNZEN]', text: '[INFORMATION ERGÄNZEN]' },
    { title: '[INFORMATION ERGÄNZEN]', text: '[INFORMATION ERGÄNZEN]' },
  ],
};

/** Kapitel 9 – Leitfaden-Teaser */
export const guide = {
  eyebrow: 'Bald verfügbar',
  title: 'Der Starkregen-Leitfaden für Privathaushalte.',
  text: 'Was jeder Haushalt selbst tun kann. Kompakt und verständlich. [INFORMATION ERGÄNZEN]',
  badge: 'Demnächst verfügbar',
  buttonDisabled: 'Demnächst verfügbar',
  buttonBuy: 'Jetzt erhalten', // wird erst angezeigt, wenn ein Bezahlsystem angebunden ist
};

/** Kapitel 10 – Über uns */
export const about = {
  eyebrow: 'Über uns',
  title: 'Wer wir sind.',
  text: ['[INFORMATION ERGÄNZEN]'],
  imageAlt: '[INFORMATION ERGÄNZEN]',
};

/** Kapitel 11 – Kontakt */
export const contact = {
  eyebrow: 'Kontakt',
  title: 'Der Regen hört auf.',
  text: 'Die beste Zeit, über den nächsten zu sprechen, ist jetzt.',
  closingClaim: ['60 Sekunden.', 'Ein Gedanke.', 'Zukunft gestalten.'],
  regionLabel: 'Region',
  details: {
    email: '[INFORMATION ERGÄNZEN]',
    phone: '[INFORMATION ERGÄNZEN]',
    address: '[INFORMATION ERGÄNZEN]',
  },
  detailLabels: { email: 'E-Mail', phone: 'Telefon', address: 'Anschrift' },
  form: {
    name: 'Name',
    organization: 'Kommune / Behörde',
    email: 'E-Mail',
    phone: 'Telefon (optional)',
    message: 'Ihre Nachricht',
    privacy: 'Ich habe die Datenschutzerklärung gelesen und bin mit der Verarbeitung meiner Angaben zur Beantwortung meiner Anfrage einverstanden.',
    privacyLink: 'Datenschutzerklärung',
    submit: 'Nachricht senden',
    sending: 'Wird gesendet …',
    success: 'Danke. Ihre Nachricht ist angekommen. Wir melden uns.',
    error: 'Das hat nicht geklappt. Bitte versuchen Sie es erneut oder schreiben Sie uns direkt.',
    notConfigured: 'Das Formular ist noch nicht eingerichtet (Formspree-ID fehlt).',
    required: 'Pflichtfeld',
    errors: {
      name: 'Bitte geben Sie Ihren Namen an.',
      email: 'Bitte geben Sie eine gültige E-Mail-Adresse an.',
      message: 'Bitte schreiben Sie uns eine kurze Nachricht (mindestens 10 Zeichen).',
      privacy: 'Bitte stimmen Sie der Datenschutzerklärung zu.',
    },
  },
};

export const footer = {
  imprint: 'Impressum',
  privacy: 'Datenschutz',
  copyright: `© ${new Date().getFullYear()} stark! Regenberatung`,
  tagline: 'Innovative Ideen für die Wasserwirtschaft',
  backHome: '← Zurück zur Startseite',
};

/** Kapitelnamen für Menü, Fortschrittsanzeige und Präsentationsmodus */
export const chapterTitles = {
  hero: 'Start',
  storm: 'Der Himmel zieht zu',
  path: 'Der Weg des Wassers',
  services: 'Leistungen',
  sponge: 'Schwammstadt',
  spiegel: 'Starkregen-Spiegel',
  role: 'Die Rolle',
  process: 'Arbeitsweise',
  guide: 'Leitfaden',
  about: 'Über uns',
  contact: 'Kontakt',
};

/** Unterseiten. Platzhalter – bitte rechtlich prüfen lassen. */
export const legal = {
  impressum: {
    title: 'Impressum',
    sections: [
      { heading: 'Angaben gemäß § 5 DDG', body: ['stark! Regenberatung', '[INFORMATION ERGÄNZEN: Inhaber/in bzw. Rechtsform]', '[INFORMATION ERGÄNZEN: Straße, Hausnummer]', '[INFORMATION ERGÄNZEN: PLZ, Ort]'] },
      { heading: 'Kontakt', body: ['Telefon: [INFORMATION ERGÄNZEN]', 'E-Mail: [INFORMATION ERGÄNZEN]'] },
      { heading: 'Umsatzsteuer-ID', body: ['[INFORMATION ERGÄNZEN]'] },
      { heading: 'Berufsbezeichnung und berufsrechtliche Regelungen', body: ['[INFORMATION ERGÄNZEN, falls zutreffend]'] },
      { heading: 'Verantwortlich für den Inhalt', body: ['[INFORMATION ERGÄNZEN]'] },
    ],
  },
  datenschutz: {
    title: 'Datenschutzerklärung',
    sections: [
      { heading: '1. Verantwortliche Stelle', body: ['[INFORMATION ERGÄNZEN: Name, Anschrift, E-Mail]'] },
      { heading: '2. Hosting', body: ['Diese Website wird über GitHub Pages bereitgestellt. [INFORMATION ERGÄNZEN: Angaben zu Anbieter, Server-Logs, Rechtsgrundlage und Drittlandübermittlung]'] },
      { heading: '3. Kontaktformular', body: ['Für das Kontaktformular nutzen wir den Dienst Formspree. Ihre Angaben werden zur Bearbeitung Ihrer Anfrage übermittelt. [INFORMATION ERGÄNZEN: Anbieter, Zweck, Rechtsgrundlage, Speicherdauer, Drittlandübermittlung]'] },
      { heading: '4. Schriftarten', body: ['Schriftarten werden lokal von diesem Server geladen. Es findet keine Verbindung zu externen Schrift-Anbietern statt.'] },
      { heading: '5. Cookies und Tracking', body: ['Diese Website setzt keine Tracking-Dienste ein. [INFORMATION ERGÄNZEN: bitte prüfen und bestätigen]'] },
      { heading: '6. Ihre Rechte', body: ['[INFORMATION ERGÄNZEN: Auskunft, Berichtigung, Löschung, Einschränkung, Widerspruch, Datenübertragbarkeit, Beschwerderecht bei der Aufsichtsbehörde]'] },
    ],
  },
};
