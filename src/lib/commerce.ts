import type { Product } from '../config/products';

/**
 * Abstraktion für spätere Zahlungen. Aktuell ist KEINE Zahlung eingebaut.
 * Ein neuer Anbieter wird hier als weiterer Fall ergänzt.
 */
export function isPurchasable(p: Product) {
  return p.status === 'available' && p.checkout !== null;
}

export function formatPrice(p: Product) {
  if (p.priceCents === null) return null;
  return new Intl.NumberFormat('de-DE', { style: 'currency', currency: p.currency }).format(p.priceCents / 100);
}

export function startCheckout(p: Product) {
  if (!isPurchasable(p) || !p.checkout) return;
  switch (p.checkout.provider) {
    case 'payment-link':
      window.location.href = p.checkout.url;
      break;
    case 'custom':
      console.warn('Checkout-Handler noch nicht implementiert:', p.checkout.handler);
      break;
  }
}
