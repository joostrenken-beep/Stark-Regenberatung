import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ScrollToPlugin } from 'gsap/ScrollToPlugin';
import { chapters, type ChapterId } from '../config/site';
import { getChapter } from './store';
import { prefersReducedMotion } from './quality';

gsap.registerPlugin(ScrollTrigger, ScrollToPlugin);

export function chapterElement(i: number) {
  return document.getElementById(chapters[i]?.id ?? '');
}

/** Springt weich zu Kapitel i (bei reduzierter Bewegung sofort). */
export function goToChapter(i: number) {
  const idx = Math.max(0, Math.min(chapters.length - 1, i));
  const el = chapterElement(idx);
  if (!el) return;
  const y = el.getBoundingClientRect().top + window.scrollY;
  const instant = prefersReducedMotion() || document.documentElement.classList.contains('tier-static');
  gsap.killTweensOf(window);
  if (instant) window.scrollTo({ top: y, behavior: 'auto' });
  else gsap.to(window, { scrollTo: { y, autoKill: true }, duration: 1.4, ease: 'power2.inOut' });
  // Fokus für Tastatur- und Screenreader-Nutzer auf das Kapitel setzen
  el.setAttribute('tabindex', '-1');
  el.focus({ preventScroll: true });
  history.replaceState(null, '', `#${chapters[idx].id}`);
}

/** Springt zu einem Kapitel über seine Kennung. */
export const goToChapterId = (id: ChapterId) => goToChapter(chapters.findIndex((c) => c.id === id));
export const hasChapter = (id: ChapterId) => chapters.some((c) => c.id === id);

export const nextChapter = () => goToChapter(getChapter() + 1);
export const prevChapter = () => goToChapter(getChapter() - 1);
