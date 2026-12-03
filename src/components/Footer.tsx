import { BrandMark } from './BrandMark';
import { BRAND } from '../lib/config';
import { isSheetConfigured } from '../lib/sheet';

export function Footer() {
  return (
    <footer className="mt-24 border-t border-hairline bg-white">
      <div className="mx-auto max-w-shell px-5 py-12 sm:px-8">
        <BrandMark compact />
        <p className="mt-3 font-display uppercase tracking-[0.3em] text-ink">{BRAND}</p>
        <p className="mt-4 max-w-xl text-sm text-muted">
          {BRAND} is a small Malaysian fragrance studio, making quiet scents for everyday ritual.
        </p>
        {!isSheetConfigured() ? (
          <p role="status" className="mt-4 max-w-xl border-l-2 border-accent pl-3 text-xs text-ink">
            Setup notice for the site owner: VITE_SHEETS_WEBAPP_URL is not configured. Orders are
            queued on this device and will be sent automatically once the endpoint is set.
          </p>
        ) : null}
        <p className="mt-6 text-[11px] uppercase tracking-[0.14em] text-muted">
          Scents of stillness.
        </p>
      </div>
    </footer>
  );
}
