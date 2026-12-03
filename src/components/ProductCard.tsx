import { useState } from 'react';
import type { Product } from '../types';
import { ProductMark } from './ProductMark';
import { QuantityStepper } from './QuantityStepper';
import { formatMYR } from '../lib/pricing';

export function ProductCard({
  product,
  unitPrice,
  onAdd,
  onView
}: {
  product: Product;
  unitPrice: number;
  onAdd: (slug: string, quantity: number) => void;
  onView: (slug: string) => void;
}) {
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    onAdd(product.slug, quantity);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1800);
  };

  return (
    <article className="flex flex-col rounded-sm border border-hairline bg-white p-6 hover:border-accent">
      <button
        type="button"
        aria-label={`View details for ${product.name}`}
        onClick={() => onView(product.slug)}
        className="text-left"
      >
        <div className="flex h-28 items-start">
          {product.image ? (
            <img
              src={`${import.meta.env.BASE_URL}${product.image}`}
              alt={product.imageAlt ?? product.name}
              loading="lazy"
              className="h-28 w-full rounded-sm border border-hairline object-cover"
            />
          ) : (
            <ProductMark motif={product.motif} className="h-16 w-16 text-ink" />
          )}
        </div>
        <h3 className="font-display text-xl text-ink">{product.name}</h3>
        <p className="mt-1 text-[10px] uppercase tracking-[0.14em] text-muted">
          {product.scentFamily}
        </p>
        <p className="mt-2 text-sm tabular-nums text-ink">{formatMYR(unitPrice)}</p>
      </button>
      <div className="mt-5 flex flex-col gap-3 border-t border-hairline pt-5 sm:flex-row sm:items-center">
        <QuantityStepper itemName={product.name} quantity={quantity} onChange={setQuantity} compact />
        <button
          type="button"
          onClick={handleAdd}
          aria-live="polite"
          className="h-11 flex-1 rounded-sm bg-ink px-4 text-xs uppercase tracking-[0.14em] text-white hover:bg-accent active:bg-accent"
        >
          {added ? 'Added' : 'Add to cart'}
        </button>
      </div>
    </article>
  );
}
