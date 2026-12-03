export const MIN_QUANTITY = 1;
export const MAX_QUANTITY = 99;

export function clampQuantity(value: unknown): number {
  let n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return MIN_QUANTITY;
  n = Math.trunc(n);
  if (n < MIN_QUANTITY) return MIN_QUANTITY;
  if (n > MAX_QUANTITY) return MAX_QUANTITY;
  return n;
}

export function roundCurrency(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatMYR(amount: number): string {
  return `RM${roundCurrency(amount).toFixed(2)}`;
}

export function lineTotal(quantity: number, unitPrice: number): number {
  return roundCurrency(unitPrice * clampQuantity(quantity));
}

export function totalUnits(quantities: number[]): number {
  return quantities.reduce((sum, q) => sum + clampQuantity(q), 0);
}

export function subtotalForLines(lines: { lineTotal: number }[]): number {
  return roundCurrency(lines.reduce((sum, l) => sum + l.lineTotal, 0));
}
