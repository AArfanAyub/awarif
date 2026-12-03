import { useMemo, useState } from 'react';
import type { CartLineView, Customer } from '../types';
import { QuantityStepper } from './QuantityStepper';
import { PaymentPanel } from './PaymentPanel';
import { formatMYR } from '../lib/pricing';
import { PICKUP_HINT, PICKUP_LABEL, SHIPPING } from '../lib/shipping';
import { computeTotals, computeUnits, computeItemsSubtotal } from '../lib/orders';

const PHONE_RE = /^(?:\+60|0)1\d[\s-]?\d{3}[\s-]?\d{4}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CONTROL_RE = /[\u0000-\u001F\u007F-\u009F]/;
const POSTCODE_RE = /\b\d{5}\b/;

interface Errors {
  name?: string;
  phone?: string;
  email?: string;
  address?: string;
  shippingRegion?: string;
  paymentConfirmed?: string;
}

export function CheckoutForm({
  views,
  submitting,
  onSubmit
}: {
  views: CartLineView[];
  submitting: boolean;
  onSubmit: (customer: Customer, paymentConfirmed: boolean) => void;
}) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [fulfillment, setFulfillment] = useState<'delivery' | 'pickup'>('delivery');
  const [address, setAddress] = useState('');
  const [shippingRegion, setShippingRegion] = useState<'west' | 'east' | ''>('');
  const [paymentConfirmed, setPaymentConfirmed] = useState(false);
  const [errors, setErrors] = useState<Errors>({});

  const totals = useMemo(
    () => computeTotals({ views, fulfillment, shippingRegion }),
    [views, fulfillment, shippingRegion]
  );
  const units = useMemo(() => computeUnits(views), [views]);
  const itemsSubtotal = useMemo(() => computeItemsSubtotal(views), [views]);

  const validate = (): boolean => {
    const next: Errors = {};
    if (name.trim().length < 2) next.name = 'Enter your full name.';
    const normalizedPhone = phone.trim().replace(/\s+/g, ' ');
    if (!PHONE_RE.test(normalizedPhone)) {
      next.phone = 'Enter a Malaysian mobile number, e.g. 012-345 6789.';
    }
    if (!EMAIL_RE.test(email.trim())) next.email = 'Enter a valid email address.';
    if (fulfillment === 'delivery') {
      const trimmed = address.trim();
      if (
        trimmed.length < 10 ||
        trimmed.length > 300 ||
        CONTROL_RE.test(trimmed) ||
        !POSTCODE_RE.test(trimmed)
      ) {
        next.address = 'Enter a full delivery address (at least 10 characters), including a 5-digit postcode.';
      }
      if (shippingRegion !== 'west' && shippingRegion !== 'east') {
        next.shippingRegion = 'Select a shipping region.';
      }
    }
    if (!paymentConfirmed) {
      next.paymentConfirmed = 'Please confirm that you have completed the payment.';
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || views.length === 0) return;
    if (!validate()) return;
    onSubmit(
      { name: name.trim(), phone: phone.trim(), email: email.trim(), fulfillment, address: address.trim(), shippingRegion },
      paymentConfirmed
    );
  };

  const errorText = (key: keyof Errors) =>
    errors[key] ? (
      <p role="alert" className="mt-2 border-l-2 border-accent pl-3 text-xs text-ink">
        {errors[key]}
      </p>
    ) : null;

  const inputClass = (invalid: boolean) =>
    `h-11 w-full rounded-sm border bg-white px-3 text-sm text-ink placeholder:text-muted focus:outline-none ${
      invalid ? 'border-accent' : 'border-hairline focus:border-accent'
    }`;

  return (
    <form onSubmit={handleSubmit} noValidate className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_360px]">
      <div>
        <h1 className="font-display text-4xl text-ink">Checkout</h1>
        <p className="mt-2 text-sm text-muted">
          Your details and your order, on one calm page.
        </p>

        <section className="mt-10" aria-labelledby="details-heading">
          <h2 id="details-heading" className="font-display text-2xl text-ink">
            Your details
          </h2>

          <div className="mt-6 grid gap-5">
            <div>
              <label htmlFor="name" className="text-xs uppercase tracking-[0.14em] text-muted">
                Full name <span aria-hidden="true">*</span>
              </label>
              <input
                id="name"
                name="name"
                autoComplete="name"
                placeholder="Your full name"
                value={name}
                aria-invalid={!!errors.name}
                aria-describedby={errors.name ? 'error-name' : undefined}
                onChange={(e) => {
                  setName(e.target.value);
                  if (errors.name && e.target.value.trim().length >= 2) {
                    setErrors((prev) => ({ ...prev, name: undefined }));
                  }
                }}
                className={`mt-2 ${inputClass(!!errors.name)}`}
              />
              {errorText('name')}
            </div>

            <div>
              <label htmlFor="phone" className="text-xs uppercase tracking-[0.14em] text-muted">
                Phone number <span aria-hidden="true">*</span>
              </label>
              <input
                id="phone"
                name="phone"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="012-345 6789"
                value={phone}
                aria-invalid={!!errors.phone}
                aria-describedby={errors.phone ? 'error-phone' : undefined}
                onChange={(e) => {
                  setPhone(e.target.value);
                  if (errors.phone && PHONE_RE.test(e.target.value.trim().replace(/\s+/g, ' '))) {
                    setErrors((prev) => ({ ...prev, phone: undefined }));
                  }
                }}
                className={`mt-2 ${inputClass(!!errors.phone)}`}
              />
              {errorText('phone')}
            </div>

            <div>
              <label htmlFor="email" className="text-xs uppercase tracking-[0.14em] text-muted">
                Gmail / Email address <span aria-hidden="true">*</span>
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@gmail.com"
                value={email}
                aria-invalid={!!errors.email}
                aria-describedby={errors.email ? 'error-email' : undefined}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email && EMAIL_RE.test(e.target.value.trim())) {
                    setErrors((prev) => ({ ...prev, email: undefined }));
                  }
                }}
                className={`mt-2 ${inputClass(!!errors.email)}`}
              />
              {errorText('email')}
            </div>

            <fieldset>
              <legend className="text-xs uppercase tracking-[0.14em] text-muted">
                How would you like your order?
              </legend>
              <div className="mt-2 grid grid-cols-2 gap-2 rounded-sm border border-hairline bg-white p-1">
                {(['delivery', 'pickup'] as const).map((option) => (
                  <label key={option} className="relative">
                    <input
                      type="radio"
                      name="fulfillment"
                      value={option}
                      checked={fulfillment === option}
                      onChange={() => {
                        setFulfillment(option);
                        if (option === 'pickup') {
                          setErrors((prev) => ({
                            ...prev,
                            address: undefined,
                            shippingRegion: undefined
                          }));
                        }
                      }}
                      className="peer sr-only"
                    />
                    <span className="flex h-11 cursor-pointer items-center justify-center rounded-sm text-xs uppercase tracking-[0.14em] text-ink peer-checked:bg-ink peer-checked:text-white">
                      {option === 'delivery' ? 'Delivery' : 'Self-pickup'}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>

            {fulfillment === 'delivery' ? (
              <div className="grid gap-5">
                <div>
                  <label htmlFor="address" className="text-xs uppercase tracking-[0.14em] text-muted">
                    Delivery address <span aria-hidden="true">*</span>
                  </label>
                  <textarea
                    id="address"
                    name="address"
                    rows={3}
                    autoComplete="street-address"
                    placeholder="House / flat number, street, postcode"
                    value={address}
                    aria-invalid={!!errors.address}
                    aria-describedby={errors.address ? 'error-address' : undefined}
                    onChange={(e) => {
                      setAddress(e.target.value);
                      if (errors.address) setErrors((prev) => ({ ...prev, address: undefined }));
                    }}
                    className={`mt-2 w-full rounded-sm border bg-white p-3 text-sm text-ink placeholder:text-muted focus:outline-none ${
                      errors.address ? 'border-accent' : 'border-hairline focus:border-accent'
                    }`}
                  />
                  {errorText('address')}
                </div>
                <div>
                  <label htmlFor="region" className="text-xs uppercase tracking-[0.14em] text-muted">
                    Shipping region <span aria-hidden="true">*</span>
                  </label>
                  <select
                    id="region"
                    name="region"
                    value={shippingRegion}
                    aria-invalid={!!errors.shippingRegion}
                    aria-describedby={errors.shippingRegion ? 'error-region' : undefined}
                    onChange={(e) => {
                      const v = e.target.value;
                      setShippingRegion(v === 'west' || v === 'east' ? v : '');
                      if (errors.shippingRegion) {
                        setErrors((prev) => ({ ...prev, shippingRegion: undefined }));
                      }
                    }}
                    className={`mt-2 ${inputClass(!!errors.shippingRegion)}`}
                  >
                    <option value="">Select a shipping region</option>
                    <option value="west">
                      {SHIPPING.west.label} — {formatMYR(SHIPPING.west.cost)}
                    </option>
                    <option value="east">
                      {SHIPPING.east.label} — {formatMYR(SHIPPING.east.cost)}
                    </option>
                  </select>
                  {errorText('shippingRegion')}
                </div>
              </div>
            ) : (
              <p
                role="status"
                className="border-l-2 border-accent pl-3 text-sm text-ink"
              >
                {PICKUP_HINT}
              </p>
            )}
          </div>
        </section>

        <section className="mt-10" aria-labelledby="order-heading">
          <h2 id="order-heading" className="font-display text-2xl text-ink">
            Your order
          </h2>
          <ul className="mt-4">
            {views.map((view) => (
              <li key={view.slug} className="flex items-center justify-between border-b border-hairline py-4">
                <div className="flex items-center gap-4">
                  <QuantityStepper
                    itemName={view.product.name}
                    quantity={view.quantity}
                    onChange={() => undefined}
                    compact
                  />
                  <div>
                    <p className="font-display text-lg text-ink">{view.product.name}</p>
                    <p className="text-xs text-muted">{formatMYR(view.unitPrice)} each</p>
                  </div>
                </div>
                <p className="text-sm tabular-nums text-ink">{formatMYR(view.lineTotal)}</p>
              </li>
            ))}
          </ul>

          <PaymentPanel total={totals.totalMYR} />

          <div className="mt-6">
            <label className="flex min-h-[44px] items-center gap-3 text-sm text-ink">
              <input
                type="checkbox"
                checked={paymentConfirmed}
                aria-invalid={!!errors.paymentConfirmed}
                aria-describedby={errors.paymentConfirmed ? 'error-payment' : undefined}
                onChange={(e) => {
                  setPaymentConfirmed(e.target.checked);
                  if (e.target.checked) {
                    setErrors((prev) => ({ ...prev, paymentConfirmed: undefined }));
                  }
                }}
                className="h-5 w-5 accent-[#B45B3E]"
              />
              I have completed the payment
            </label>
            {errorText('paymentConfirmed')}
          </div>
        </section>
      </div>

      <aside className="self-start border border-hairline bg-white p-6 lg:sticky lg:top-6">
        <h2 className="font-display text-2xl text-ink">Summary</h2>
        <dl className="mt-4 grid gap-2 text-sm">
          <div className="flex justify-between">
            <dt className="text-muted">Units</dt>
            <dd className="tabular-nums text-ink">{units}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Subtotal (items)</dt>
            <dd className="tabular-nums text-ink">{formatMYR(itemsSubtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Fulfillment</dt>
            <dd className="text-ink">{fulfillment === 'pickup' ? PICKUP_LABEL : 'Delivery'}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">Postage — {totals.shippingLabel}</dt>
            <dd className="tabular-nums text-ink">{formatMYR(totals.shippingCost)}</dd>
          </div>
          <div className="mt-2 flex justify-between border-t border-hairline pt-3">
            <dt className="text-ink">Total (MYR)</dt>
            <dd className="font-display text-2xl tabular-nums text-ink">
              {formatMYR(totals.totalMYR)}
            </dd>
          </div>
        </dl>
        <button
          type="submit"
          disabled={submitting || views.length === 0}
          className="mt-6 h-11 w-full rounded-sm bg-ink text-xs uppercase tracking-[0.14em] text-white hover:bg-accent disabled:cursor-not-allowed disabled:opacity-40"
        >
          {submitting ? 'Placing order…' : 'Confirm order'}
        </button>
      </aside>
    </form>
  );
}
