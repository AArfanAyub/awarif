import { useState } from 'react';
import { PAYEE_NAME, PAYMENT_QR_ALT } from '../lib/config';
import { formatMYR } from '../lib/pricing';

export function PaymentPanel({ total }: { total: number }) {
  const [qrFailed, setQrFailed] = useState(false);

  return (
    <section aria-labelledby="payment-heading" className="mt-8 border border-hairline bg-white p-6">
      <h3 id="payment-heading" className="font-display text-xl text-ink">
        Payment
      </h3>
      <p className="mt-2 text-sm text-ink">
        Pay with Touch 'n Go eWallet — scan this DuitNow QR.
      </p>
      <div className="mt-4">
        {qrFailed ? (
          <p role="status" className="border-l-2 border-accent pl-3 text-xs text-ink">
            QR image is missing. Add the supplied image at public/images/payment-qr.png before going live.
          </p>
        ) : (
          <img
            src={`${import.meta.env.BASE_URL}images/payment-qr.png`}
            alt={PAYMENT_QR_ALT.replace('{PAYEE_NAME}', PAYEE_NAME)}
            width={176}
            height={176}
            onError={() => setQrFailed(true)}
            className="h-44 w-44 rounded-sm border border-hairline bg-white object-contain p-2"
          />
        )}
      </div>
      <p className="mt-2 text-[11px] text-muted">
        DuitNow QR can be scanned in Touch 'n Go eWallet and most Malaysian banking apps.
      </p>
      <ol className="mt-4 list-none space-y-1 text-sm text-ink">
        <li>1. Open Touch 'n Go eWallet.</li>
        <li>2. Scan the QR code above.</li>
        <li>3. Pay {formatMYR(total)}.</li>
      </ol>
    </section>
  );
}
