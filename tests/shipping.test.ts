import { describe, expect, it } from 'vitest';
import { isShippingRegion, PICKUP_HINT, PICKUP_LABEL, SHIPPING } from '../src/lib/shipping';
import { buildOrderLines, buildSheetPayload, computeTotals, computeUnits, computeItemsSubtotal } from '../src/lib/orders';
import { PRODUCTS } from '../src/data/products';
import type { Order } from '../src/types';

const oil = PRODUCTS[0]; // aura kasturi oil, RM14
const inhaler = PRODUCTS.find((p) => p.slug === 'aromastick-bidara-fresh')!;

function sampleOrder(): Order {
  return {
    timestamp: '2026-12-01T10:00:00.000Z',
    reference: 'AWARIF-20261201-ABCDE',
    name: 'Test Buyer',
    phone: '012-345 6789',
    email: 'buyer@gmail.com',
    fulfillment: 'delivery',
    address: '12 Jalan Test, 43000 Kajang',
    shippingRegion: 'east',
    shippingLabel: SHIPPING.east.label,
    shippingCost: SHIPPING.east.cost,
    itemsSubtotal: 28,
    lines: [
      { slug: oil.slug, name: oil.name, quantity: 2, unitPrice: 14, lineTotal: 28 }
    ],
    items: `${oil.name} x2`,
    totalUnits: 2,
    totalMYR: 38,
    paymentMethod: "Touch 'n Go eWallet (DuitNow QR)",
    status: 'Pending verification'
  };
}

describe('shipping constants', () => {
  it('exposes the exact shipping objects and pickup label', () => {
    expect(SHIPPING).toEqual({
      west: { label: 'West Malaysia (Semenanjung)', cost: 7 },
      east: { label: 'East Malaysia (Sabah & Sarawak)', cost: 10 }
    });
    expect(PICKUP_LABEL).toBe('Self-pickup');
    expect(PICKUP_HINT).toBe('Collect from seller — no postage');
    expect(isShippingRegion('west')).toBe(true);
    expect(isShippingRegion('east')).toBe(true);
    expect(isShippingRegion('pickup')).toBe(false);
    expect(isShippingRegion('')).toBe(false);
  });
});

describe('delivery totals', () => {
  const views = buildOrderLines([{ slug: oil.slug, quantity: 2 }]);

  it('charges RM7 postage west for 2 units (28 + 7 = 35)', () => {
    const totals = computeTotals({ views, fulfillment: 'delivery', shippingRegion: 'west' });
    expect(totals.itemsSubtotal).toBe(28);
    expect(totals.shippingCost).toBe(7);
    expect(totals.totalMYR).toBe(35);
  });

  it('charges RM10 postage east for 2 units (28 + 10 = 38)', () => {
    const totals = computeTotals({ views, fulfillment: 'delivery', shippingRegion: 'east' });
    expect(totals.totalMYR).toBe(38);
    expect(totals.shippingLabel).toBe('East Malaysia (Sabah & Sarawak)');
  });
});

describe('pickup totals', () => {
  const views = buildOrderLines([{ slug: oil.slug, quantity: 2 }]);
  const totals = computeTotals({ views, fulfillment: 'pickup', shippingRegion: '' });

  it('has zero postage, pickup label and pickup region', () => {
    expect(totals.shippingCost).toBe(0);
    expect(totals.shippingLabel).toBe('Self-pickup');
    expect(totals.totalMYR).toBe(28);
    expect(PICKUP_LABEL).toBe('Self-pickup');
  });

  it('builds a pickup payload with empty address and pickup region, total 28', () => {
    const order: Order = {
      ...sampleOrder(),
      fulfillment: 'pickup',
      address: '',
      shippingRegion: 'pickup',
      shippingLabel: 'Self-pickup',
      shippingCost: 0,
      totalMYR: 28
    };
    const payload = buildSheetPayload(order);
    expect(payload.address).toBe('');
    expect(payload.shippingRegion).toBe('pickup');
    expect(payload.shippingLabel).toBe('Self-pickup');
    expect(payload.shippingCost).toBe(0);
    expect(payload.totalMYR).toBe(28);
    expect(payload.paymentMethod).toBe("Touch 'n Go eWallet (DuitNow QR)");
    expect(payload.status).toBe('Pending verification');
  });
});

describe('payload copying', () => {
  it('delivery payload copies address, label, cost 10, subtotal 28, total 38 and lines', () => {
    const order = sampleOrder();
    const payload = buildSheetPayload(order);
    expect(payload.address).toBe(order.address);
    expect(payload.shippingLabel).toBe('East Malaysia (Sabah & Sarawak)');
    expect(payload.shippingCost).toBe(10);
    expect(payload.itemsSubtotal).toBe(28);
    expect(payload.totalMYR).toBe(38);
    expect(payload.lines).toEqual([
      { slug: oil.slug, name: oil.name, quantity: 2 }
    ]);
    expect(payload.items).toBe(`${oil.name} x2`);
  });

  it('pickup payload copies fulfillment, region, label, cost 0, total 28', () => {
    const order: Order = {
      ...sampleOrder(),
      fulfillment: 'pickup',
      address: '',
      shippingRegion: 'pickup',
      shippingLabel: 'Self-pickup',
      shippingCost: 0,
      itemsSubtotal: 28,
      totalMYR: 28
    };
    const payload = buildSheetPayload(order);
    expect(payload.fulfillment).toBe('pickup');
    expect(payload.shippingRegion).toBe('pickup');
    expect(payload.shippingLabel).toBe('Self-pickup');
    expect(payload.shippingCost).toBe(0);
    expect(payload.totalMYR).toBe(28);
  });

  it('mixed cart uses per-product prices (2 oils + 1 inhaler = 38)', () => {
    const views = buildOrderLines([
      { slug: oil.slug, quantity: 2 },
      { slug: inhaler.slug, quantity: 1 }
    ]);
    expect(computeItemsSubtotal(views)).toBe(38);
    expect(computeUnits(views)).toBe(3);
    const totals = computeTotals({ views, fulfillment: 'pickup', shippingRegion: '' });
    expect(totals.totalMYR).toBe(38);
  });
});
