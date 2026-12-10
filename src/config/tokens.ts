/**
 * DESIGN-TOKENS – die einzige Stelle, an der Farben, Schriften, Abstände und
 * Radien definiert werden. Sie werden beim Start als CSS-Variablen (--color-…)
 * gesetzt und gleichzeitig von der 3D-Szene (Three.js) gelesen.
 *
 * Die Markenfarben sind aus der Logo-Datei (public/assets/logo-full.png) abgenommen.
 */
export const colors = {
  /** Dunkles Blau-Anthrazit aus dem Logo (oberer Bogen, „Regenberatung“) */
  brandDark: '#364550',
  /** Hellblau aus dem Logo (heller Anfang des Verlaufs, Regenlinien) */
  brandLight: '#5BA3D6',
  /** Kräftiges Blau aus dem Logo (Ende des Verlaufs, „Stark!“) */
  brandBlue: '#3A6FB0',
  /** Frisches Grün – Akzent für Nachhaltigkeit */
  accent: '#3DDC84',

  /** Abgeleitete Töne */
  ink: '#041327', // tiefster Hintergrund
  night: '#071C38', // Hintergrund Abschnitte
  deep: '#0E3A70',
  mist: '#BFD9EE',
  text: '#F3F8FC', // Fließtext auf dunkel (Kontrast > 12:1 auf ink)
  textMuted: '#B4C8DC', // Nebentext auf dunkel (Kontrast > 7:1 auf ink)
  textOnLight: '#06172E',
  danger: '#FF8A8A',
  success: '#3DDC84',

  /** Flächen hinter Text (halbtransparent für Lesbarkeit) */
  panel: 'rgba(5, 20, 42, 0.62)',
  panelSolid: 'rgba(5, 20, 42, 0.9)',
  panelBorder: 'rgba(191, 217, 238, 0.16)',
} as const;

/** Farben der 3D-Szene (Himmel, Wasser, Stadt) */
export const sceneColors = {
  skyTopCalm: '#0A2A55',
  skyHorizonCalm: '#2E6FA8',
  skyTopStorm: '#0B1626',
  skyHorizonStorm: '#3B4B5E',
  skyTopClear: '#1E6FC2',
  skyHorizonClear: '#BFE3F7',
  water: '#0F4C81',
  waterDeep: '#06223F',
  ground: '#22303F',
  street: '#10161E',
  house: '#3A5068',
  roof: '#24384D',
  greenRoof: '#4E8F5B', // Gründächer (Schwammstadt)
  groundGreenTint: '#B8E0C0', // Tönung des Bodens, wenn die Stadt grün wird
  tree: '#3E9A5C',
  trunk: '#4A3A2C',
  rain: '#CFE6F7',
  flow: colors.brandLight,
  station: colors.accent,
} as const;

export const fonts = {
  display: "'Space Grotesk Variable', 'Segoe UI', system-ui, sans-serif",
  body: "'Inter Variable', 'Segoe UI', system-ui, sans-serif",
} as const;

export const radii = { sm: '8px', md: '16px', lg: '28px', pill: '999px' } as const;

export const space = {
  xs: '0.5rem',
  sm: '1rem',
  md: '1.5rem',
  lg: '2.5rem',
  xl: '4rem',
  xxl: '7rem',
} as const;

export const motion = {
  easeOut: 'cubic-bezier(0.16, 1, 0.3, 1)',
  durFast: '180ms',
  durBase: '420ms',
} as const;

function kebab(s: string) {
  return s.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());
}

/** Schreibt alle Tokens als CSS-Variablen auf :root. */
export function applyTokens(root: HTMLElement = document.documentElement) {
  const groups: Record<string, Record<string, string>> = { color: colors, font: fonts, radius: radii, space, motion };
  for (const [prefix, group] of Object.entries(groups)) {
    for (const [k, v] of Object.entries(group)) root.style.setProperty(`--${prefix}-${kebab(k)}`, v);
  }
}
