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

/** Kapitel 1 – Hero */
export const hero = {
  eyebrow: 'Innovative Ideen für die Wasserwirtschaft',
  intro: 'Beratung für Siedlungswasserwirtschaft. Schwerpunkt Regenwasser und Starkregen.',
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

/** Kapitel 5 – Die Rolle */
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

/** Kapitel 6 – Arbeitsweise (3 bis 5 Schritte) */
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

/** Kapitel 7 – Leitfaden-Teaser */
export const guide = {
  eyebrow: 'Bald verfügbar',
  title: 'Der Starkregen-Leitfaden für Privathaushalte.',
  text: 'Was jeder Haushalt selbst tun kann. Kompakt und verständlich. [INFORMATION ERGÄNZEN]',
  badge: 'Demnächst verfügbar',
  buttonDisabled: 'Demnächst verfügbar',
  buttonBuy: 'Jetzt erhalten', // wird erst angezeigt, wenn ein Bezahlsystem angebunden ist
};

/** Kapitel 8 – Über uns */
export const about = {
  eyebrow: 'Über uns',
  title: 'Wer wir sind.',
  text: ['[INFORMATION ERGÄNZEN]'],
  imageAlt: '[INFORMATION ERGÄNZEN]',
};

/** Kapitel 9 – Kontakt */
export const contact = {
  eyebrow: 'Kontakt',
  title: 'Der Regen hört auf.',
  text: 'Die beste Zeit, über den nächsten zu sprechen, ist jetzt.',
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
  backHome: '← Zurück zur Startseite',
};

/** Kapitelnamen für Menü, Fortschrittsanzeige und Präsentationsmodus */
export const chapterTitles = {
  hero: 'Start',
  storm: 'Der Himmel zieht zu',
  path: 'Der Weg des Wassers',
  services: 'Leistungen',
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
