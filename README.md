<div align="center">

# AWARIF

**A complete e-commerce storefront on 100% free infrastructure — no backend server, no database, no monthly bills.**

[![Live demo](https://img.shields.io/badge/live-awarif.pages.dev-B45B3E?logo=cloudflare&logoColor=white)](https://awarif.pages.dev)
[![GitHub Pages](https://img.shields.io/badge/mirror-gh--pages-1C1A17?logo=github&logoColor=white)](https://aarfanayub.github.io/awarif/)
[![CI](https://github.com/AArfanAyub/awarif/actions/workflows/deploy.yml/badge.svg)](https://github.com/AArfanAyub/awarif/actions/workflows/deploy.yml)
[![Tests](https://img.shields.io/badge/tests-36%20passing-2EA043)](#testing)
[![License: MIT](https://img.shields.io/badge/license-MIT-6F6860)](LICENSE)

**Scents of stillness.** · Malaysian heritage fragrance, sold calmly.

[Live demo](https://awarif.pages.dev) · [Visual walkthrough](https://aarfanayub.github.io/awarif/guide.html) · [Security model](SECURITY.md) · [Design system](DESIGN.md) · [ERP](google-apps-script/ERP-README.md)

</div>

---

## The problem it solves

A solo seller with seven products and no budget faces a choice between marketplace fees, monthly Shopify bills, or a broken "DM to order" workflow in WhatsApp. AWARIF removes the trade-off: a real storefront — catalogue, cart, checkout, payment, receipts, and an order ledger — running entirely on free tiers, with the only operational cost being **RM0/month**.

The architecture proves a point worth judging: **you can build a trustworthy, abuse-resistant e-commerce flow with no server you control**, as long as you never trust the client and treat the one public endpoint as hostile territory.

## Screenshots

| Catalogue | Checkout | Receipt |
| --- | --- | --- |
| ![Catalogue with real product photos](docs/screenshots/home.png) | ![Checkout form with payment panel](docs/screenshots/checkout.png) | ![Downloadable PNG receipt](docs/screenshots/receipt.png) |

**Want the full tour?** The [visual walkthrough](https://aarfanayub.github.io/awarif/guide.html) covers all 11 screens — from the customer's first tap to the seller's monthly profit report — with screenshots of every step, including the ERP inside Google Sheets.

## Headline feature: the built-in ERP

The same Google Sheet that receives orders is also a **full ERP**, opened from a custom "AWARIF ERP" menu inside the spreadsheet. No second app, no admin server, no extra subscription:

| Module | What it does |
| --- | --- |
| **Dashboard** | KPI cards (revenue / orders / profit / pending count), one-click **"Mark verified"** for new orders, units-sold bars per product, low-stock alerts, recent orders |
| **Orders** | Search by reference or customer, status filters, color-coded status pipeline (`Pending verification → Verified → Shipped → Completed / Cancelled`), detail drawer with a WhatsApp follow-up link per customer |
| **Inventory** | Auto-seeded per-product stock with +/- adjustments and restock alert thresholds |
| **Customers** | Derived automatically from orders — order count, total spent, last order, sorted by value |
| **Expenses** | Category/amount entry, feeds directly into profit calculations |
| **Reports** | Monthly revenue vs expenses, per-product units and revenue, cost-of-goods and profit estimate from editable per-product cost settings |
| **Settings** | Business name, seller WhatsApp number, per-product costs (kasturi oil, bidara oil, inhaler) |

It is a ~1,800-line Google Apps Script module ([`ERP.gs`](google-apps-script/ERP.gs) + [`ERPDashboard.html`](google-apps-script/ERPDashboard.html)) served through `HtmlService` as a dialog over the sheet — GitHub-style UI, zero external dependencies, installable in two pastes. Setup: [`ERP-README.md`](google-apps-script/ERP-README.md).

## The customer flow

```mermaid
flowchart LR
  A[Customer<br/>browses 7 products] --> B[Cart + checkout<br/>validated locally]
  B -->|POST text/plain JSON| C[Apps Script Web App<br/>server-side validation]
  C -->|append row| D[(Orders tab<br/>13-column ledger)]
  C -->|append row| E[(Audit tab<br/>hidden dedup ledger)]
  B -->|download| F[PNG receipt<br/>AWARIF-YYYYMMDD-XXXXX]
  B -.->|offline / timeout| G[(localStorage queue<br/>auto-retry 3 attempts)]
```

1. **Browse and cart** — seven products, quantity steppers, live totals. The cart survives page reloads via versioned `localStorage`.
2. **One-page checkout** — Malaysian phone regex, postcode-aware address validation, delivery vs. self-pickup, live postage calculation (West RM7 / East RM10).
3. **Pay by scanning** — the seller's real DuitNow QR, scannable in Touch 'n Go eWallet and Malaysian banking apps. The customer confirms payment with a checkbox; the seller verifies manually.
4. **Receipt** — a canvas-generated PNG receipt with a collision-resistant reference (`AWARIF-20261203-LICJF`, 5 random base-36 characters) and MYT timestamps.
5. **Order ledger** — the order is POSTed to a Google Apps Script Web App that writes into a **private** Google Sheet. If the network fails, the order queues locally and retries automatically — the customer never sees an error.

## Why the architecture is safe (the part judges ask about)

The order endpoint is **public and unauthenticated by design** — there is no login, no server, no secret in the frontend. AWARIF treats this as the core engineering constraint and defends it with eight concrete controls (full threat model in [SECURITY.md](SECURITY.md)):

| Threat | Defense |
| --- | --- |
| Forged prices / totals / postage | Server **recomputes everything** from its own price table; client numbers are ignored entirely |
| Fake products | Strict slug allow-list — unknown product names are rejected, the items string is regenerated from canonical names |
| Formula injection (`=`, `+`, `-`, `@`) | `safeCell()` strips control characters and neutralises spreadsheet formula prefixes |
| Replay attacks | Hidden Audit ledger + `LockService` — a duplicate reference is acknowledged but **never written twice** |
| Order flooding | 8,192-byte body cap, validation before any sheet access, global 30 orders/hour rate limit via `CacheService` |
| Backdated timestamps / self-marked "Paid" | Server writes its own `new Date()` and a fixed `Pending verification` status — the client cannot set either |
| Network failure / timeout | 10-second `AbortController`, then a 3-attempt localStorage retry queue with linear backoff |
| Frontend secret leakage | None exists — Vite inlines `VITE_*` publicly, so the design assumes the endpoint URL is public |

The result: a stranger who discovers the endpoint can write **garbage that gets rejected**, or **duplicate orders that get deduplicated**, but cannot forge prices, inflate quantities beyond caps, inject formulas into the sheet, or mark anything as paid.

## Engineering highlights

- **Strict TypeScript** (`noUnusedLocals`, `noUncheckedLineAccess`-grade settings) — the whole storefront compiles with `tsc --noEmit` before any build.
- **36 Vitest tests**, including a **13-test harness that executes the real Apps Script `Code.gs` in Node's `vm` sandbox** with mocked `SpreadsheetApp`, `CacheService`, `LockService` and `ContentService` — server logic is tested without deploying anything.
- **CI gates deploys on tests**: the GitHub Actions workflow runs `npm test` before `npm run build`; a red build never reaches production.
- **Zero-dependency receipt generation** — the PNG receipt is drawn with native Canvas 2D at 2× scale; no PDF or image library shipped to the customer.
- **Accessibility as a spec, not an afterthought** — dialog semantics, `role="alert"` errors, 44×44px touch targets, WCAG AA contrast on every surface, focus-visible outlines, `prefers-reduced-motion` respected.
- **One config file to rebrand** — brand, prices, catalogue, payee, and colour tokens live in `src/lib/config.ts`; the next seller reuses this codebase by editing one file and re-pasting the Apps Script.
- **Built-in ERP on the same sheet** — verification workflow, stock control, CRM, expense tracking and monthly P&L reports run as an Apps Script dialog over the order ledger, so the "database" is also the back office (see [ERP-README.md](google-apps-script/ERP-README.md)).

## Testing

```bash
npm test
```

36 tests across 5 suites: pricing and clamping, UTC+8 reference generation and randomness, shipping and pickup payloads, receipt line building, and the Apps Script harness (west/east postage recompute, forged-cost rejection, legacy payload parsing, replay dedup with lock release, formula-injection neutralisation, 31st-order rate-limit rejection, generic failure body on every rejection).

## Run locally

```bash
npm install
cp .env.example .env   # optional: fill VITE_SHEETS_WEBAPP_URL
npm run dev            # http://localhost:5173
npm run test
npm run build
```

Without an endpoint configured, checkout still completes and orders queue on the device — the site is demo-safe out of the box.

## Deployment (all free tiers)

**Stack:** Vite 6 · React 18 · TypeScript 5.7 (strict) · Tailwind CSS 3.4 · Vitest 2.1 · Google Apps Script · GitHub Actions · Cloudflare Pages

### 1. Google Sheet (the "database" + ERP host)

1. Create a private Google Sheet → **Extensions → Apps Script** → paste [`google-apps-script/Code.gs`](google-apps-script/Code.gs).
2. Add a second script file `ERP` and an HTML file `ERPDashboard` (exact names) with the contents of [`google-apps-script/ERP.gs`](google-apps-script/ERP.gs) and [`google-apps-script/ERPDashboard.html`](google-apps-script/ERPDashboard.html) — this enables the ERP.
3. **Deploy → New deployment → Web app** — Execute as: **Me**, access: **Anyone** (the Web App is only the order endpoint; the ERP runs inside the sheet itself).
4. Reload the spreadsheet → the **AWARIF ERP** menu appears → *Setup / repair sheets* once, then *Open dashboard*. Details: [`ERP-README.md`](google-apps-script/ERP-README.md).
5. Health check: `GET /exec` must return `{"ok":true,"service":"AWARIF order log","columns":13}`.
6. Protect the Orders tab, protect + hide the Audit tab (steps in [SECURITY.md](SECURITY.md)).

### 2. Frontend

- **Cloudflare Pages** (live): build `npm run build`, output `dist`, env `VITE_SHEETS_WEBAPP_URL`.
- **GitHub Pages** (mirror): push to `main` — the workflow tests, builds with `VITE_BASE_PATH=/awarif/`, and deploys. Requires the repo secret `VITE_SHEETS_WEBAPP_URL`.
- The URL is inlined by Vite at build time; there is deliberately **no runtime secret** in the frontend.

## Data model (13-column Orders ledger)

| # | Column | Note |
| --- | --- | --- |
| 1 | Timestamp | server-generated ISO — client can never backdate |
| 2 | Reference | `AWARIF-YYYYMMDD-XXXXX`, deduplicated |
| 3–6 | Name / Phone / Email / Address | validated, injection-neutralised |
| 7 | Shipping Region | label string from server table |
| 8 | Shipping Cost (MYR) | recomputed server-side |
| 9 | Items | canonical `Name xQTY` string, rebuilt from allow-list |
| 10–11 | Total Units / Total (MYR) | recomputed server-side |
| 12 | Payment Method | fixed constant |
| 13 | Status | always `Pending verification` — seller verifies payment manually |

## Honest limitations

- Payment verification is **manual by design** — the seller matches references against their CIMB/Touch 'n Go history in the private sheet. No payment API keys, no settlement risk.
- The public endpoint can be abused at the margins (fake orders that get rejected, garbage rows that never appear); the rate limit and dedup bound the damage, they don't eliminate intent.
- The ERP reads the full Orders history per dashboard load — fine at hackathon scale, would need pagination past a few thousand rows.
- No order-status lookup for customers yet (planned: rate-limited reference lookup via `doGet`).

## Roadmap

- WhatsApp deep link on the receipt (prefilled reference + name) — config slot already exists.
- Order-status lookup by reference, rate-limited through `doGet`.
- Malaysian state auto-detection from postcode prefixes.
- Stock auto-decrement when orders are verified (ERP currently tracks stock manually).

## Licence

MIT — see [LICENSE](LICENSE). The owner's payment QR (`public/images/payment-qr.png`) and product photography are excluded from the code licence.
