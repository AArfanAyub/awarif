import type { CartLine, CartLineView, Fulfillment, Order, SheetOrderPayload } from '../types';
import { PRODUCTS, productUnitPrice } from '../data/products';
import { clampQuantity, lineTotal, roundCurrency, totalUnits } from './pricing';
import {
  isShippingRegion,
  PICKUP_LABEL,
  SHIPPING
} from './shipping';
import { PAYMENT_METHOD } from './config';

export function buildOrderLines(lines: CartLine[]): CartLineView[] {
  const views: CartLineView[] = [];
  for (const line of lines) {
    const product = PRODUCTS.find((p) => p.slug === line.slug);
    if (!product) continue;
    const q = clampQuantity(line.quantity);
    const unitPrice = productUnitPrice(product);
    views.push({ slug: line.slug, quantity: q, product, unitPrice, lineTotal: lineTotal(q, unitPrice) });
  }
  return views;
}

export function computeItemsSubtotal(views: CartLineView[]): number {
  return roundCurrency(views.reduce((sum, v) => sum + v.lineTotal, 0));
}

export function computeUnits(views: CartLineView[]): number {
  return totalUnits(views.map((v) => v.quantity));
}

export interface TotalsInput {
  views: CartLineView[];
  fulfillment: Fulfillment;
  shippingRegion: 'west' | 'east' | '';
}

export interface Totals {
  itemsSubtotal: number;
  shippingLabel: string;
  shippingCost: number;
  totalMYR: number;
}

export function computeTotals({ views, fulfillment, shippingRegion }: TotalsInput): Totals {
  const itemsSubtotal = computeItemsSubtotal(views);
  if (fulfillment === 'pickup') {
    return {
      itemsSubtotal,
      shippingLabel: PICKUP_LABEL,
      shippingCost: 0,
      totalMYR: roundCurrency(itemsSubtotal)
    };
  }
  const region = isShippingRegion(shippingRegion) ? shippingRegion : 'west';
  const shipping = SHIPPING[region];
  return {
    itemsSubtotal,
    shippingLabel: shipping.label,
    shippingCost: shipping.cost,
    totalMYR: roundCurrency(itemsSubtotal + shipping.cost)
  };
}

export function buildItemsString(views: CartLineView[]): string {
  return views.map((v) => `${v.product.name} x${v.quantity}`).join('; ');
}

export function buildSheetPayload(order: Order): SheetOrderPayload {
  return {
    timestamp: order.timestamp,
    reference: order.reference,
    name: order.name,
    phone: order.phone,
    email: order.email,
    fulfillment: order.fulfillment,
    address: order.address,
    shippingRegion: order.shippingRegion,
    shippingLabel: order.shippingLabel,
    shippingCost: order.shippingCost,
    itemsSubtotal: order.itemsSubtotal,
    lines: order.lines.map((l) => ({ slug: l.slug, name: l.name, quantity: l.quantity })),
    items: order.items,
    totalUnits: order.totalUnits,
    totalMYR: order.totalMYR,
    paymentMethod: order.paymentMethod ?? PAYMENT_METHOD,
    status: order.status
  };
}
