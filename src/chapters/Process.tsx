import { process } from '../content';
import { Chapter, Eyebrow, Txt } from '../components/Chapter';

/** Kapitel 6 – Ablauf einer Zusammenarbeit (3–5 Schritte, in content.ts pflegen). */
export function Process() {
  return (
    <Chapter id="arbeitsweise">
      <div className="chapter-inner">
        <div className="panel narrow" data-reveal>
          <Eyebrow id="arbeitsweise">{process.eyebrow}</Eyebrow>
          <h2 id="arbeitsweise-title">{process.title}</h2>
          <p className="lead">
            <Txt>{process.intro}</Txt>
          </p>
        </div>
        <ol className="steps">
          {process.steps.map((s, i) => (
            <li className="step panel" key={i} data-reveal>
              <h3>
                <Txt>{s.title}</Txt>
              </h3>
              <p className="muted">
                <Txt>{s.text}</Txt>
              </p>
            </li>
          ))}
        </ol>
      </div>
    </Chapter>
  );
}
