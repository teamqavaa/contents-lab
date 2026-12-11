import { describe, expect, it } from 'vitest';

import { coursePricing, formatPrice } from './price';

describe('coursePricing', () => {
  it('applique la remise et calcule le prix barré', () => {
    expect(coursePricing({ price: '179.99', discount_price: '89.99' })).toEqual({
      current: 89.99, original: 179.99, percentOff: 50, isFree: false,
    });
  });

  it('sans remise (0.00) : prix catalogue, pas de prix barré', () => {
    expect(coursePricing({ price: '100.00', discount_price: '0.00' })).toEqual({
      current: 100, original: null, percentOff: null, isFree: false,
    });
  });

  it('remise égale au prix : facturée comme par l\'API, sans prix barré', () => {
    expect(coursePricing({ price: '50', discount_price: '50' })).toMatchObject({ current: 50, original: null });
  });

  it('cours gratuit et valeurs invalides', () => {
    expect(coursePricing({ price: '0.00', discount_price: '0.00' }).isFree).toBe(true);
    expect(coursePricing({ price: undefined, discount_price: 'abc' }).current).toBe(0);
  });
});

describe('formatPrice', () => {
  it('format unique avec la devise', () => {
    expect(formatPrice(89.99)).toBe('$89.99 USD');
    expect(formatPrice('100')).toBe('$100.00 USD');
    expect(formatPrice('0.00')).toBe('$0.00 USD');
    expect(formatPrice(0, { free: true })).toBe('Free');
  });
});
