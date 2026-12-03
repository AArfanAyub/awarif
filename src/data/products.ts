import type { MotifKey, Product } from '../types';
import { PRODUCTS, unitPriceForSlug } from '../lib/config';

export { PRODUCTS };

export function getProductBySlug(slug: string): Product | undefined {
  return PRODUCTS.find((p) => p.slug === slug);
}

export function isMotifKey(value: unknown): value is MotifKey {
  const keys: MotifKey[] = [
    'rosette',
    'wood-arcs',
    'circle-dot',
    'crescent-square',
    'antlers',
    'leaf',
    'capsule-leaf'
  ];
  return typeof value === 'string' && (keys as string[]).includes(value);
}

export function productUnitPrice(product: Product): number {
  return unitPriceForSlug(product.slug);
}
