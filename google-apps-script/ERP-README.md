# AWARIF ERP — Google Sheets module

The ERP runs entirely inside the same Google Sheet that the order-intake Web App (Code.gs) writes to. It adds an Inventory tab, a Customers view, an Expenses ledger, settings, and a dashboard dialog with orders, stock, and reporting.

## Setup

1. Open the AWARIF spreadsheet.
2. Go to **Extensions > Apps Script**. The project already contains `Code.gs` — do not modify it.
3. Add a new script file: **File > New > Script file**, name it exactly `ERP`, and paste the contents of `google-apps-script/ERP.gs`. (Apps Script adds the `.gs` extension automatically.)
4. Add an HTML file: **File > New > HTML file**, name it exactly `ERPDashboard`, and paste the contents of `google-apps-script/ERPDashboard.html`.
5. Save both files.
6. Close and reopen the spreadsheet (or reload the browser tab). The `onOpen` menu is registered on load, so it does not appear until the sheet is reloaded.
7. Use the new **AWARIF ERP** menu:
   - **Open dashboard** — opens the dashboard dialog (1100x750).
   - **Recalculate reports** — refreshes sheet setup and recomputes dashboard figures.
   - **Setup / repair sheets** — creates any missing tabs (Inventory, Expenses, Settings) with headers and seeds the 7 products into Inventory (default stock 50, restock alert at 5).

## Tabs

| Tab | Columns | Notes |
|---|---|---|
| Orders | existing 13 columns | Written by Code.gs, read by the ERP. Status is updated from the dashboard. |
| Audit | existing 4 columns | Written by Code.gs, not used by the ERP. |
| Inventory | SKU/Slug, Product, Unit Price (MYR), Stock On Hand, Restock Alert At, Notes | Auto-seeded on first setup. Edit stock from the dashboard or directly. |
| Expenses | Date, Category, Description, Amount (MYR) | Added from the dashboard or by hand. |
| Settings | Key, Value | Business name, Seller WhatsApp number, cost-to-make per oil (MYR 6), cost per inhaler (MYR 4). |

## Notes

- The dashboard can also be deployed as a standalone Web App (Deploy > New deployment > Web app, execute as the owner) if browser access is preferred over the dialog; the UI is the same `ERPDashboard.html`.
- WhatsApp follow-up links in the order drawer require the Seller WhatsApp number in Settings (digits only, country code included, e.g. `60123456789`). Customer numbers are normalized to the `6xxxxxxxx` format.
- Profit estimates subtract shipping, cost-to-make (from Settings), and expenses from revenue. Cancelled orders are excluded from all totals.
- All server functions return `{ok: false, error}` instead of throwing, and the Orders tab is read once per call for performance.
