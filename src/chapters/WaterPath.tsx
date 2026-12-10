import { waterPath } from '../content';
import { Chapter, Eyebrow } from '../components/Chapter';

/** Kapitel 3 – Kamera folgt dem Wasser: Dach → Straße → Fließwege; der Pegel steigt. */
export function WaterPath() {
  return (
    <Chapter id="weg-des-wassers" className="path">
      <div className="chapter-inner">
        <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>
          {waterPath.beats.map((b, i) => (
            <li className="beat" key={i}>
              <div className="panel" data-reveal>
                {i === 0 && (
                  <>
                    <Eyebrow id="weg-des-wassers">{waterPath.eyebrow}</Eyebrow>
                    <h2 id="weg-des-wassers-title" className="visually-hidden">
                      {waterPath.title}
                    </h2>
                  </>
                )}
                <span className="beat-index" aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 style={{ fontSize: 'clamp(1.8rem, 1.2rem + 2.5vw, 3rem)' }}>{b.title}</h3>
                <p className="lead">{b.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </Chapter>
  );
}
