import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ArrowLeft, Check, CreditCard, Package, Truck, Home, ClipboardCheck, XCircle } from 'lucide-react';
import { Button, ConfirmDialog, ErrorState, Modal, PageLoader, StatusBadge } from '../../components/ui';
import StripePayment from '../../components/StripePayment';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { api, getErrorMessage, imageUrl } from '../../services/api';
import { useSettingsStore } from '../../store/uiStore';
import { cn, date, dateTime, money, ORDER_STATUS_STYLES, PAYMENT_STATUS_STYLES } from '../../utils/format';

const STEPS = [
  { key: 'PENDING', label: 'Order placed', icon: ClipboardCheck },
  { key: 'PROCESSING', label: 'Processing', icon: Package },
  { key: 'SHIPPED', label: 'Shipped', icon: Truck },
  { key: 'DELIVERED', label: 'Delivered', icon: Home },
];

export function Tracker({ order }) {
  if (['CANCELLED', 'REFUNDED'].includes(order.status)) {
    return (
      <div className="flex items-center gap-3 rounded-2xl bg-zinc-100 p-5 text-sm dark:bg-ink-muted">
        <XCircle className="h-5 w-5 text-zinc-500" />
        This order was {order.status.toLowerCase()} {order.cancelledAt && `on ${date(order.cancelledAt)}`}.
      </div>
    );
  }
  const current = STEPS.findIndex((s) => s.key === order.status);
  return (
    <ol className="grid grid-cols-4" aria-label="Order progress">
      {STEPS.map((s, i) => {
        const done = i <= current;
        const event = order.events?.find((e) => e.status === s.key);
        return (
          <li key={s.key} className="relative flex flex-col items-center text-center">
            {i > 0 && <div className={cn('absolute right-1/2 top-5 h-0.5 w-full -translate-y-1/2', i <= current ? 'bg-emerald-500' : 'bg-zinc-200 dark:bg-zinc-700')} />}
            <span className={cn('relative z-10 flex h-10 w-10 items-center justify-center rounded-full border-2 transition', done ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-zinc-200 bg-white text-zinc-400 dark:border-zinc-700 dark:bg-ink-soft')}>
              {done && i < current ? <Check className="h-5 w-5" /> : <s.icon className="h-4 w-4" />}
            </span>
            <span className={cn('mt-2 text-xs font-semibold sm:text-sm', !done && 'text-zinc-400')}>{s.label}</span>
            {event && <span className="hidden text-[11px] text-zinc-500 sm:block">{date(event.createdAt)}</span>}
          </li>
        );
      })}
    </ol>
  );
}

export const AddressBlock = ({ title, a }) => (
  <div>
    <p className="text-sm font-semibold">{title}</p>
    <address className="mt-2 text-sm not-italic leading-6 text-zinc-600 dark:text-zinc-400">
      {a.fullName}
      <br />
      {a.line1}
      {a.line2 && (
        <>
          <br />
          {a.line2}
        </>
      )}
      <br />
      {a.city}
      {a.state ? `, ${a.state}` : ''} {a.postalCode}
      <br />
      {a.country}
      <br />
      {a.phone}
    </address>
  </div>
);

export default function OrderDetail() {
  const { id } = useParams();
  const { data, loading, error, reload } = useApi(`/orders/my-orders/${id}`);
  const paymentConfig = useSettingsStore((s) => s.paymentConfig);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pay, setPay] = useState(null);
  const order = data?.order;
  useDocumentTitle(order ? `Order ${order.orderNumber}` : 'Order');

  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const cancel = async () => {
    setBusy(true);
    try {
      await api.post(`/orders/my-orders/${order.id}/cancel`);
      toast.success('Your order has been cancelled');
      setConfirm(false);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const startPayment = async () => {
    try {
      const { data: d } = await api.get(`/orders/my-orders/${order.id}/payment-intent`);
      setPay(d);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const canPay = order.paymentProvider === 'STRIPE' && ['PENDING', 'FAILED'].includes(order.paymentStatus) && order.status === 'PENDING';

  return (
    <div className="space-y-6">
      <Link to="/account/orders" className="inline-flex items-center gap-2 text-sm font-semibold hover:text-brand-600">
        <ArrowLeft className="h-4 w-4" /> All orders
      </Link>
      <div className="card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold">Order {order.orderNumber}</h2>
            <p className="mt-1 text-sm text-zinc-500">Placed {dateTime(order.createdAt)}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <StatusBadge status={order.status} styles={ORDER_STATUS_STYLES} />
            <StatusBadge status={order.paymentStatus} styles={PAYMENT_STATUS_STYLES} />
          </div>
        </div>
        <div className="mt-8">
          <Tracker order={order} />
        </div>
        {order.trackingNumber && (
          <p className="mt-6 rounded-xl bg-indigo-50 px-4 py-3 text-sm text-indigo-800 dark:bg-indigo-500/10 dark:text-indigo-300">
            Tracking number: <span className="font-mono font-semibold">{order.trackingNumber}</span>
          </p>
        )}
        {(canPay || ['PENDING', 'PROCESSING'].includes(order.status)) && (
          <div className="mt-6 flex flex-wrap gap-3 border-t border-zinc-100 pt-6 dark:border-zinc-800">
            {canPay && paymentConfig.stripePublishableKey && (
              <Button variant="brand" onClick={startPayment}>
                <CreditCard className="h-4 w-4" /> {order.paymentStatus === 'FAILED' ? 'Retry payment' : 'Complete payment'}
              </Button>
            )}
            {['PENDING', 'PROCESSING'].includes(order.status) && (
              <button className="btn-outline text-red-600" onClick={() => setConfirm(true)}>
                Cancel order
              </button>
            )}
          </div>
        )}
      </div>

      <div className="card p-6">
        <h3 className="font-semibold">Items</h3>
        <ul className="mt-2 divide-y divide-zinc-100 dark:divide-zinc-800">
          {order.items.map((i) => (
            <li key={i.id} className="flex items-center gap-4 py-4">
              <img src={imageUrl(i.imageUrl)} alt="" className="h-20 w-16 rounded-xl object-cover" />
              <div className="min-w-0 flex-1 text-sm">
                <Link to={`/product/${i.productSlug}`} className="font-semibold hover:text-brand-600">{i.productName}</Link>
                <p className="text-zinc-500">{[i.color, i.size].filter(Boolean).join(' · ')}</p>
                <p className="text-zinc-500">{money(i.unitPrice)} × {i.quantity}</p>
              </div>
              <p className="font-semibold">{money(i.lineTotal)}</p>
            </li>
          ))}
        </ul>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="card grid gap-6 p-6 sm:grid-cols-2">
          <AddressBlock title="Shipping address" a={order.shippingAddress} />
          <AddressBlock title="Billing address" a={order.billingAddress} />
        </div>
        <div className="card p-6 text-sm">
          <p className="font-semibold">Payment summary</p>
          <div className="mt-3 space-y-2">
            <p className="flex justify-between"><span className="text-zinc-500">Method</span>{order.paymentProvider === 'COD' ? 'Cash on delivery' : 'Card (Stripe)'}</p>
            <p className="flex justify-between"><span className="text-zinc-500">Subtotal</span>{money(order.subtotal)}</p>
            {order.discount > 0 && <p className="flex justify-between text-emerald-600"><span>Discount {order.couponCode && `(${order.couponCode})`}</span>-{money(order.discount)}</p>}
            <p className="flex justify-between"><span className="text-zinc-500">Shipping</span>{order.shippingFee ? money(order.shippingFee) : 'Free'}</p>
            {order.tax > 0 && <p className="flex justify-between"><span className="text-zinc-500">Tax</span>{money(order.tax)}</p>}
            <p className="flex justify-between border-t border-zinc-100 pt-3 text-base font-bold dark:border-zinc-800"><span>Total</span>{money(order.total)}</p>
          </div>
        </div>
      </div>

      {order.events?.length > 0 && (
        <div className="card p-6">
          <h3 className="font-semibold">Order history</h3>
          <ol className="mt-4 space-y-4 border-l-2 border-zinc-100 pl-5 dark:border-zinc-800">
            {[...order.events].reverse().map((e) => (
              <li key={e.id} className="relative text-sm">
                <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full border-2 border-white bg-brand-600 dark:border-ink-soft" />
                <p className="font-medium">{e.status.charAt(0) + e.status.slice(1).toLowerCase()}{e.note ? ` · ${e.note}` : ''}</p>
                <p className="text-xs text-zinc-500">{dateTime(e.createdAt)}</p>
              </li>
            ))}
          </ol>
        </div>
      )}

      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} onConfirm={cancel} loading={busy} title="Cancel this order?" message="Your items will be released and any card payment will be refunded to the original payment method." confirmLabel="Cancel order" />
      <Modal open={Boolean(pay)} onClose={() => setPay(null)} title="Complete your payment">
        {pay && (
          <StripePayment
            publishableKey={paymentConfig.stripePublishableKey}
            clientSecret={pay.clientSecret}
            orderId={order.id}
            amount={pay.amount}
            onPaid={() => {
              setPay(null);
              toast.success('Payment received. Thank you!');
              reload();
            }}
          />
        )}
      </Modal>
    </div>
  );
}
