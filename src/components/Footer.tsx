import { brand, footer } from '../content';
import { pages } from '../config/site';

export function Footer() {
  return (
    <footer className="site-footer">
      <span>{footer.copyright}</span>
      <span className="muted">
        {footer.tagline} · {brand.region}
      </span>
      <nav aria-label="Rechtliches">
        <ul>
          <li>
            <a href={pages.impressum}>{footer.imprint}</a>
          </li>
          <li>
            <a href={pages.datenschutz}>{footer.privacy}</a>
          </li>
        </ul>
      </nav>
    </footer>
  );
}
