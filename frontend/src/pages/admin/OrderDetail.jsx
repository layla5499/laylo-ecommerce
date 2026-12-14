import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ArrowLeft, RotateCcw, Truck } from 'lucide-react';
import { AdminPageHeader } from '../../layouts/AdminLayout';
import { Button, ConfirmDialog, ErrorState, Field, Modal, PageLoader, StatusBadge } from '../../components/ui';
import { AddressBlock, Tracker } from '../account/OrderDetail';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { api, getErrorMessage, imageUrl } from '../../services/api';
import { dateTime, money, ORDER_STATUS_STYLES, PAYMENT_STATUS_STYLES, toCents, toDollars } from '../../utils/format';

const NEXT = {
  PENDING: [['PROCESSING', 'Start processing'], ['CANCELLED', 'Cancel order']],
  PROCESSING: [['SHIPPED', 'Mark as shipped'], ['CANCELLED', 'Cancel order']],
  SHIPPED: [['DELIVERED', 'Mark as delivered']],
};

export default function OrderDetail() {
  const { id } = useParams();
  const { data, loading, error, reload, setData } = useApi(`/admin/orders/${id}`);
  const order = data?.order;
  useDocumentTitle(order ? `Order ${order.orderNumber}` : 'Order');
  const [action, setAction] = useState(null); // { status }
  const [note, setNote] = useState('');
  const [tracking, setTracking] = useState('');
  const [refund, setRefund] = useState(null);
  const [busy, setBusy] = useState(false);

  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;

  const payment = order.payments[0];
  const refundable = payment ? payment.amount - payment.amountRefunded : 0;
  const canRefund = payment && ['PAID', 'PARTIALLY_REFUNDED'].includes(payment.status) && refundable > 0;
  const cardUnpaid = order.paymentProvider === 'STRIPE' && order.paymentStatus !== 'PAID';

  const updateStatus = async () => {
    setBusy(true);
    try {
      const { data: d } = await api.patch(`/admin/orders/${order.id}/status`, { status: action.status, note: note || undefined, ...(tracking ? { trackingNumber: tracking } : {}) });
      setData((prev) => ({ order: { ...prev.order, ...d.order } }));
      toast.success(`Order marked as ${action.status.toLowerCase()}`);
      setAction(null);
      setNote('');
      setTracking('');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const doRefund = async () => {
    setBusy(true);
    try {
      const amount = toCents(refund.amount);
      await api.post(`/admin/orders/${order.id}/refund`, { amount, note: refund.note || undefined });
      toast.success('Refund processed');
      setRefund(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <Link to="/admin/orders" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold hover:text-brand-600"><ArrowLeft className="h-4 w-4" /> Orders</Link>
      <AdminPageHeader
        title={`Order ${order.orderNumber}`}
        description={`Placed ${dateTime(order.createdAt)}`}
        actions={
          <>
            {(NEXT[order.status] || []).map(([s, label]) => (
              <button key={s} className={s === 'CANCELLED' ? 'btn-outline text-red-600' : 'btn-primary'} onClick={() => setAction({ status: s, label })} disabled={s !== 'CANCELLED' && cardUnpaid} title={s !== 'CANCELLED' && cardUnpaid ? 'Card payment not received yet' : undefined}>
                {s === 'SHIPPED' && <Truck className="h-4 w-4" />} {label}
              </button>
            ))}
            {canRefund && (
              <button className="btn-outline" onClick={() => setRefund({ amount: toDollars(refundable), note: '' })}>
                <RotateCcw className="h-4 w-4" /> Refund
              </button>
            )}
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <div className="card p-6">
            <div className="mb-6 flex flex-wrap gap-2">
              <StatusBadge status={order.status} styles={ORDER_STATUS_STYLES} />
              <StatusBadge status={order.paymentStatus} styles={PAYMENT_STATUS_STYLES} />
              {cardUnpaid && order.status === 'PENDING' && <span className="badge bg-amber-50 text-amber-700">Awaiting card payment</span>}
            </div>
            <Tracker order={order} />
            {order.trackingNumber && <p className="mt-6 text-sm">Tracking number: <span className="font-mono font-semibold">{order.trackingNumber}</span></p>}
          </div>

          <div className="card overflow-hidden">
            <h2 className="p-6 pb-2 font-semibold">Items</h2>
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead><tr><th>Product</th><th>SKU</th><th className="text-right">Price</th><th className="text-right">Qty</th><th className="text-right">Total</th></tr></thead>
                <tbody>
                  {order.items.map((i) => (
                    <tr key={i.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <img src={imageUrl(i.imageUrl)} alt="" className="h-12 w-12 rounded-lg object-cover" />
                          <div>
                            <p className="font-medium">{i.productName}</p>
                            <p className="text-xs text-zinc-500">{[i.color, i.size].filter(Boolean).join(' · ')}</p>
                          </div>
                        </div>
                      </td>
                      <td className="text-zinc-500">{i.sku}</td>
                      <td className="text-right">{money(i.unitPrice)}</td>
                      <td className="text-right">{i.quantity}</td>
                      <td className="text-right font-semibold">{money(i.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="ml-auto max-w-xs space-y-2 p-6 text-sm">
              <p className="flex justify-between"><span className="text-zinc-500">Subtotal</span>{money(order.subtotal)}</p>
              {order.discount > 0 && <p className="flex justify-between text-emerald-600"><span>Discount ({order.couponCode})</span>-{money(order.discount)}</p>}
              <p className="flex justify-between"><span className="text-zinc-500">Shipping ({order.deliveryMethod.toLowerCase()})</span>{money(order.shippingFee)}</p>
              {order.tax > 0 && <p className="flex justify-between"><span className="text-zinc-500">Tax</span>{money(order.tax)}</p>}
              <p className="flex justify-between border-t border-zinc-100 pt-2 text-base font-bold dark:border-zinc-800"><span>Total</span>{money(order.total)}</p>
            </div>
          </div>

          <div className="card p-6">
            <h2 className="font-semibold">Timeline</h2>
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
        </div>

        <div className="space-y-6">
          <div className="card p-6 text-sm">
            <h2 className="font-semibold">Customer</h2>
            <Link to={`/admin/customers/${order.user.id}`} className="mt-3 block font-medium hover:text-brand-600">{order.user.name}</Link>
            <p className="text-zinc-500">{order.contactEmail}</p>
            <p className="text-zinc-500">{order.contactPhone}</p>
            {order.notes && <p className="mt-4 rounded-xl bg-amber-50 p-3 text-amber-900 dark:bg-amber-500/10 dark:text-amber-200"><strong>Note:</strong> {order.notes}</p>}
          </div>
          <div className="card space-y-6 p-6">
            <AddressBlock title="Shipping address" a={order.shippingAddress} />
            <AddressBlock title="Billing address" a={order.billingAddress} />
          </div>
          <div className="card p-6 text-sm">
            <h2 className="font-semibold">Payment</h2>
            {order.payments.map((p) => (
              <div key={p.id} className="mt-3 space-y-1">
                <p className="flex justify-between"><span className="text-zinc-500">Method</span>{p.provider === 'COD' ? 'Cash on delivery' : 'Card (Stripe)'}</p>
                <p className="flex justify-between"><span className="text-zinc-500">Status</span><StatusBadge status={p.status} styles={PAYMENT_STATUS_STYLES} /></p>
                <p className="flex justify-between"><span className="text-zinc-500">Amount</span>{money(p.amount)}</p>
                {p.amountRefunded > 0 && <p className="flex justify-between text-purple-600"><span>Refunded</span>{money(p.amountRefunded)}</p>}
                {p.providerPaymentId && <p className="break-all pt-1 font-mono text-xs text-zinc-500">{p.providerPaymentId}</p>}
                {p.failureReason && <p className="text-xs text-red-600">{p.failureReason}</p>}
              </div>
            ))}
          </div>
        </div>
      </div>

      <Modal
        open={Boolean(action)}
        onClose={() => setAction(null)}
        title={action?.label || ''}
        footer={
          <>
            <button className="btn-ghost" onClick={() => setAction(null)}>Close</button>
            <Button variant={action?.status === 'CANCELLED' ? 'danger' : 'primary'} loading={busy} onClick={updateStatus}>Confirm</Button>
          </>
        }
      >
        <div className="space-y-4">
          {action?.status === 'CANCELLED' && <p className="text-sm text-zinc-600 dark:text-zinc-400">Stock will be returned to inventory{order.paymentStatus === 'PAID' && order.paymentProvider === 'STRIPE' ? ' and the card payment will be refunded in full' : ''}.</p>}
          {action?.status === 'SHIPPED' && <Field label="Tracking number" value={tracking} onChange={(e) => setTracking(e.target.value)} placeholder="Optional" />}
          {action?.status === 'DELIVERED' && order.paymentProvider === 'COD' && <p className="text-sm text-zinc-600 dark:text-zinc-400">Cash on delivery payment will be recorded as collected.</p>}
          <Field as="textarea" label="Internal note (shown in timeline)" value={note} onChange={(e) => setNote(e.target.value)} />
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(refund)}
        onClose={() => setRefund(null)}
        onConfirm={doRefund}
        loading={busy}
        title="Issue refund"
        confirmLabel="Refund"
        message={
          <span className="block space-y-3">
            <span className="block">Refundable: <strong>{money(refundable)}</strong>. {payment?.provider === 'STRIPE' ? 'The refund is sent through Stripe to the original card.' : 'Cash refunds are paid outside the system; this records it.'}</span>
            <input className="input" inputMode="decimal" value={refund?.amount || ''} onChange={(e) => setRefund((r) => ({ ...r, amount: e.target.value }))} aria-label="Refund amount" />
          </span>
        }
      />
    </div>
  );
}
