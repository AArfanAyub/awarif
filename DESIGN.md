# AWARIF design notes

## Tokens

| Token | Value | Use |
| --- | --- | --- |
| Ivory | `#FAF8F4` | Page background |
| Ink | `#1C1A17` | Primary text, buttons |
| Accent | `#B45B3E` | Terracotta accents, focus outline, error rules |
| Hairline | `#E5DFD6` | 1px borders on cards, inputs, panels, dividers |
| Muted | `#6F6860` | Secondary text, eyebrows |
| White | `#FFFFFF` | Cards, drawer, panels, receipt paper |
| Accent wash | `#F7EDE8` | Receipt notice band |

Contrast: ink on ivory 16.37:1; muted on ivory 5.18:1; white on accent
4.66:1; accent on ivory 4.39:1. Small accent text appears only on white
surfaces; on ivory, accent is used for large display text and non-text
indicators only. WCAG AA throughout.

## Typography

- Display serif (Georgia / Iowan Old Style): hero 36-60px, section headings
  24-30px, card titles 20px, prices with tabular numerals.
- System sans: body 14-16px.
- Labels and eyebrows: 10-12px uppercase, 0.14-0.3em tracking.

## Spacing and surfaces

- 4px spacing scale (Tailwind defaults). 48-96px between major sections, 24px
  inner card padding.
- Shell max-width 1200px, centred; 20px side padding on phones, 32px from 640px.
- Borders are exactly 1px solid `#E5DFD6`. 2px rules are reserved for accent
  markers (price eyebrow, error and notice left rules) and the focus outline.
- Radius 2px everywhere. No gradients, no shadows; depth comes from border
  colour, accent rules, underline and text colour.

## Screens

### Home

Sticky 64px header (brand button left, cart button right) over a centred hero:
brand mark, wordmark, "Scents of stillness.", supporting line, price eyebrow
with 2px accent left rule, one ink CTA scrolling to the catalogue. Catalogue
grid: 1 column under 640px, 2 at 640px, 3 at 1024px, 20px gap.

### Product card

White, hairline border, 24px padding, accent border on hover. Clickable mark
and name (aria-label "View details for {name}"), monoline mark in a 112px
zone, serif title, uppercase scent family, tabular price. Footer row above a
hairline: compact stepper and full-width Add to cart that reads "Added" for
1800ms with `aria-live="polite"`.

### Product detail

Back link, two columns from 768px: left white panel with a 128px accent mark,
right scent-family eyebrow with 2px accent rule, serif title, description,
price, stepper and accent Add to cart that opens the drawer. Unknown slugs get
"This scent is not in the collection." plus a back link.

### Cart drawer

Right-side modal dialog over a 30% ink scrim; closes on scrim click, Escape,
or the close button, which receives focus on open. Rows show name, per-unit
price, Remove, compact stepper and line total. Footer shows unit count,
Subtotal and the serif total; Checkout is disabled when empty.

### Checkout

Two columns from 1024px (form + 360px sticky summary). Fields: full name,
Malaysian mobile phone, email, fulfillment segmented control (Delivery
default / Self-pickup), delivery address textarea and shipping region select
(delivery only, both hidden for pickup with a "Collect from seller — no
postage" status line), payment confirmation checkbox gating submit. Errors
render as accent-ruled `role="alert"` paragraphs with `aria-invalid` and
`aria-describedby`; they clear as fields are corrected. The address rule also
requires a 5-digit Malaysian postcode.

### Payment panel

White bordered panel with the DuitNow QR at 176px, payee-named alt text, a
missing-image status message, the interoperability note, three numbered steps
and the confirmation checkbox.

### Success

Centred panel with the reference, MYT date and time, customer details,
fulfillment/collection or address, subtotal, postage and total, the uppercase
WhatsApp notice on an accent wash, an italic serif closing line, Download
receipt (busy state "Preparing receipt…") and Continue shopping. A
`role="status"` line appears when the order was queued locally. Order status
is never shown.

### Receipt PNG

Canvas 2D at 2x scale, 760px page width, item table with QTY/UNIT/AMOUNT
columns, subtotal, postage and TOTAL rows, brand mark, QR block with
instructions, accent wash WhatsApp band, italic closing line. Filename
`AWARIF-receipt-<reference>.png`. Invalid dates render as an em dash.

## Touch targets and motion

All interactive elements are at least 44x44px. `:focus-visible` is a 2px
accent outline offset 2px. Buttons, links, inputs and labels transition over
150ms; the reduced-motion block collapses animation and transition durations
to 0.01ms and scroll behaviour to auto, and scroll actions respect
`prefers-reduced-motion` via `matchMedia`.

## Accessibility summary

Semantic header/main/section/aside/footer; sr-only catalogue heading; dialog
role with `aria-modal`; `role="alert"` errors and `role="status"` notices;
descriptive aria-labels for stepper, cart and detail links; decorative SVGs
marked `aria-hidden`; QR alt text names the payee; keyboard support includes
Tab, Enter/Space, Escape to close the drawer with focus returned; 320px
minimum width; breakpoints at 640, 768 and 1024px.
