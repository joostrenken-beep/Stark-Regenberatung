import { services, ui } from '../content';
import { setMotionEnabled, useQualityTier } from '../lib/quality';
import { goToChapter, goToChapterId, hasChapter } from '../lib/navigation';
import { chapters } from '../config/site';
import { Logo } from './Logo';
import { usePresentation } from './Presentation';

export function Header() {
  const { presenting, start, stop, openMenu } = usePresentation();
  const tier = useQualityTier();
  const animated = tier !== 'static';
  return (
    <header className="site-header">
      <a className="home-link" href="#start" onClick={(e) => (e.preventDefault(), goToChapter(0))}>
        <Logo size={36} withName />
      </a>
      <nav aria-label="Hauptnavigation">
        {hasChapter('leistungen') && (
          <a className="btn btn-ghost hide-mobile" href="#leistungen" onClick={(e) => (e.preventDefault(), goToChapterId('leistungen'))}>
            {services.eyebrow}
          </a>
        )}
        <button className="btn btn-ghost" onClick={openMenu} aria-haspopup="dialog">
          {ui.chapterMenu}
        </button>
        <button className="btn btn-ghost hide-mobile" onClick={presenting ? stop : start} aria-pressed={presenting}>
          {ui.presentationStart}
        </button>
        <button className="btn btn-ghost hide-mobile" onClick={() => setMotionEnabled(!animated)} aria-pressed={!animated}>
          {animated ? ui.motionOff : ui.motionOn}
        </button>
        <a className="btn btn-primary" href={`#${chapters[chapters.length - 1].id}`} onClick={(e) => (e.preventDefault(), goToChapter(chapters.length - 1))}>
          {ui.contactCta}
        </a>
      </nav>
    </header>
  );
}
