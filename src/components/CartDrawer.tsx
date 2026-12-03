import { useEffect, useRef } from 'react';
import type { CartLineView } from '../types';
import { QuantityStepper } from './QuantityStepper';
import { formatMYR } from '../lib/pricing';

export function CartDrawer({
  open,
  views,
  units,
  subtotal,
  onClose,
  onSetQuantity,
  onRemove,
  onCheckout
}: {
  open: boolean;
  views: CartLineView[];
  units: number;
  subtotal: number;
  onClose: () => void;
  onSetQuantity: (slug: string, quantity: number) => void;
  onRemove: (slug: string) => void;
  onCheckout: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50">
      <div
        className="absolute inset-0 bg-ink/30"
        aria-hidden="true"
        onClick={onClose}
      />
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
        className="absolute right-0 top-0 flex h-full w-full max-w-md flex-col border-l border-hairline bg-ivory"
      >
        <div className="flex items-center justify-between border-b border-hairline px-6 py-4">
          <h2 id="cart-title" className="font-display text-2xl text-ink">
            Your cart
          </h2>
          <button
            ref={closeRef}
            type="button"
            aria-label="Close cart"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-sm border border-hairline bg-white text-ink hover:border-accent"
          >
            <span aria-hidden="true" className="text-xl leading-none">×</span>
          </button>
        </div>

        {views.length === 0 ? (
          <div className="flex flex-1 flex-col items-start gap-2 px-6 py-10">
            <p className="text-sm text-ink">Your cart is empty.</p>
            <p className="text-sm text-muted">Choose a scent to begin.</p>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto px-6 py-4">
            <ul>
              {views.map((view) => (
                <li key={view.slug} className="border-b border-hairline py-4 last:border-b-0">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-display text-lg text-ink">{view.product.name}</p>
                      <p className="mt-1 text-xs text-muted">
                        {formatMYR(view.unitPrice)} each
                      </p>
                      <button
                        type="button"
                        onClick={() => onRemove(view.slug)}
                        className="mt-1 text-xs text-muted underline hover:text-accent"
                      >
                        Remove
                      </button>
                    </div>
                    <div className="text-right">
                      <QuantityStepper
                        itemName={view.product.name}
                        quantity={view.quantity}
                        onChange={(q) => onSetQuantity(view.slug, q)}
                        compact
                      />
                      <p className="mt-2 text-sm tabular-nums text-ink">
                        {formatMYR(view.lineTotal)}
                      </p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="border-t border-hairline px-6 py-6">
          <div className="flex items-baseline justify-between">
            <p className="text-xs uppercase tracking-[0.14em] text-muted">{units} unit(s)</p>
            <p className="text-xs uppercase tracking-[0.14em] text-muted">Subtotal</p>
          </div>
          <p className="mt-1 text-right font-display text-3xl tabular-nums text-ink">
            {formatMYR(subtotal)}
          </p>
          <button
            type="button"
            disabled={views.length === 0}
            onClick={onCheckout}
            className="mt-4 h-11 w-full rounded-sm bg-ink text-xs uppercase tracking-[0.14em] text-white hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            Checkout
          </button>
        </div>
      </aside>
    </div>
  );
}
