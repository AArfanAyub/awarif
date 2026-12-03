import type { ShippingRegion } from '../types';

// NOTE: mirrored server-side in google-apps-script/Code.gs. Keep in sync.
export const SHIPPING: Record<ShippingRegion, { label: string; cost: number }> = {
  west: { label: 'West Malaysia (Semenanjung)', cost: 7 },
  east: { label: 'East Malaysia (Sabah & Sarawak)', cost: 10 }
};

export const PICKUP_LABEL = 'Self-pickup';
export const PICKUP_HINT = 'Collect from seller — no postage';

export function isShippingRegion(value: unknown): value is ShippingRegion {
  return value === 'west' || value === 'east';
}
