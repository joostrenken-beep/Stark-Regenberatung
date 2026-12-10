import { brand, contact } from '../content';
import { Chapter, Eyebrow, Txt } from '../components/Chapter';
import { ContactForm } from '../components/ContactForm';

/** Kapitel 9 – Der Regen hört auf, der Himmel klart auf. Kontaktformular und Region. */
export function Contact() {
  const d = contact.details;
  const l = contact.detailLabels;
  return (
    <Chapter id="kontakt" className="contact">
      <p className="closing-claim" data-reveal>
        {contact.closingClaim.map((l) => (
          <span key={l}>{l}</span>
        ))}
      </p>
      <div className="chapter-inner contact-grid">
        <div className="panel" data-reveal>
          <Eyebrow id="kontakt">{contact.eyebrow}</Eyebrow>
          <h2 id="kontakt-title">{contact.title}</h2>
          <p className="lead">{contact.text}</p>
          <dl className="contact-details">
            <dt>{contact.regionLabel}</dt>
            <dd>{brand.region}</dd>
            <dt>{l.email}</dt>
            <dd>{d.email.startsWith('[') ? <Txt>{d.email}</Txt> : <a href={`mailto:${d.email}`}>{d.email}</a>}</dd>
            <dt>{l.phone}</dt>
            <dd>{d.phone.startsWith('[') ? <Txt>{d.phone}</Txt> : <a href={`tel:${d.phone.replace(/[^+\d]/g, '')}`}>{d.phone}</a>}</dd>
            <dt>{l.address}</dt>
            <dd>
              <Txt>{d.address}</Txt>
            </dd>
          </dl>
        </div>
        <div className="panel" data-reveal>
          <ContactForm />
        </div>
      </div>
    </Chapter>
  );
}
