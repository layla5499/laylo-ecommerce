import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { AlertTriangle, ArrowLeft, Lock, ShoppingBag, Tag, Trash2, Truck, X } from 'lucide-react';
import { Button, EmptyState, PageLoader, QuantitySelector } from '../components/ui';
import { useCartStore } from '../store/cartStore';
import { useAuthStore } from '../store/authStore';
import { getErrorMessage, imageUrl } from '../services/api';
import { useDocumentTitle } from '../hooks/useApi';
import { money } from '../utils/format';

export function CouponForm() {
  const { totals, applyCoupon, removeCoupon, couponCode } = useCartStore();
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  if (totals.coupon) {
    return (
      <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
        <span className="flex items-center gap-2 font-semibold">
          <Tag className="h-4 w-4" /> {totals.coupon.code} applied
        </span>
        <button onClick={removeCoupon} className="rounded-full p-1 hover:bg-emerald-100 dark:hover:bg-emerald-500/20" aria-label="Remove coupon">
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }
  return (
    <form
      className="flex gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!code.trim()) return;
        setBusy(true);
        const err = await applyCoupon(code);
        setBusy(false);
        if (err) toast.error(err);
        else {
          toast.success('Coupon applied');
          setCode('');
        }
      }}
    >
      <label htmlFor="coupon" className="sr-only">Coupon code</label>
      <input id="coupon" value={code || couponCode} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Coupon code" className="input rounded-full uppercase" />
      <Button variant="outline" loading={busy} type="submit">
        Apply
      </Button>
    </form>
  );
}

export function SummaryLines({ totals, showShipping = true }) {
  return (
    <dl className="space-y-3 text-sm">
      <div className="flex justify-between">
        <dt className="text-zinc-600 dark:text-zinc-400">Subtotal</dt>
        <dd className="font-medium">{money(totals.subtotal)}</dd>
      </div>
      {totals.discount > 0 && (
        <div className="flex justify-between text-emerald-600">
          <dt>Discount {totals.coupon && `(${totals.coupon.code})`}</dt>
          <dd className="font-medium">-{money(totals.discount)}</dd>
        </div>
      )}
      {showShipping && (
        <div className="flex justify-between">
          <dt className="text-zinc-600 dark:text-zinc-400">Shipping</dt>
          <dd className="font-medium">{totals.shippingFee === 0 ? <span className="text-emerald-600">Free</span> : money(totals.shippingFee)}</dd>
        </div>
      )}
      {totals.tax > 0 && (
        <div className="flex justify-between">
          <dt className="text-zinc-600 dark:text-zinc-400">Tax</dt>
          <dd className="font-medium">{money(totals.tax)}</dd>
        </div>
      )}
      <div className="flex justify-between border-t border-zinc-200 pt-4 text-base dark:border-zinc-800">
        <dt className="font-semibold">Total</dt>
        <dd className="font-bold">{money(totals.total)}</dd>
      </div>
    </dl>
  );
}

export default function Cart() {
  useDocumentTitle('Your cart');
  const { items, totals, loaded, loading, update, remove } = useCartStore();
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const [pending, setPending] = useState(null);

  if (!loaded) return <PageLoader />;
  if (items.length === 0) {
    return (
      <div className="container-x py-16">
        <EmptyState icon={ShoppingBag} title="Your cart is empty" description="Looks like you haven't added anything yet. Explore our collections and find something you'll love." action={<Link to="/shop" className="btn-primary btn-lg">Start shopping</Link>} />
      </div>
    );
  }

  const act = async (id, fn) => {
    setPending(id);
    try {
      await fn();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setPending(null);
    }
  };
  const hasIssues = items.some((i) => i.issue);
  const toFree = totals.freeShippingThreshold - (totals.subtotal - totals.discount);

  return (
    <div className="container-x py-10">
      <h1 className="section-title">Shopping cart</h1>
      <p className="mt-2 text-sm text-zinc-500">{items.reduce((n, i) => n + i.quantity, 0)} items</p>

      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_380px]">
        <div>
          {toFree > 0 && totals.freeShippingThreshold > 0 && (
            <div className="mb-6 rounded-2xl bg-brand-50 p-4 text-sm dark:bg-brand-500/10">
              <p className="flex items-center gap-2 font-medium">
                <Truck className="h-4 w-4 text-brand-600" /> Add {money(toFree)} more for free standard shipping
              </p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-brand-100 dark:bg-brand-900/40">
                <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${Math.min(100, ((totals.subtotal - totals.discount) / totals.freeShippingThreshold) * 100)}%` }} />
              </div>
            </div>
          )}
          <ul className="divide-y divide-zinc-200 border-y border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
            {items.map((item) => (
              <li key={item.id} className={`flex gap-4 py-6 transition-opacity sm:gap-6 ${pending === item.id ? 'opacity-50' : ''}`}>
                <Link to={`/product/${item.slug}`} className="h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-zinc-100 sm:h-36 sm:w-32">
                  <img src={imageUrl(item.imageUrl)} alt={item.name} className="h-full w-full object-cover" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex justify-between gap-4">
                    <div className="min-w-0">
                      <Link to={`/product/${item.slug}`} className="line-clamp-2 font-semibold hover:text-brand-600">
                        {item.name}
                      </Link>
                      <p className="mt-1 text-sm text-zinc-500">{[item.color, item.size].filter(Boolean).join(' · ')}</p>
                      <p className="mt-1 text-sm text-zinc-500">{money(item.unitPrice)} each</p>
                    </div>
                    <p className="shrink-0 font-semibold">{money(item.lineTotal)}</p>
                  </div>
                  {item.issue && (
                    <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-amber-600">
                      <AlertTriangle className="h-4 w-4" /> {item.issue}
                    </p>
                  )}
                  <div className="mt-auto flex items-center justify-between pt-3">
                    <QuantitySelector size="sm" value={item.quantity} max={Math.max(1, Math.min(99, item.available))} disabled={pending === item.id || loading} onChange={(q) => act(item.id, () => update(item.id, q))} />
                    <button className="flex items-center gap-1.5 text-sm text-zinc-500 hover:text-red-600" onClick={() => act(item.id, () => remove(item.id))} aria-label={`Remove ${item.name}`}>
                      <Trash2 className="h-4 w-4" /> Remove
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <Link to="/shop" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold hover:text-brand-600">
            <ArrowLeft className="h-4 w-4" /> Continue shopping
          </Link>
        </div>

        <aside className="card h-fit p-6 lg:sticky lg:top-28">
          <h2 className="text-lg font-semibold">Order summary</h2>
          <div className="mt-5">
            <CouponForm />
          </div>
          <div className="mt-6">
            <SummaryLines totals={totals} />
          </div>
          <p className="mt-2 text-xs text-zinc-500">Shipping options and final total confirmed at checkout.</p>
          <Button size="lg" className="mt-6 w-full" disabled={hasIssues || loading} onClick={() => navigate(user ? '/checkout' : '/login', { state: { from: '/checkout' } })}>
            <Lock className="h-4 w-4" /> {user ? 'Proceed to checkout' : 'Sign in to checkout'}
          </Button>
          {hasIssues && <p className="mt-3 text-center text-xs text-amber-600">Please resolve the highlighted items to continue.</p>}
        </aside>
      </div>
    </div>
  );
}
