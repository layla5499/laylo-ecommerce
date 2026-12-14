import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { CheckCircle2, Clock } from 'lucide-react';
import { ErrorState, PageLoader, StatusBadge } from '../components/ui';
import { useApi, useDocumentTitle } from '../hooks/useApi';
import { api, imageUrl } from '../services/api';
import { money, PAYMENT_STATUS_STYLES } from '../utils/format';

export default function OrderSuccess() {
  useDocumentTitle('Order confirmed');
  const { id } = useParams();
  const { data, loading, error, reload } = useApi(`/orders/my-orders/${id}`);
  const order = data?.order;

  // Returning from a Stripe redirect (e.g. 3-D Secure): ask the server to verify the payment
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('payment_intent') && order && order.paymentStatus !== 'PAID') {
      api.post(`/payments/stripe/orders/${order.id}/confirm`).then(reload).catch(() => {});
    }
  }, [order?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const awaitingCard = order.paymentProvider === 'STRIPE' && order.paymentStatus !== 'PAID';

  return (
    <div className="container-x max-w-3xl py-16">
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
        {awaitingCard ? <Clock className="mx-auto h-16 w-16 text-amber-500" /> : <CheckCircle2 className="mx-auto h-16 w-16 text-emerald-500" />}
        <h1 className="mt-5 font-display text-4xl font-semibold">{awaitingCard ? 'Order reserved' : 'Thank you for your order!'}</h1>
        <p className="mt-3 text-zinc-500">
          {awaitingCard ? 'We are waiting for your payment confirmation.' : `A confirmation has been sent to ${order.contactEmail}.`} Order number <span className="font-semibold text-zinc-900 dark:text-white">{order.orderNumber}</span>
        </p>
      </motion.div>

      <div className="card mt-10 p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-zinc-100 pb-4 dark:border-zinc-800">
          <p className="font-semibold">Order summary</p>
          <StatusBadge status={order.paymentStatus} styles={PAYMENT_STATUS_STYLES} />
        </div>
        <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
          {order.items.map((i) => (
            <li key={i.id} className="flex items-center gap-4 py-4">
              <img src={imageUrl(i.imageUrl)} alt="" className="h-16 w-14 rounded-lg object-cover" />
              <div className="flex-1 text-sm">
                <p className="font-medium">{i.productName}</p>
                <p className="text-zinc-500">{[i.color, i.size, `Qty ${i.quantity}`].filter(Boolean).join(' · ')}</p>
              </div>
              <p className="text-sm font-medium">{money(i.lineTotal)}</p>
            </li>
          ))}
        </ul>
        <div className="space-y-2 border-t border-zinc-100 pt-4 text-sm dark:border-zinc-800">
          <p className="flex justify-between"><span className="text-zinc-500">Subtotal</span>{money(order.subtotal)}</p>
          {order.discount > 0 && <p className="flex justify-between text-emerald-600"><span>Discount</span>-{money(order.discount)}</p>}
          <p className="flex justify-between"><span className="text-zinc-500">Shipping ({order.deliveryMethod.toLowerCase()})</span>{order.shippingFee ? money(order.shippingFee) : 'Free'}</p>
          {order.tax > 0 && <p className="flex justify-between"><span className="text-zinc-500">Tax</span>{money(order.tax)}</p>}
          <p className="flex justify-between pt-2 text-base font-bold"><span>Total</span>{money(order.total)}</p>
        </div>
        <div className="mt-5 rounded-xl bg-zinc-50 p-4 text-sm dark:bg-ink">
          <p className="font-semibold">Shipping to</p>
          <p className="mt-1 text-zinc-600 dark:text-zinc-400">
            {order.shippingAddress.fullName}, {order.shippingAddress.line1}, {order.shippingAddress.city} {order.shippingAddress.postalCode}, {order.shippingAddress.country}
          </p>
          <p className="mt-2 text-zinc-500">Payment: {order.paymentProvider === 'COD' ? 'Cash on delivery' : 'Card (Stripe)'}</p>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to={`/account/orders/${order.id}`} className="btn-primary">Track your order</Link>
        <Link to="/shop" className="btn-outline">Continue shopping</Link>
      </div>
    </div>
  );
}
