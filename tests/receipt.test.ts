import { describe, expect, it } from 'vitest';
import { buildReceiptSummary } from '../src/lib/receipt';
import { CLOSING_LINE, WHATSAPP_NOTICE } from '../src/lib/config';
import type { ReceiptOrderLike } from '../src/lib/receipt';

function sampleOrder(): ReceiptOrderLike {
  return {
    reference: 'AWARIF-20261201-ABCDE',
    timestamp: '2026-12-01T10:00:00.000Z',
    name: 'Test Buyer',
    email: 'buyer@gmail.com',
    phone: '012-345 6789',
    fulfillment: 'delivery',
    address: '12 Jalan Test, 43000 Kajang',
    shippingLabel: 'West Malaysia (Semenanjung)',
    itemsSubtotal: 35,
    shippingCost: 7,
    totalMYR: 42,
    lines: [
      { name: 'Aura Kasturi Raudah', quantity: 1, unitPrice: 14, lineTotal: 14 },
      { name: 'Aromastick Bidara Fresh (Inhaler)', quantity: 2, unitPrice: 10, lineTotal: 20 }
    ],
    items: 'Aura Kasturi Raudah x1; Aromastick Bidara Fresh (Inhaler) x2'
  };
}

describe('receipt line builder', () => {
  it('builds subtotal, postage and grand total rows', () => {
    const summary = buildReceiptSummary(sampleOrder());
    expect(summary.lines).toEqual([
      { label: 'Items subtotal', amount: 35 },
      { label: 'Postage — West Malaysia (Semenanjung)', amount: 7 }
    ]);
    expect(summary.grandTotal).toBe(42);
  });

  it('carries the exact closing strings', () => {
    const summary = buildReceiptSummary(sampleOrder());
    expect(summary.closingLine).toBe(CLOSING_LINE);
    expect(summary.closingLine).toBe('Thank you for your order.');
    expect(summary.whatsappNotice).toBe(WHATSAPP_NOTICE);
    expect(summary.whatsappNotice).toBe(
      'WE WILL CONTACT YOU AT WHATSAPP WHEN ORDER IS CONFIRM AND FOLLOW UP.'
    );
  });

  it('works for pickup orders with zero postage', () => {
    const order = { ...sampleOrder(), fulfillment: 'pickup' as const, shippingLabel: 'Self-pickup', shippingCost: 0, totalMYR: 35 };
    const summary = buildReceiptSummary(order);
    expect(summary.lines[1]).toEqual({ label: 'Postage — Self-pickup', amount: 0 });
    expect(summary.grandTotal).toBe(35);
  });
});
