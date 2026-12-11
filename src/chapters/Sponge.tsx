import { sponge } from '../content';
import { Chapter, Eyebrow } from '../components/Chapter';
import { serviceIcons } from '../components/Icons';

/** Kapitel 5 – Schwammstadt: Bäume wachsen, Dächer werden grün, das Wasser sinkt (siehe scene/Town.tsx). */
export function Sponge() {
  return (
    <Chapter id="schwammstadt" className="sponge">
      <div className="chapter-inner">
        <div className="panel narrow panel-green" data-reveal>
          <Eyebrow id="schwammstadt">{sponge.eyebrow}</Eyebrow>
          <h2 id="schwammstadt-title">{sponge.title}</h2>
          <p className="lead">{sponge.intro}</p>
        </div>
        <ul className="green-grid">
          {sponge.items.map((it) => (
            <li key={it.id} className="panel panel-green" data-reveal>
              {serviceIcons[it.id] ?? serviceIcons.schwammstadt}
              <h3>{it.title}</h3>
              <p className="muted">{it.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </Chapter>
  );
}
