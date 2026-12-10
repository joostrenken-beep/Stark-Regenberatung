/**
 * Digitale Produkte (z. B. der Starkregen-Leitfaden).
 *
 * Vorbereitet für ein späteres Bezahlsystem: Solange `checkout` null ist,
 * zeigt die Website „Demnächst verfügbar“. Später z. B.:
 *   checkout: { provider: 'stripe-payment-link', url: 'https://buy.stripe.com/…' }
 * und in src/lib/commerce.ts den passenden Provider ergänzen.
 */
export type CheckoutConfig =
  | { provider: 'payment-link'; url: string } // z. B. Stripe Payment Link, Digistore, Lemon Squeezy, PayPal
  | { provider: 'custom'; handler: string };

export interface Product {
  id: string;
  status: 'coming-soon' | 'available';
  /** Preis in Cent, null = noch kein Preis */
  priceCents: number | null;
  currency: 'EUR';
  checkout: CheckoutConfig | null;
}

export const products: Record<string, Product> = {
  leitfadenPrivathaushalte: {
    id: 'leitfaden-privathaushalte',
    status: 'coming-soon',
    priceCents: null, // [INFORMATION ERGÄNZEN]
    currency: 'EUR',
    checkout: null,
  },
};
