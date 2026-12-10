import { footer, legal } from '../content';
import { pages } from '../config/site';
import { Logo } from '../components/Logo';
import { Txt } from '../components/Chapter';

/** Schlichte Unterseite für Impressum und Datenschutz. */
export function LegalPage({ page }: { page: keyof typeof legal }) {
  const data = legal[page];
  return (
    <>
      <a className="skip-link" href="#inhalt">
        Zum Inhalt springen
      </a>
      <div className="static-backdrop" aria-hidden="true" />
      <header className="site-header">
        <a className="home-link" href={pages.home}>
          <Logo size={36} withName />
        </a>
        <a className="btn btn-ghost" href={pages.home}>
          {footer.backHome}
        </a>
      </header>
      <main id="inhalt" className="legal-page" style={{ position: 'relative', zIndex: 10 }}>
        <div className="panel">
          <h1>{data.title}</h1>
          {data.sections.map((s) => (
            <section key={s.heading}>
              <h2>{s.heading}</h2>
              {s.body.map((b, i) => (
                <p key={i}>
                  <Txt>{b}</Txt>
                </p>
              ))}
            </section>
          ))}
        </div>
      </main>
      <footer className="site-footer">
        <span>{footer.copyright}</span>
        <nav aria-label="Rechtliches">
          <ul>
            <li>
              <a href={pages.impressum} aria-current={page === 'impressum' ? 'page' : undefined}>
                {footer.imprint}
              </a>
            </li>
            <li>
              <a href={pages.datenschutz} aria-current={page === 'datenschutz' ? 'page' : undefined}>
                {footer.privacy}
              </a>
            </li>
          </ul>
        </nav>
      </footer>
    </>
  );
}
