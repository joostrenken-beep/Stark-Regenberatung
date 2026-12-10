import { spiegel } from '../content';
import { assets, chapters, links } from '../config/site';
import { goToChapter } from '../lib/navigation';
import { Chapter, Eyebrow } from '../components/Chapter';

/**
 * Kapitel 8 – Projekt Starkregen-Spiegel.
 * Bewusst als Link + Bildschirmfoto statt eingebetteter Karte: lädt keine Drittanbieter
 * (DSGVO) und hält die Seite auf dem Handy schnell.
 */
export function Spiegel() {
  return (
    <Chapter id="starkregen-spiegel">
      <div className="chapter-inner spiegel-grid">
        <div className="panel" data-reveal>
          <Eyebrow id="starkregen-spiegel">{spiegel.eyebrow}</Eyebrow>
          <h2 id="starkregen-spiegel-title">{spiegel.title}</h2>
          <p className="lead">{spiegel.text}</p>
          <ul className="fact-list">
            {spiegel.facts.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          <p className="disclaimer">{spiegel.disclaimer}</p>
          <div className="hero-actions">
            <a className="btn btn-primary" href={links.starkregenSpiegel} target="_blank" rel="noopener">
              {spiegel.cta}
              <span className="visually-hidden"> {spiegel.ctaHint}</span>
              <span aria-hidden="true">↗</span>
            </a>
          </div>
          <p className="muted" style={{ marginTop: '1.25rem' }}>
            <a
              href={`#${chapters[chapters.length - 1].id}`}
              onClick={(e) => {
                e.preventDefault();
                goToChapter(chapters.length - 1);
              }}
            >
              {spiegel.kommunen}
            </a>
          </p>
        </div>
        <figure className="phone-frame" data-reveal>
          <a href={links.starkregenSpiegel} target="_blank" rel="noopener" tabIndex={-1} aria-hidden="true">
            <img src={assets.spiegelScreenshot} alt={spiegel.imageAlt} width={585} height={996} loading="lazy" decoding="async" />
          </a>
          <figcaption>{spiegel.imageCredit}</figcaption>
        </figure>
      </div>
    </Chapter>
  );
}
