import type { JSX } from 'react';

/** Schlichte Linien-Icons für die Leistungen (dekorativ, daher aria-hidden). */
const common = { width: 44, height: 44, viewBox: '0 0 48 48', fill: 'none', stroke: 'currentColor', strokeWidth: 2.2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true, className: 'service-icon' };

export const serviceIcons: Record<string, JSX.Element> = {
  regenwasser: (
    <svg {...common}>
      <path d="M24 6c6 8 11 14 11 20a11 11 0 0 1-22 0c0-6 5-12 11-20z" />
      <path d="M18 28a6 6 0 0 0 6 6" />
    </svg>
  ),
  starkregen: (
    <svg {...common}>
      <path d="M14 26a8 8 0 0 1 1-16 11 11 0 0 1 21 3 7 7 0 0 1-1 13z" />
      <path d="M16 32l-3 8M24 32l-3 8M32 32l-3 8" />
    </svg>
  ),
  gep: (
    <svg {...common}>
      <path d="M8 10l10-4 12 4 10-4v32l-10 4-12-4-10 4z" />
      <path d="M18 6v32M30 10v32" />
      <path d="M11 22c4 0 5 6 10 6s6-8 11-8 5 4 6 4" />
    </svg>
  ),
  arbeitsgruppen: (
    <svg {...common}>
      <circle cx="24" cy="15" r="5" />
      <circle cx="11" cy="21" r="4" />
      <circle cx="37" cy="21" r="4" />
      <path d="M15 38a9 9 0 0 1 18 0M4 36a7 7 0 0 1 10-6M44 36a7 7 0 0 0-10-6" />
    </svg>
  ),
  schwammstadt: (
    <svg {...common}>
      <path d="M24 42V24" />
      <path d="M24 26c-8 0-12-6-12-12 6 0 12 4 12 12zM24 22c0-8 5-13 12-13 0 7-5 13-12 13z" />
      <path d="M8 42h32" />
      <path d="M12 38c2-2 4-2 6 0M30 38c2-2 4-2 6 0" />
    </svg>
  ),
  entwaesserungskonzepte: (
    <svg {...common}>
      <path d="M6 14h14v8h8v8h14" />
      <path d="M6 20h8M28 36h14" strokeDasharray="2 4" />
      <circle cx="20" cy="14" r="2.5" />
      <circle cx="28" cy="30" r="2.5" />
      <path d="M38 8c2 3 4 5 4 7a4 4 0 0 1-8 0c0-2 2-4 4-7z" />
    </svg>
  ),
  innovation: (
    <svg {...common}>
      <path d="M18 34a12 12 0 1 1 12 0v4H18z" />
      <path d="M19 42h10" />
      <path d="M24 16c3 4 5 6 5 9a5 5 0 0 1-10 0c0-3 2-5 5-9z" />
    </svg>
  ),
  sanierung: (
    <svg {...common}>
      <path d="M4 20h40v10H4z" />
      <path d="M14 20v10M34 20v10" />
      <path d="M22 10l4 4-4 4M26 14h-9a5 5 0 0 0-5 5" />
      <path d="M8 38h10M30 38h10" strokeDasharray="2 4" />
    </svg>
  ),
  koordination: (
    <svg {...common}>
      <circle cx="9" cy="24" r="5" />
      <circle cx="39" cy="24" r="5" />
      <circle cx="24" cy="24" r="6" />
      <path d="M14 24h4M30 24h4" />
      <path d="M12 18c4-8 20-8 24 0M12 30c4 8 20 8 24 0" strokeDasharray="2 4" />
    </svg>
  ),
};
