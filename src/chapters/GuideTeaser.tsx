import { guide } from '../content';
import { products } from '../config/products';
import { formatPrice, isPurchasable, startCheckout } from '../lib/commerce';
import { Chapter, Eyebrow, Txt } from '../components/Chapter';

/**
 * Kapitel 7 – Teaser für den Starkregen-Leitfaden.
 * Zahlung ist vorbereitet (config/products.ts, lib/commerce.ts), aber noch nicht aktiv.
 */
export function GuideTeaser() {
  const product = products.leitfadenPrivathaushalte;
  const buyable = isPurchasable(product);
  const price = formatPrice(product);
  return (
    <Chapter id="leitfaden">
      <div className="chapter-inner">
        <article className="panel guide-card" data-reveal>
          <div className="guide-cover" aria-hidden="true">
            Starkregen-
            <br />
            Leitfaden
          </div>
          <div>
            <Eyebrow id="leitfaden">{guide.eyebrow}</Eyebrow>
            {!buyable && <p className="badge">{guide.badge}</p>}
            <h2 id="leitfaden-title">{guide.title}</h2>
            <p className="lead">
              <Txt>{guide.text}</Txt>
            </p>
            {buyable ? (
              <button className="btn btn-primary" onClick={() => startCheckout(product)}>
                {guide.buttonBuy}
                {price && ` · ${price}`}
              </button>
            ) : (
              <button className="btn" aria-disabled="true" disabled>
                {guide.buttonDisabled}
              </button>
            )}
          </div>
        </article>
      </div>
    </Chapter>
  );
}
