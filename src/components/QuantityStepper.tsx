import { useId } from 'react';

export function QuantityStepper({
  itemName,
  quantity,
  onChange,
  compact = false
}: {
  itemName: string;
  quantity: number;
  onChange: (quantity: number) => void;
  compact?: boolean;
}) {
  const id = useId();
  const min = 1;
  const max = 99;
  const clamp = (value: number) => Math.min(max, Math.max(min, Math.trunc(Number.isFinite(value) ? value : min)));

  return (
    <div className="inline-flex items-center" data-testid={`stepper-${sanitize(id)}`}>
      <button
        type="button"
        aria-label={`Decrease quantity of ${itemName}`}
        disabled={quantity <= min}
        onClick={() => onChange(clamp(quantity - 1))}
        className={`flex items-center justify-center border border-hairline bg-white text-ink hover:border-accent disabled:cursor-not-allowed disabled:opacity-40 ${
          compact ? 'h-11 w-11' : 'h-11 w-11'
        } rounded-sm`}
      >
        <span aria-hidden="true" className="text-lg leading-none">−</span>
      </button>
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={quantity}
        aria-label={`Quantity of ${itemName}`}
        onChange={(e) => {
          const parsed = parseInt(e.target.value, 10);
          if (!Number.isNaN(parsed)) onChange(clamp(parsed));
        }}
        onBlur={(e) => {
          const parsed = parseInt(e.target.value, 10);
          if (Number.isNaN(parsed)) onChange(min);
        }}
        className={`h-11 w-12 border-y border-hairline bg-white text-center text-sm tabular-nums text-ink focus:outline-none ${
          compact ? '' : ''
        }`}
      />
      <button
        type="button"
        aria-label={`Increase quantity of ${itemName}`}
        disabled={quantity >= max}
        onClick={() => onChange(clamp(quantity + 1))}
        className="flex h-11 w-11 items-center justify-center rounded-sm border border-hairline bg-white text-ink hover:border-accent disabled:cursor-not-allowed disabled:opacity-40"
      >
        <span aria-hidden="true" className="text-lg leading-none">+</span>
      </button>
    </div>
  );
}

function sanitize(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '');
}
