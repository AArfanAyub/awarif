import { useState } from 'react';
import type { Order } from '../types';
import { formatMYR } from '../lib/pricing';
import { renderReceipt, receiptFilename } from '../lib/receiptCanvas';

const dateFmt = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kuala_Lumpur',
  day: '2-digit',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false
});

function formatMYT(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '—' : dateFmt.format(d);
}

export function ReceiptView({
  order,
  queuedNotice,
  onContinue
}: {
  order: Order;
  queuedNotice: string | null;
  onContinue: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  const download = async () => {
    setBusy(true);
    setError(false);
    try {
      const blob = await renderReceipt(order);
      if (!blob) {
        setError(true);
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = receiptFilename(order.reference);
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  const pickup = order.fulfillment === 'pickup';

  return (
    <section className="mx-auto max-w-2xl py-16 sm:py-24">
      <p className="text-xs uppercase tracking-[0.2em] text-muted">Your order</p>
      <h1 className="mt-3 font-display text-4xl text-ink sm:text-5xl">Keep this reference.</h1>
      <p className="mt-3 text-sm text-muted">
        A receipt with these details is ready to download.
      </p>

      {queuedNotice ? (
        <p role="status" className="mt-6 border-l-2 border-accent pl-3 text-xs text-ink">
          {queuedNotice}
        </p>
      ) : null}

      <div className="mt-8 border border-hairline bg-white p-7 sm:p-9">
        <dl className="grid gap-3 text-sm">
          <div className="flex justify-between gap-6">
            <dt className="text-muted">Reference</dt>
            <dd className="font-mono text-ink">{order.reference}</dd>
          </div>
          <div className="flex justify-between gap-6">
            <dt className="text-muted">Date &amp; time (MYT)</dt>
            <dd className="tabular-nums text-ink">{formatMYT(order.timestamp)}</dd>
          </div>
          <div className="flex justify-between gap-6">
            <dt className="text-muted">Name</dt>
            <dd className="text-ink">{order.name}</dd>
          </div>
          <div className="flex justify-between gap-6">
            <dt className="text-muted">Email</dt>
            <dd className="text-ink">{order.email}</dd>
          </div>
          <div className="flex justify-between gap-6">
            <dt className="text-muted">Phone</dt>
            <dd className="text-ink">{order.phone}</dd>
          </div>
          <div className="flex justify-between gap-6">
            <dt className="text-muted">Fulfillment</dt>
            <dd className="text-ink">{order.shippingLabel}</dd>
          </div>
          {pickup ? (
            <div className="flex justify-between gap-6">
              <dt className="text-muted">Collection</dt>
              <dd className="text-ink">Collect from seller — no postage</dd>
            </div>
          ) : (
            <div className="flex justify-between gap-6">
              <dt className="text-muted">Delivery address</dt>
              <dd className="text-right text-ink">{order.address}</dd>
            </div>
          )}
          <div className="flex justify-between gap-6">
            <dt className="text-muted">Subtotal (items)</dt>
            <dd className="tabular-nums text-ink">{formatMYR(order.itemsSubtotal)}</dd>
          </div>
          <div className="flex justify-between gap-6">
            <dt className="text-muted">Postage — {order.shippingLabel}</dt>
            <dd className="tabular-nums text-ink">{formatMYR(order.shippingCost)}</dd>
          </div>
          <div className="mt-2 flex justify-between border-t border-hairline pt-3">
            <dt className="text-ink">Total (MYR)</dt>
            <dd className="font-display text-2xl tabular-nums text-ink">
              {formatMYR(order.totalMYR)}
            </dd>
          </div>
        </dl>
      </div>

      <p
        role="status"
        className="mt-8 border-l-2 border-accent bg-accent/5 px-4 py-3 text-xs font-semibold tracking-[0.06em] text-ink"
      >
        WE WILL CONTACT YOU AT WHATSAPP WHEN ORDER IS CONFIRM AND FOLLOW UP.
      </p>

      <p className="mt-8 text-center font-display text-lg italic text-accent">
        Thank you for your order.
      </p>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <button
          type="button"
          onClick={download}
          disabled={busy}
          className="h-11 flex-1 rounded-sm bg-ink text-xs uppercase tracking-[0.14em] text-white hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
        >
          {busy ? 'Preparing receipt…' : 'Download receipt'}
        </button>
        <button
          type="button"
          onClick={onContinue}
          className="h-11 flex-1 rounded-sm border border-hairline bg-white text-xs uppercase tracking-[0.14em] text-ink hover:border-accent"
        >
          Continue shopping
        </button>
      </div>
      {error ? (
        <p role="alert" className="mt-4 border-l-2 border-accent pl-3 text-xs text-ink">
          The receipt could not be prepared. Please try again.
        </p>
      ) : null}
    </section>
  );
}
