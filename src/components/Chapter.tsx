import type { ReactNode } from 'react';
import { chapters, type ChapterId } from '../config/site';

/** Gemeinsamer Rahmen für jedes Kapitel: semantische <section> mit Überschrift-Verknüpfung. */
export function Chapter({ id, className = '', children }: { id: ChapterId; className?: string; children: ReactNode }) {
  return (
    <section id={id} className={`chapter ${className}`} aria-labelledby={`${id}-title`}>
      {children}
    </section>
  );
}

export function Eyebrow({ id, children }: { id: ChapterId; children: ReactNode }) {
  const n = chapters.findIndex((c) => c.id === id) + 1;
  return (
    <p className="eyebrow">
      <span className="num">{String(n).padStart(2, '0')}</span>
      <span aria-hidden="true">—</span>
      {children}
    </p>
  );
}

/** Hebt [INFORMATION ERGÄNZEN] farblich hervor, damit offene Stellen auffallen. */
export function Txt({ children }: { children: string }) {
  if (!children.includes('[INFORMATION ERGÄNZEN')) return <>{children}</>;
  return <span className="placeholder-note">{children}</span>;
}
