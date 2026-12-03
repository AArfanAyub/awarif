# AWARIF

A small e-commerce storefront for seven Malaysian heritage fragrance and aroma
products. Customers browse the collection, build a cart, fill one checkout
form, pay by scanning a DuitNow QR in Touch 'n Go eWallet, and download a PNG
receipt with an auto-generated reference. Every confirmed order is written into
a private Google Sheet through a Google Apps Script Web App. Payment
verification stays manual for the seller.

Live demo (after first deploy): `https://<owner>.github.io/awarif/`

## Screenshots

| Home | Checkout | Receipt |
| --- | --- | --- |
| ![Home](docs/screenshots/home.png) | ![Checkout](docs/screenshots/checkout.png) | ![Receipt](docs/screenshots/receipt.png) |

## How it works

```mermaid
flowchart LR
  A[Browser<br/>checkout form] -->|POST text/plain JSON| B[Apps Script Web App<br/>validation + lock]
  B -->|append row| C[(Orders tab<br/>13 columns)]
  B -->|append row| D[(Audit tab<br/>dedup ledger)]
```

1. The browser validates the form and computes an order preview from a
   per-product price table.
2. On confirm, the order is POSTed as `text/plain` JSON to the Apps Script
   Web App. If the request fails or times out (10 s), the order is queued in
   `localStorage` and retried on the next page load.
3. The script re-validates everything server-side, recomputes prices and
   postage from its own catalogue, deduplicates by reference, rate-limits
   accepted orders, and appends one row to Orders and one to Audit.
4. The customer sees a receipt they can download as a PNG. Order status is
   never shown; the seller verifies payment manually.

## Security in one paragraph

The Apps Script endpoint is an unauthenticated public write endpoint, so every
client field is treated as hostile. The script validates the reference, name,
phone, email, fulfillment, address and lines against strict rules and an
allow-list of seven product slugs, ignores all client-supplied totals, prices,
costs, timestamps and status, regenerates the items string from the allow-list,
neutralises formula injection with `safeCell`, deduplicates replays through a
hidden Audit ledger under a script lock, and rate-limits to 30 accepted orders
per hour via `CacheService`. Failures always return the same generic rejection
body. Details in [SECURITY.md](SECURITY.md).

## Pricelist

| Product | Price |
| --- | --- |
| Aura Kasturi Raudah / Gaharu / Putih / Hitam / Kijang Asli | RM14.00 |
| Aromaterapi Bidara Fresh | RM14.00 |
| Aromastick Bidara Fresh (Inhaler) | RM10.00 |

Postage: West Malaysia RM7.00, East Malaysia RM10.00, self-pickup free.

## Run locally

```bash
npm install
cp .env.example .env   # then fill VITE_SHEETS_WEBAPP_URL (optional locally)
npm run dev            # http://localhost:5173
npm run test
npm run build
```

With no endpoint configured, checkout still completes and orders queue on the
device; a setup notice is shown to the site owner in the footer.

## Deploy

### Google Apps Script (order log)

1. Create a private Google Sheet.
2. Extensions -> Apps Script, paste the entire contents of
   [google-apps-script/Code.gs](google-apps-script/Code.gs).
3. Deploy -> New deployment -> Web app, Execute as: Me, Who has access: Anyone.
   Authorise and copy the `/exec` URL.
4. Put the URL into `.env` (`VITE_SHEETS_WEBAPP_URL`), the host environment
   variable, or the GitHub secret — then rebuild, because Vite inlines the
   value.
5. Whenever `Code.gs` changes, create a NEW deployment/version; an old `/exec`
   URL keeps serving the old script.
6. Health check: `GET <exec-url>` must return `{"ok":true,"service":"AWARIF order log","columns":13}`.
7. Protect the Orders and Audit tabs manually (see SECURITY.md).

### GitHub Pages

- Make the repo public, set Pages source to GitHub Actions.
- Add a repository secret `VITE_SHEETS_WEBAPP_URL`.
- Push to `main`. The workflow runs `npm ci`, `npm test`, then
  `npm run build` with `VITE_BASE_PATH=/awarif/` and deploys `dist`.

### Cloudflare Pages

- Connect the repo. Build command `npm run build`, output directory `dist`.
- Set environment variable `VITE_SHEETS_WEBAPP_URL`; leave `VITE_BASE_PATH`
  unset for `*.pages.dev`.
- CLI alternative: `npm run deploy`.

## Sheet schema (13 columns, Orders tab)

| # | Column |
| --- | --- |
| 1 | Timestamp (server-generated ISO) |
| 2 | Reference (`AWARIF-YYYYMMDD-XXXXX`) |
| 3 | Name |
| 4 | Phone |
| 5 | Email |
| 6 | Address (empty for pickup) |
| 7 | Shipping Region (label) |
| 8 | Shipping Cost (MYR) |
| 9 | Items (`Name xQTY; Name xQTY`) |
| 10 | Total Units |
| 11 | Total (MYR) |
| 12 | Payment Method |
| 13 | Status (`Pending verification`) |

## Limitations

- Payment verification is manual; the sheet Status column is the source of
  truth for the seller.
- The Apps Script endpoint is public by design; abuse is limited by validation,
  dedup and the rate limit, not eliminated.
- The shipped `public/images/payment-qr.png` is a clearly marked placeholder.
  Replace it with the owner's DuitNow QR before going live.
- No admin dashboard; the seller works directly in the private sheet.

## Licence

MIT — see [LICENSE](LICENSE). `public/images/payment-qr.png` is excluded from
the code licence.
