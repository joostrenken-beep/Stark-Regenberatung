import { assets } from '../config/site';

/**
 * Sucht die Logo-Datei in /public/assets (Reihenfolge siehe config/site.ts).
 * Fehlt sie, wird ein Platzhalter verwendet. Das Ergebnis wird zwischengespeichert.
 */
export type LogoSource = { kind: 'svg'; url: string; text: string } | { kind: 'png'; url: string } | { kind: 'placeholder' };

const pending: Partial<Record<'2d' | '3d', Promise<LogoSource>>> = {};

export function resolveLogo(use: '2d' | '3d' = '2d'): Promise<LogoSource> {
  const cached = pending[use];
  if (cached) return cached;
  const p = (async (): Promise<LogoSource> => {
    for (const url of use === '3d' ? assets.logo3d : assets.logo2d) {
      try {
        const res = await fetch(url, { cache: 'force-cache' });
        if (!res.ok) continue;
        const type = res.headers.get('content-type') ?? '';
        if (url.endsWith('.svg')) {
          const text = await res.text();
          // Dev-Server liefert bei fehlender Datei index.html → prüfen, ob es wirklich SVG ist
          if (text.includes('<svg')) return { kind: 'svg', url, text };
        } else if (type.startsWith('image/')) {
          return { kind: 'png', url };
        }
      } catch {
        /* nächste Datei versuchen */
      }
    }
    return { kind: 'placeholder' };
  })();
  pending[use] = p;
  return p;
}
