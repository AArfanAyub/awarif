# AWARIF security notes

## Trust boundaries

The storefront is a static site. The only write path to the order sheet is a
Google Apps Script Web App deployed as an unauthenticated public endpoint
("Execute as: Me, Who has access: Anyone"). This is intentional: the sheet is
private, and the script is the only component allowed to write to it. Every
client field is treated as hostile.

## Threat model

| ID | Threat | Mitigation | Residual risk |
| --- | --- | --- | --- |
| T1 | Stranger posts fake orders | Strict field validation, seven-slug product allow-list, global rate limit, server-owned timestamp and status | Cannot be fully eliminated while access is "Anyone"; the seller verifies payment manually |
| T2 | Sheet edited or deleted | Owner-only sharing plus manual protection on Orders and Audit | Does not stop the owner or the script |
| T3 | Formula injection (=, +, -, @) | `safeCell` prefixes a single quote to any value beginning `= + - @` and strips control characters; the Items string is regenerated from the allow-list, never echoed | None known for the sheet |
| T4 | Replay / duplicate rows | Hidden Audit ledger; a duplicate reference is acknowledged under lock with no new row | Acknowledged replays are indistinguishable from success to the sender |
| T5 | Forged prices, products, postage, fulfillment | Server ignores all client totals, prices, costs, labels, timestamp and status; recomputes from its own per-slug price table and shipping table; pickup discards address and region and forces cost 0 | None known |
| T6 | Flood | 8192-byte body cap, cheap validation before any sheet or lock access, global `CacheService` counter of 30 accepted orders per hour | Determined flooding burns the whole hourly budget for legitimate orders |
| T7 | Frontend secret leakage | None by design; Vite inlines `VITE_*` values into public JavaScript, so the endpoint URL is public | The endpoint URL is discoverable; protection relies on the above |
| T8 | Backdated timestamp or self-marked Paid | Server writes its own `new Date().toISOString()` and the fixed status `Pending verification` | None known |

## Request sequence

```mermaid
sequenceDiagram
  participant B as Browser
  participant S as Apps Script Web App
  participant L as LockService
  participant O as Orders tab
  participant A as Audit tab
  participant C as CacheService

  B->>S: POST JSON (text/plain, no preflight)
  S->>S: body size <= 8192, valid JSON, plain object
  S->>S: validate reference, name, phone, email
  S->>S: validate fulfillment / region / address
  S->>S: verify payment method
  S->>S: resolve lines against CATALOG, recompute totals
  S->>L: waitLock(15000)
  S->>A: read references, dedup check
  S->>C: rate-limit counter (30/hour)
  S->>O: append row (13 columns)
  S->>A: append ledger row
  S-->>B: {"ok":true,"reference":"..."}
  Note over S: any failure returns {"ok":false,"error":"Order could not be accepted."}
```

Validation happens in a fixed order — body, reference, name, phone, email,
fulfillment, payment method, lines — and the script lock is acquired only
after all cheap validation passes, so rejected requests never touch the sheet.

## Manual sheet protection steps

1. Open the private spreadsheet as owner. Share -> General access: Anyone
   with the link -> Restricted; remove all collaborators except the owner;
   verify in an incognito window that sign-in is required.
2. Create the Audit tab if missing and put
   `Timestamp | Reference | Units | Total (MYR)` in A1:D1. Creating it first
   lets you protect and hide it.
3. Right-click Orders -> Protect sheet -> Only you -> Save; confirm the lock
   icon.
4. Right-click Audit -> Protect sheet -> Only you -> Save; then right-click
   Audit -> Hide sheet.
5. Verify with a non-owner account: edits blocked on both tabs, Audit hidden,
   both lock icons present, owner can still edit.
6. Extensions -> Apps Script -> Deploy -> Manage deployments -> confirm
   Execute as Me and Who has access Anyone. This is intentional; sheet
   protection does not block the script.
7. If the `/exec` URL leaks: Deploy -> New deployment, remove the old
   deployment, set `VITE_SHEETS_WEBAPP_URL` to the new URL, rebuild and
   redeploy.

## Residual risks

- Fake orders from anonymous callers are possible; the rate limit and manual
  payment verification bound the damage.
- The hourly rate limit is global, not per-caller.
- Orders queue in the customer's `localStorage` when the endpoint fails;
  queued orders are visible only on that device until a later page load
  flushes them.
