import { services } from '../content';
import { Chapter, Eyebrow } from '../components/Chapter';
import { serviceIcons } from '../components/Icons';

/** Kapitel 4 – fünf Leistungen als Stationen auf dem Fließweg. */
export function Services() {
  return (
    <Chapter id="leistungen" className="services">
      <div className="chapter-inner">
        <div className="services-head">
          <div className="panel narrow" data-reveal>
            <Eyebrow id="leistungen">{services.eyebrow}</Eyebrow>
            <h2 id="leistungen-title">{services.title}</h2>
            <p className="lead">{services.intro}</p>
          </div>
        </div>
        <ol className="service-list">
          {services.items.map((s, i) => (
            <li className="service" key={s.id} data-station={i}>
              <article className="panel">
                {serviceIcons[s.id] ?? serviceIcons.regenwasser}
                <span className="service-num">Station {String(i + 1).padStart(2, '0')}</span>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </article>
            </li>
          ))}
        </ol>
      </div>
    </Chapter>
  );
}
