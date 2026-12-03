export type MotifKey =
  | 'rosette'
  | 'wood-arcs'
  | 'circle-dot'
  | 'crescent-square'
  | 'antlers'
  | 'leaf'
  | 'capsule-leaf';

export type Fulfillment = 'delivery' | 'pickup';

export type ShippingRegion = 'west' | 'east';

export type StoredShippingRegion = ShippingRegion | 'pickup';

export interface Product {
  slug: string;
  name: string;
  scentFamily: string;
  description: string;
  motif: MotifKey;
  image?: string;
  imageAlt?: string;
}

export interface CartLine {
  slug: string;
  quantity: number;
}

export interface CartLineView extends CartLine {
  product: Product;
  unitPrice: number;
  lineTotal: number;
}

export interface Customer {
  name: string;
  phone: string;
  email: string;
  fulfillment: Fulfillment;
  address: string;
  shippingRegion: ShippingRegion | '';
}

export interface OrderLine {
  slug: string;
  name: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface Order {
  timestamp: string;
  reference: string;
  name: string;
  phone: string;
  email: string;
  fulfillment: Fulfillment;
  address: string;
  shippingRegion: ShippingRegion | 'pickup';
  shippingLabel: string;
  shippingCost: number;
  itemsSubtotal: number;
  lines: OrderLine[];
  items: string;
  totalUnits: number;
  totalMYR: number;
  paymentMethod: string;
  status: string;
}

export interface SheetOrderLine {
  slug: string;
  name: string;
  quantity: number;
}

export interface SheetOrderPayload {
  timestamp: string;
  reference: string;
  name: string;
  phone: string;
  email: string;
  fulfillment: Fulfillment;
  address: string;
  shippingRegion: ShippingRegion | 'pickup';
  shippingLabel: string;
  shippingCost: number;
  itemsSubtotal: number;
  lines?: SheetOrderLine[];
  items: string;
  totalUnits: number;
  totalMYR: number;
  paymentMethod: string;
  status: string;
}
