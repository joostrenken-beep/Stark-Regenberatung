import { brand, hero, ui } from '../content';
import { chapters } from '../config/site';
import { goToChapter } from '../lib/navigation';
import { Chapter } from '../components/Chapter';
import { Logo } from '../components/Logo';

/** Kapitel 1 – Logo schwebt in 3D (siehe scene/Logo3D.tsx), Claim, erste Tropfen. */
export function Hero({ staticMode }: { staticMode: boolean }) {
  return (
    <Chapter id="start" className="hero">
      <div className="chapter-inner">
        <div className="hero-text">
          {staticMode && (
            <div style={{ marginBottom: '1.5rem' }}>
              <Logo size={88} />
            </div>
          )}
          <p className="eyebrow" data-hero-fade>
            {hero.eyebrow}
          </p>
          <h1 id="start-title">
            {brand.claim.map((line, i) => (
              <span key={i}>{line}</span>
            ))}
          </h1>
          <p className="lead" data-hero-fade>
            {hero.intro}
          </p>
          <div className="hero-actions" data-hero-fade>
            <a
              className="btn btn-primary"
              href={`#${chapters[chapters.length - 1].id}`}
              onClick={(e) => {
                e.preventDefault();
                goToChapter(chapters.length - 1);
              }}
            >
              {hero.cta}
            </a>
          </div>
        </div>
      </div>
      <div className="scroll-hint" aria-hidden="true">
        {ui.scrollHint}
      </div>
    </Chapter>
  );
}
