import { useCallback, useEffect, useRef, useState } from 'react';
import type { Customer, Order } from './types';
import { ProductCard } from './components/ProductCard';
import { ProductMark } from './components/ProductMark';
import { QuantityStepper } from './components/QuantityStepper';
import { CheckoutForm } from './components/CheckoutForm';
import { ReceiptView } from './components/ReceiptView';
import { CartDrawer } from './components/CartDrawer';
import { Footer } from './components/Footer';
import { useCart } from './hooks/useCart';
import { formatMYR } from './lib/pricing';
import { generateReference } from './lib/reference';
import { buildOrderLines, buildSheetPayload, computeItemsSubtotal, computeTotals, computeUnits } from './lib/orders';
import { flushPendingOrders, submitOrder } from './lib/sheet';
import { PRODUCTS, getProductBySlug, productUnitPrice } from './data/products';
import { BRAND, CLOSING_LINE, PAYMENT_METHOD, TAGLINE, WHATSAPP_NOTICE } from './lib/config';

type View = 'home' | 'detail' | 'checkout' | 'success';

function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function scrollToTop() {
  window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}

function scrollToCatalogue() {
  const el = document.getElementById('catalogue');
  if (el) el.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
}

export function App() {
  const cart = useCart();
  const [view, setView] = useState<View>('home');
  const [detailSlug, setDetailSlug] = useState<string | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [order, setOrder] = useState<Order | null>(null);
  const [queuedNotice, setQueuedNotice] = useState<string | null>(null);
  const cartButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    void flushPendingOrders();
  }, []);

  useEffect(() => {
    scrollToTop();
  }, [view, detailSlug]);

  const goHome = useCallback(() => {
    setView('home');
    setDetailSlug(null);
  }, []);

  const openDetail = useCallback((slug: string) => {
    setDetailSlug(slug);
    setView('detail');
  }, []);

  const heroEyebrow = 'Kasturi oils RM14.00 · Inhaler RM10.00';

  const detailProduct = detailSlug ? getProductBySlug(detailSlug) : undefined;

  const placeOrder = async (customer: Customer) => {
    setSubmitting(true);
    try {
      const views = cart.views;
      const totals = computeTotals({
        views,
        fulfillment: customer.fulfillment,
        shippingRegion: customer.shippingRegion
      });
      const timestamp = new Date().toISOString();
      const reference = generateReference(new Date());
      const lines = views.map((v) => ({
        slug: v.slug,
        name: v.product.name,
        quantity: v.quantity,
        unitPrice: v.unitPrice,
        lineTotal: v.lineTotal
      }));
      const newOrder: Order = {
        timestamp,
        reference,
        name: customer.name,
        phone: customer.phone,
        email: customer.email,
        fulfillment: customer.fulfillment,
        address: customer.fulfillment === 'pickup' ? '' : customer.address,
        shippingRegion: customer.fulfillment === 'pickup' ? 'pickup' : customer.shippingRegion === 'west' ? 'west' : 'east',
        shippingLabel: totals.shippingLabel,
        shippingCost: totals.shippingCost,
        itemsSubtotal: totals.itemsSubtotal,
        lines,
        items: lines.map((l) => `${l.name} x${l.quantity}`).join('; '),
        totalUnits: computeUnits(views),
        totalMYR: totals.totalMYR,
        paymentMethod: PAYMENT_METHOD,
        status: 'Pending verification'
      };
      const result = await submitOrder(buildSheetPayload(newOrder));
      setOrder(newOrder);
      setQueuedNotice(
        result.queued
          ? 'Order saved on this device. It will be sent automatically when the connection is available.'
          : null
      );
      cart.clearCart();
      setView('success');
    } finally {
      setSubmitting(false);
    }
  };

  if (view === 'checkout') {
    return (
      <div className="min-h-screen">
        <Header
          units={cart.units}
          onHome={goHome}
          onOpenCart={() => setCartOpen(true)}
          cartButtonRef={cartButtonRef}
        />
        <main className="mx-auto max-w-shell px-5 py-10 sm:px-8">
          <button
            type="button"
            onClick={goHome}
            className="text-sm text-muted underline hover:text-accent"
          >
            ← Back to scents
          </button>
          <div className="mt-8">
            {cart.views.length === 0 ? (
              <p className="text-sm text-muted">Your cart is empty.</p>
            ) : (
              <CheckoutForm views={cart.views} submitting={submitting} onSubmit={placeOrder} />
            )}
          </div>
        </main>
        <Footer />
        <CartDrawer
          open={cartOpen}
          views={cart.views}
          units={cart.units}
          subtotal={cart.subtotal}
          onClose={() => setCartOpen(false)}
          onSetQuantity={cart.setQuantity}
          onRemove={cart.removeItem}
          onCheckout={() => {
            setCartOpen(false);
            setView('checkout');
          }}
        />
      </div>
    );
  }

  if (view === 'success' && order) {
    return (
      <div className="min-h-screen">
        <Header
          units={cart.units}
          onHome={goHome}
          onOpenCart={() => setCartOpen(true)}
          cartButtonRef={cartButtonRef}
        />
        <main>
          <ReceiptView
            order={order}
            queuedNotice={queuedNotice}
            onContinue={goHome}
          />
        </main>
        <Footer />
      </div>
    );
  }

  if (view === 'detail') {
    return (
      <div className="min-h-screen">
        <Header
          units={cart.units}
          onHome={goHome}
          onOpenCart={() => setCartOpen(true)}
          cartButtonRef={cartButtonRef}
        />
        <main className="mx-auto max-w-shell px-5 py-10 sm:px-8">
          <button
            type="button"
            onClick={goHome}
            className="text-sm text-muted underline hover:text-accent"
          >
            ← Back to scents
          </button>
          {detailProduct ? (
            <div className="mt-8 grid gap-10 md:grid-cols-2">
              <div className="flex min-h-64 items-center justify-center border border-hairline bg-white p-10">
                {detailProduct.image ? (
                  <img
                    src={`${import.meta.env.BASE_URL}${detailProduct.image}`}
                    alt={detailProduct.imageAlt ?? detailProduct.name}
                    className="max-h-96 w-full object-contain"
                  />
                ) : (
                  <ProductMark motif={detailProduct.motif} className="h-32 w-32 text-accent" />
                )}
              </div>
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-muted">
                  <span className="mr-3 inline-block h-[2px] w-6 translate-y-[-3px] bg-accent" aria-hidden="true" />
                  {detailProduct.scentFamily}
                </p>
                <h1 className="mt-3 font-display text-4xl text-ink sm:text-5xl">
                  {detailProduct.name}
                </h1>
                <p className="mt-4 text-sm leading-7 text-muted">{detailProduct.description}</p>
                <p className="mt-6 font-display text-2xl tabular-nums text-ink">
                  {formatMYR(productUnitPrice(detailProduct))}
                </p>
                <DetailAddToCart
                  name={detailProduct.name}
                  onAdd={(quantity) => {
                    cart.addItem(detailProduct.slug, quantity);
                    setCartOpen(true);
                  }}
                />
              </div>
            </div>
          ) : (
            <div className="mt-8">
              <p className="text-sm text-ink">This scent is not in the collection.</p>
            </div>
          )}
        </main>
        <Footer />
        <CartDrawer
          open={cartOpen}
          views={cart.views}
          units={cart.units}
          subtotal={cart.subtotal}
          onClose={() => setCartOpen(false)}
          onSetQuantity={cart.setQuantity}
          onRemove={cart.removeItem}
          onCheckout={() => {
            setCartOpen(false);
            setView('checkout');
          }}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <Header
        units={cart.units}
        onHome={goHome}
        onOpenCart={() => setCartOpen(true)}
        cartButtonRef={cartButtonRef}
      />
      <main>
        <section className="mx-auto max-w-shell px-5 pb-16 pt-20 text-center sm:px-8 sm:pb-24 sm:pt-28">
          <div className="flex justify-center">
            <svg viewBox="0 0 48 48" width="64" height="64" aria-hidden="true" focusable="false">
              <circle cx="24" cy="21" r="13" fill="none" stroke="#B45B3E" strokeWidth="1.3" />
              <path d="M4 40h40" fill="none" stroke="#1C1A17" strokeWidth="1.3" />
            </svg>
          </div>
          <p className="mt-8 font-display uppercase tracking-[0.3em] text-ink">{BRAND}</p>
          <h1 className="mt-4 font-display text-4xl text-ink sm:text-6xl">{TAGLINE}</h1>
          <p className="mx-auto mt-6 max-w-xl text-sm leading-7 text-muted sm:text-base">
            Seven Malaysian heritage fragrances and aroma oils. Made for quiet moments, worn and
            enjoyed every day.
          </p>
          <p className="mt-6 inline-block border-l-2 border-accent pl-3 text-xs uppercase tracking-[0.2em] text-muted">
            {heroEyebrow}
          </p>
          <div className="mt-8">
            <button
              type="button"
              onClick={scrollToCatalogue}
              className="h-11 rounded-sm bg-ink px-6 text-xs uppercase tracking-[0.14em] text-white hover:bg-accent"
            >
              Explore the collection
            </button>
          </div>
        </section>

        <section id="catalogue" className="mx-auto max-w-shell px-5 sm:px-8">
          <h2 className="sr-only">The collection</h2>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {PRODUCTS.map((product) => (
              <ProductCard
                key={product.slug}
                product={product}
                unitPrice={productUnitPrice(product)}
                onAdd={cart.addItem}
                onView={openDetail}
              />
            ))}
          </div>
        </section>
      </main>
      <Footer />
      <CartDrawer
        open={cartOpen}
        views={cart.views}
        units={cart.units}
        subtotal={cart.subtotal}
        onClose={() => setCartOpen(false)}
        onSetQuantity={cart.setQuantity}
        onRemove={cart.removeItem}
        onCheckout={() => {
          setCartOpen(false);
          setView('checkout');
        }}
      />
    </div>
  );
}

