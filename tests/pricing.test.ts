import { describe, expect, it } from 'vitest';
import { PRODUCTS } from '../src/data/products';
import { PRODUCT_PRICES_MYR, unitPriceForSlug } from '../src/lib/config';
import {
  clampQuantity,
  formatMYR,
  lineTotal,
  roundCurrency,
  subtotalForLines,
  totalUnits
} from '../src/lib/pricing';

describe('catalogue and per-product pricing', () => {
  it('has exactly 7 unique products', () => {
    expect(PRODUCTS).toHaveLength(7);
    const slugs = new Set(PRODUCTS.map((p) => p.slug));
    expect(slugs.size).toBe(7);
  });

  it('prices six products at RM14 and the inhaler at RM10', () => {
    const slugByPrice = PRODUCTS.map((p) => [p.slug, unitPriceForSlug(p.slug)] as const);
    const fourteens = slugByPrice.filter(([, price]) => price === 14);
    const tens = slugByPrice.filter(([, price]) => price === 10);
    expect(fourteens).toHaveLength(6);
    expect(tens).toEqual([['aromastick-bidara-fresh', 10]]);
    expect(PRODUCT_PRICES_MYR['aura-kasturi-raudah']).toBe(14);
    expect(PRODUCT_PRICES_MYR['aromastick-bidara-fresh']).toBe(10);
  });

  it('computes line totals with the per-product unit price', () => {
    // 2 units of a kasturi oil = 28
    expect(lineTotal(2, unitPriceForSlug('aura-kasturi-raudah'))).toBe(28);
    // 2 units of the inhaler = 20
    expect(lineTotal(2, unitPriceForSlug('aromastick-bidara-fresh'))).toBe(20);
    // 99 units of the inhaler = 990
    expect(lineTotal(99, unitPriceForSlug('aromastick-bidara-fresh'))).toBe(990);
    const mixed = [
      { lineTotal: lineTotal(2, 14) },
      { lineTotal: lineTotal(1, 10) }
    ];
    expect(subtotalForLines(mixed)).toBe(38);
    expect(totalUnits([2, 1])).toBe(3);
  });
});

describe('clampQuantity edges and formatMYR', () => {
  it('clamps to the 1..99 range', () => {
    expect(clampQuantity(0)).toBe(1);
    expect(clampQuantity(100)).toBe(99);
    expect(clampQuantity(3.8)).toBe(3);
    expect(clampQuantity(NaN)).toBe(1);
    expect(clampQuantity(42)).toBe(42);
  });

  it('formats MYR with two decimals', () => {
    expect(formatMYR(14)).toBe('RM14.00');
    expect(formatMYR(42)).toBe('RM42.00');
    expect(roundCurrency(10.005)).toBe(10.01);
  });
});
