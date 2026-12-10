import { about } from '../content';
import { assets } from '../config/site';
import { Chapter, Eyebrow, Txt } from '../components/Chapter';

/** Kapitel 8 – Über uns */
export function About() {
  return (
    <Chapter id="ueber-uns">
      <div className="chapter-inner">
        <div className="panel narrow" data-reveal>
          <Eyebrow id="ueber-uns">{about.eyebrow}</Eyebrow>
          <h2 id="ueber-uns-title">{about.title}</h2>
          {assets.aboutImage && <img src={assets.aboutImage} alt={about.imageAlt} style={{ width: '100%', borderRadius: 16, margin: '1rem 0' }} />}
          {about.text.map((t, i) => (
            <p key={i} className="lead">
              <Txt>{t}</Txt>
            </p>
          ))}
        </div>
      </div>
    </Chapter>
  );
}
