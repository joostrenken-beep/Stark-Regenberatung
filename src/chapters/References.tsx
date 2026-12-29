import { references } from '../content';
import { Chapter, Eyebrow, Txt } from '../components/Chapter';

/** Referenzen – in inhalt.json ausgeblendet, bis echte Projekte eingetragen sind. */
export function References() {
  return (
    <Chapter id="referenzen">
      <div className="chapter-inner">
        <div className="panel narrow" data-reveal>
          <Eyebrow id="referenzen">{references.eyebrow}</Eyebrow>
          <h2 id="referenzen-title">{references.title}</h2>
          <p className="lead">{references.intro}</p>
        </div>
        <ul className="reference-list">
          {references.items.map((r, i) => (
            <li className="panel" key={i} data-reveal>
              <p className="muted">
                <Txt>{r.client}</Txt>
              </p>
              <h3>
                <Txt>{r.title}</Txt>
              </h3>
              <p>
                <Txt>{r.text}</Txt>
              </p>
            </li>
          ))}
        </ul>
      </div>
    </Chapter>
  );
}
