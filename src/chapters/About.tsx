import { about } from '../content';
import { assets } from '../config/site';
import { Chapter, Eyebrow, Txt } from '../components/Chapter';

const person = about.person;

/** Über uns. Die Person erscheint, sobald in inhalt.json ein Name eingetragen ist. */
export function About() {
  return (
    <Chapter id="ueber-uns">
      <div className="chapter-inner">
        <div className="panel narrow" data-reveal>
          <Eyebrow id="ueber-uns">{about.eyebrow}</Eyebrow>
          <h2 id="ueber-uns-title">{about.title}</h2>
          {about.text.map((t, i) => (
            <p key={i} className="lead">
              <Txt>{t}</Txt>
            </p>
          ))}
          {person?.name && (
            <div className="person">
              {assets.aboutImage && <img src={assets.aboutImage} alt={about.imageAlt} width={112} height={112} />}
              <div>
                <p className="person-name">{person.name}</p>
                {person.role && <p>{person.role}</p>}
                {person.qualification && <p className="muted">{person.qualification}</p>}
              </div>
            </div>
          )}
        </div>
      </div>
    </Chapter>
  );
}
