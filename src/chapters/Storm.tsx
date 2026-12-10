import { storm } from '../content';
import { Chapter, Eyebrow } from '../components/Chapter';

/** Kapitel 2 – Der Himmel zieht zu, der Regen wird stärker. */
export function Storm() {
  return (
    <Chapter id="himmel">
      <div className="chapter-inner">
        <div className="panel narrow" data-reveal>
          <Eyebrow id="himmel">{storm.eyebrow}</Eyebrow>
          <h2 id="himmel-title">{storm.title}</h2>
          {storm.text.map((t, i) => (
            <p key={i} className={i === 0 ? 'lead' : undefined}>
              {t}
            </p>
          ))}
        </div>
      </div>
    </Chapter>
  );
}
