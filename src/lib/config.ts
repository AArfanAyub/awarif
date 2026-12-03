import type { Product } from '../types';

// Central brand / payment configuration.
// NOTE FOR MAINTAINERS: server-owned values (catalogue slugs/names, per-slug
// prices, shipping table, payment label) are mirrored in
// google-apps-script/Code.gs. Keep both files in sync when the catalogue or
// pricing changes.

export const BRAND = 'AWARIF';

export const TAGLINE = 'Scents of stillness.';

export const PAYEE_NAME = 'Ahmad Arfan bin Ayub';

export const PAYMENT_METHOD = "Touch 'n Go eWallet (DuitNow QR)";

export const WHATSAPP_NOTICE =
  'WE WILL CONTACT YOU AT WHATSAPP WHEN ORDER IS CONFIRM AND FOLLOW UP.';

export const CLOSING_LINE = 'Thank you for your order.';

// Per-product unit prices in MYR. Products without an explicit entry default
// to DEFAULT_UNIT_PRICE_MYR.
export const DEFAULT_UNIT_PRICE_MYR = 14;
export const PRODUCT_PRICES_MYR: Record<string, number> = {
  'aura-kasturi-raudah': 14,
  'aura-kasturi-gaharu': 14,
  'aura-kasturi-putih': 14,
  'aura-kasturi-hitam': 14,
  'aura-kasturi-kijang-asli': 14,
  'aromaterapi-bidara-fresh': 14,
  'aromastick-bidara-fresh': 10
};

export function unitPriceForSlug(slug: string): number {
  const price = PRODUCT_PRICES_MYR[slug];
  return typeof price === 'number' && Number.isFinite(price) ? price : DEFAULT_UNIT_PRICE_MYR;
}

export const COLOUR_TOKENS = {
  ivory: '#FAF8F4',
  ink: '#1C1A17',
  accent: '#B45B3E',
  hairline: '#E5DFD6',
  muted: '#6F6860'
} as const;

export const PAYMENT_QR_ALT = `CIMB DuitNow QR code in the name of {PAYEE_NAME}, scannable in Touch 'n Go eWallet`;

export const SELLER_WHATSAPP_NUMBER = '';

const catalogue: Product[] = [
  {
    slug: 'aura-kasturi-raudah',
    image: 'images/products/aura-kasturi-raudah.webp',
    imageAlt: 'Photograph of three Aura Kasturi Raudah bottles',
    name: 'Aura Kasturi Raudah',
    scentFamily: 'Soft floral musk',
    description:
      'A soft, garden-inspired musk with gentle rose-petal sweetness and a warm, comforting dry-down. Named after "raudah" — garden, paradise — this alcohol-free kasturi oil feels calm, elegant and easy to wear: a quiet everyday scent with a spiritual heritage.',
    motif: 'rosette'
  },
  {
    slug: 'aura-kasturi-gaharu',
    image: 'images/products/aura-kasturi-gaharu.webp',
    imageAlt: 'Photograph of three Aura Kasturi Gaharu bottles',
    name: 'Aura Kasturi Gaharu',
    scentFamily: 'Woody resinous musk',
    description:
      'Where fragrant musk meets deep agarwood (gaharu). Resinous, woody and quietly smoky, this kasturi blend is traditionally enjoyed as "terapi wangian" — a scent for settling the mind and grounding the spirit. Rich without ever being loud.',
    motif: 'wood-arcs'
  },
  {
    slug: 'aura-kasturi-putih',
    image: 'images/products/aura-kasturi-putih.webp',
    imageAlt: 'Photograph of three Aura Kasturi Putih bottles',
    name: 'Aura Kasturi Putih',
    scentFamily: 'Clean white musk',
    description:
      'White musk in its cleanest form: soft, powdery and lightly vanilla-sweet, like fresh linen warmed by the sun. A gentle skin scent that layers well and suits prayer, work or bedtime.',
    motif: 'circle-dot'
  },
  {
    slug: 'aura-kasturi-hitam',
    image: 'images/products/aura-kasturi-hitam.webp',
    imageAlt: 'Photograph of three Aura Kasturi Hitam bottles',
    name: 'Aura Kasturi Hitam',
    scentFamily: 'Deep dark musk',
    description:
      'The deeper side of kasturi. Dark, resinous and warm, with amber-like richness and a long, close-to-skin trail. Bold but composed — for those who prefer their fragrance to speak softly and last.',
    motif: 'crescent-square'
  },
  {
    slug: 'aura-kasturi-kijang-asli',
    image: 'images/products/aura-kasturi-kijang-asli.webp',
    imageAlt: 'Photograph of three Aura Kasturi Kijang Asli bottles',
    name: 'Aura Kasturi Kijang Asli',
    scentFamily: 'Classic deer musk',
    description:
      'The classic deer-musk fragrance oil: warm, rich and distinctly animalic-sweet, with legendary staying power. Revered in Malay and Islamic fragrance tradition as "wangian sunnah", it is the signature kasturi scent of the collection.',
    motif: 'antlers'
  },
  {
    slug: 'aromaterapi-bidara-fresh',
    image: 'images/products/aromaterapi-bidara-fresh.webp',
    imageAlt: 'Photograph of three Aromaterapi Bidara Fresh roll-on bottles',
    name: 'Aromaterapi Bidara Fresh',
    scentFamily: 'Fresh herbal aromatherapy oil',
    description:
      'A light, clean aromatherapy oil inspired by bidara (Ziziphus mauritiana / sidr) leaves — fresh herbal greenery with a faint nutty softness. Traditionally part of calming rituals and spiritual cleansing; a gentle, restorative scent for home and self.',
    motif: 'leaf'
  },
  {
    slug: 'aromastick-bidara-fresh',
    image: 'images/products/aromastick-bidara-fresh.webp',
    imageAlt: 'Photograph of three Aromastick Bidara Fresh inhaler sticks with keychains',
    name: 'Aromastick Bidara Fresh (Inhaler)',
    scentFamily: 'Portable herbal inhaler',
    description:
      'A pocket-size bidara aromatherapy inhaler stick on a keychain, carrying the same soft herbal note. Twist, inhale, pause — a simple breathing ritual for the desk, travel or between tasks. Compact, discreet and made for everyday calm.',
    motif: 'capsule-leaf'
  }
];

export const PRODUCTS: readonly Product[] = catalogue;
