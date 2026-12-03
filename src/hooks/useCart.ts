import { useCallback, useEffect, useMemo, useState } from 'react';
import type { CartLine } from '../types';
import { getProductBySlug } from '../data/products';
import { clampQuantity } from '../lib/pricing';
import { buildOrderLines, computeItemsSubtotal, computeUnits } from '../lib/orders';

const CART_KEY = 'awarif.cart.v1';

function readCart(): CartLine[] {
  try {
    const raw = window.localStorage.getItem(CART_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const lines: CartLine[] = [];
    for (const entry of parsed) {
      if (!entry || typeof entry !== 'object') continue;
      const e = entry as { slug?: unknown; quantity?: unknown };
      if (typeof e.slug !== 'string' || typeof e.quantity !== 'number') continue;
      if (!getProductBySlug(e.slug)) continue;
      if (seen.has(e.slug)) continue;
      seen.add(e.slug);
      lines.push({ slug: e.slug, quantity: clampQuantity(e.quantity) });
    }
    return lines;
  } catch {
    return [];
  }
}

export function useCart() {
  const [lines, setLines] = useState<CartLine[]>(() =>
    typeof window === 'undefined' ? [] : readCart()
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(CART_KEY, JSON.stringify(lines));
    } catch {
      // ignore storage failures
    }
  }, [lines]);

  const addItem = useCallback((slug: string, quantity: number) => {
    setLines((prev) => {
      const q = clampQuantity(quantity);
      const existing = prev.find((l) => l.slug === slug);
      if (existing) {
        return prev.map((l) =>
          l.slug === slug ? { slug, quantity: clampQuantity(l.quantity + q) } : l
        );
      }
      return [...prev, { slug, quantity: q }];
    });
  }, []);

  const setQuantity = useCallback((slug: string, quantity: number) => {
    setLines((prev) =>
      prev.map((l) => (l.slug === slug ? { slug, quantity: clampQuantity(quantity) } : l))
    );
  }, []);

  const removeItem = useCallback((slug: string) => {
    setLines((prev) => prev.filter((l) => l.slug !== slug));
  }, []);

  const clearCart = useCallback(() => setLines([]), []);

  const views = useMemo(() => buildOrderLines(lines), [lines]);
  const units = useMemo(() => computeUnits(views), [views]);
  const subtotal = useMemo(() => computeItemsSubtotal(views), [views]);

  return { lines, views, addItem, setQuantity, removeItem, clearCart, units, subtotal };
}
