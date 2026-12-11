/**
 * Prix d'un cours : une seule règle et un seul format pour la carte, la page du cours, le panier
 * et le checkout.
 *
 * Règle (identique à courses-api, `CartItem.price` et `orders/services.py`) : `discount_price` est le
 * prix payé s'il est > 0 ; l'API refuse un `discount_price` supérieur au prix. Le prix barré (« was »)
 * n'est affiché que si la remise est réelle (discount_price < price).
 * Devise : courses-api ne vend qu'en USD (`Order.currency`, défaut 'USD').
 */
export const CURRENCY = 'USD';

export interface CoursePricing {
  /** Montant facturé. */
  current: number;
  /** Prix catalogue barré, seulement si une remise s'applique. */
  original: number | null;
  /** Pourcentage de remise arrondi, seulement si une remise s'applique. */
  percentOff: number | null;
  isFree: boolean;
}

function toAmount(value: unknown): number {
  const amount = typeof value === 'number' ? value : parseFloat(String(value ?? ''));
  return Number.isFinite(amount) && amount > 0 ? amount : 0;
}

export function coursePricing(course: { price?: unknown; discount_price?: unknown }): CoursePricing {
  const price = toAmount(course.price);
  const discount = toAmount(course.discount_price);
  const current = discount > 0 ? discount : price;
  const hasDiscount = discount > 0 && discount < price;
  return {
    current,
    original: hasDiscount ? price : null,
    percentOff: hasDiscount ? Math.round(((price - discount) / price) * 100) : null,
    isFree: current === 0,
  };
}

/** « $89.99 USD » ; `free` affiche « Free » pour un montant nul (prix d'un cours, pas un total). */
export function formatPrice(value: unknown, options: { free?: boolean } = {}): string {
  const amount = toAmount(value);
  if (options.free && amount === 0) return 'Free';
  return `$${amount.toFixed(2)} ${CURRENCY}`;
}