function DetailAddToCart({ name, onAdd }: { name: string; onAdd: (quantity: number) => void }) {
  const [quantity, setQuantity] = useState(1);
  return (
    <div className="mt-6 flex flex-wrap items-center gap-4">
      <QuantityStepper itemName={name} quantity={quantity} onChange={setQuantity} />
      <button
        type="button"
        onClick={() => onAdd(quantity)}
        className="h-11 rounded-sm bg-accent px-6 text-xs uppercase tracking-[0.14em] text-white opacity-100 hover:opacity-90 active:bg-ink"
      >
        Add to cart
      </button>
    </div>
  );
}

function Header({
  units,
  onHome,
  onOpenCart,
  cartButtonRef
}: {
  units: number;
  onHome: () => void;
  onOpenCart: () => void;
  cartButtonRef: React.RefObject<HTMLButtonElement>;
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-hairline bg-ivory/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-shell items-center justify-between px-5 sm:px-8">
        <button
          type="button"
          aria-label="AWARIF home"
          onClick={onHome}
          className="flex min-h-[44px] items-center gap-3"
        >
          <svg viewBox="0 0 48 48" width="32" height="32" aria-hidden="true" focusable="false">
            <circle cx="24" cy="21" r="13" fill="none" stroke="#B45B3E" strokeWidth="1.3" />
            <path d="M4 40h40" fill="none" stroke="#1C1A17" strokeWidth="1.3" />
          </svg>
          <span className="font-display uppercase tracking-[0.3em] text-ink">{BRAND}</span>
        </button>
        <button
          ref={cartButtonRef}
          type="button"
          aria-label={`Open cart, ${units} unit(s)`}
          onClick={onOpenCart}
          className="relative flex min-h-[44px] items-center rounded-sm border border-hairline bg-white px-4 text-xs uppercase tracking-[0.14em] text-ink hover:border-accent hover:text-accent"
        >
          Cart
          <span className="ml-2 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-accent px-1 text-[10px] leading-none text-white">
            {units}
          </span>
        </button>
      </div>
    </header>
  );
}

// Keep referenced so tree-shaking does not drop shared helpers used by other views.
void computeItemsSubtotal;
void buildOrderLines;
void CLOSING_LINE;
void WHATSAPP_NOTICE;
