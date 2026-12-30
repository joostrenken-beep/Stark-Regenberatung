import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { chapters } from '../config/site';
import { ui } from '../content';
import { getChapter, subscribeChapter } from '../lib/store';
import { setMotionEnabled, useQualityTier } from '../lib/quality';
import { goToChapter, nextChapter, prevChapter } from '../lib/navigation';

/**
 * Präsentationsmodus für Termine mit Kommunen:
 *   P oder Button → starten · ← → / Bild↑↓ / Leertaste → Kapitel
 *   F → Vollbild · M → Kapitelmenü · Esc → beenden
 */
interface Ctx {
  presenting: boolean;
  start: () => void;
  stop: () => void;
  openMenu: () => void;
}
const PresentationContext = createContext<Ctx | null>(null);
export const usePresentation = () => useContext(PresentationContext)!;
export const useChapter = () => useSyncExternalStore(subscribeChapter, getChapter, () => 0);

function isTyping(t: EventTarget | null) {
  const el = t as HTMLElement | null;
  return !!el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));
}

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen?.();
  else document.documentElement.requestFullscreen?.().catch(() => undefined);
}

export function PresentationProvider({ children }: { children: ReactNode }) {
  const [presenting, setPresenting] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const chapter = useChapter();
  const animated = useQualityTier() !== 'static';

  const start = useCallback(() => setPresenting(true), []);
  const stop = useCallback(() => {
    setPresenting(false);
    if (document.fullscreenElement) document.exitFullscreen?.();
  }, []);
  const openMenu = useCallback(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);
  const closeMenu = useCallback(() => dialog.current?.close(), []);

  useEffect(() => {
    document.body.classList.toggle('presenting', presenting);
  }, [presenting]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTyping(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      const menuOpen = !!dialog.current?.open;
      const k = e.key.toLowerCase();
      if (k === 'm') {
        e.preventDefault();
        if (menuOpen) closeMenu();
        else openMenu();
        return;
      }
      if (menuOpen) return; // Dialog regelt Esc und Tab selbst
      if (k === 'p') {
        e.preventDefault();
        setPresenting((v) => !v);
        return;
      }
      if (k === 'f') {
        e.preventDefault();
        setPresenting(true);
        toggleFullscreen();
        return;
      }
      if (!presenting) return;
      if (k === 'escape') {
        stop();
      } else if (['arrowright', 'arrowdown', 'pagedown', ' '].includes(k)) {
        e.preventDefault();
        nextChapter();
      } else if (['arrowleft', 'arrowup', 'pageup'].includes(k)) {
        e.preventDefault();
        prevChapter();
      } else if (k === 'home') {
        e.preventDefault();
        goToChapter(0);
      } else if (k === 'end') {
        e.preventDefault();
        goToChapter(chapters.length - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [presenting, openMenu, closeMenu, stop]);

  const value = useMemo(() => ({ presenting, start, stop, openMenu }), [presenting, start, stop, openMenu]);

  return (
    <PresentationContext.Provider value={value}>
      {children}

      <dialog ref={dialog} className="chapter-menu" aria-labelledby="chapter-menu-title" onClick={(e) => e.target === dialog.current && closeMenu()}>
        <div className="chapter-menu-head">
          <h2 id="chapter-menu-title" style={{ fontSize: '1.5rem', margin: 0 }}>
            {ui.chapterMenuTitle}
          </h2>
          <button className="btn btn-ghost" onClick={closeMenu}>
            {ui.close}
          </button>
        </div>
        {/* In der Kopfzeile ist auf dem Handy kein Platz dafür, deshalb hier */}
        <button className="btn show-mobile motion-toggle" onClick={() => setMotionEnabled(!animated)}>
          {animated ? ui.motionOff : ui.motionOn}
        </button>
        <ol>
          {chapters.map((c, i) => (
            <li key={c.id}>
              <button
                aria-current={i === chapter ? 'step' : undefined}
                onClick={() => {
                  closeMenu();
                  goToChapter(i);
                }}
              >
                <span className="num">{String(i + 1).padStart(2, '0')}</span>
                {c.title}
              </button>
            </li>
          ))}
        </ol>
        <p className="hint hide-mobile">
          <kbd>P</kbd> {ui.presentationStart} · <kbd>←</kbd> <kbd>→</kbd> {ui.chapterLabel} · <kbd>F</kbd> Vollbild · <kbd>M</kbd> Menü · <kbd>Esc</kbd> Beenden
        </p>
      </dialog>

      {presenting && (
        <div className="presentation-hud" role="status">
          <span className="visually-hidden">{ui.presentationActive}:</span>
          <span className="count">
            {String(chapter + 1).padStart(2, '0')} / {String(chapters.length).padStart(2, '0')}
          </span>
          <span>{chapters[chapter].title}</span>
          <span className="muted hide-mobile" aria-hidden="true">
            {ui.presentationHelp}
          </span>
        </div>
      )}
    </PresentationContext.Provider>
  );
}
