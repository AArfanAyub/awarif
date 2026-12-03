import { formatMYR } from './pricing';
import { CLOSING_LINE, WHATSAPP_NOTICE } from './config';

export interface ReceiptOrderLike {
  reference: string;
  timestamp: string;
  name: string;
  email: string;
  phone: string;
  fulfillment: 'delivery' | 'pickup';
  address: string;
  shippingLabel: string;
  itemsSubtotal: number;
  shippingCost: number;
  totalMYR: number;
  lines: { name: string; quantity: number; unitPrice: number; lineTotal: number }[];
  items: string;
}

export interface ReceiptLine {
  label: string;
  amount: number;
}

export interface ReceiptSummary {
  lines: ReceiptLine[];
  grandTotal: number;
  closingLine: string;
  whatsappNotice: string;
}

/**
 * Build the receipt summary rows (items subtotal, postage, grand total) and
 * the two exact closing strings. Pure, no canvas needed.
 */
export function buildReceiptSummary(order: ReceiptOrderLike): ReceiptSummary {
  const lines: ReceiptLine[] = [{ label: 'Items subtotal', amount: order.itemsSubtotal }];
  lines.push({
    label: `Postage — ${order.shippingLabel}`,
    amount: order.shippingCost
  });
  return {
    lines,
    grandTotal: order.totalMYR,
    closingLine: CLOSING_LINE,
    whatsappNotice: WHATSAPP_NOTICE
  };
}

export function formatReceiptAmount(amount: number): string {
  return formatMYR(amount);
}
