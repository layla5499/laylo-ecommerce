import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, ShoppingCart } from 'lucide-react';
import { AdminPageHeader } from '../../layouts/AdminLayout';
import { EmptyState, ErrorState, PageLoader, Pagination, StatusBadge } from '../../components/ui';
import { useApi, useDebounce, useDocumentTitle } from '../../hooks/useApi';
import { cn, dateTime, money, ORDER_STATUS_STYLES, PAYMENT_STATUS_STYLES } from '../../utils/format';

const TABS = ['', 'PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'REFUNDED'];

export default function Orders() {
  useDocumentTitle('Orders');
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('search') || '');
  const debounced = useDebounce(search);
  const status = params.get('status') || '';
  const { data, loading, error, reload } = useApi('/admin/orders', {
    page: params.get('page') || 1,
    status: status || undefined,
    paymentStatus: params.get('paymentStatus') || undefined,
    search: debounced || undefined,
    from: params.get('from') || undefined,
    to: params.get('to') ? `${params.get('to')}T23:59:59` : undefined,
  });
  const set = (k, v) => {
    const next = new URLSearchParams(params);
    v ? next.set(k, v) : next.delete(k);
    if (k !== 'page') next.delete('page');
    setParams(next);
  };
  useEffect(() => {
    if ((params.get('search') || '') !== debounced) set('search', debounced);
  }, [debounced]); // eslint-disable-line react-hooks/exhaustive-deps
  const counts = data?.statusCounts || {};
  const all = Object.values(counts).reduce((a, b) => a + b, 0);

  return (
    <div>
      <AdminPageHeader title="Orders" description="Process, ship and manage customer orders." />
      <div className="scrollbar-none mb-4 flex gap-2 overflow-x-auto">
        {TABS.map((t) => (
          <button key={t || 'all'} onClick={() => set('status', t)} className={cn('shrink-0 rounded-full px-4 py-2 text-sm font-medium transition', status === t ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900' : 'bg-white hover:bg-zinc-100 dark:bg-ink-soft dark:hover:bg-ink-muted')}>
            {t ? t[0] + t.slice(1).toLowerCase() : 'All'} <span className="ml-1 opacity-60">{t ? counts[t] ?? 0 : all}</span>
          </button>
        ))}
      </div>
      <div className="card mb-4 flex flex-wrap items-end gap-3 p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input className="input pl-10" placeholder="Order number, email or customer name" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search orders" />
        </div>
        <select className="input w-auto" value={params.get('paymentStatus') || ''} onChange={(e) => set('paymentStatus', e.target.value)} aria-label="Payment status">
          <option value="">Any payment</option>
          {['PENDING', 'PAID', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED', 'CANCELLED'].map((s) => <option key={s} value={s}>{s.replace('_', ' ').toLowerCase()}</option>)}
        </select>
        <label className="text-xs">
          <span className="label mb-1 text-xs">From</span>
          <input type="date" className="input py-2" value={params.get('from') || ''} onChange={(e) => set('from', e.target.value)} />
        </label>
        <label className="text-xs">
          <span className="label mb-1 text-xs">To</span>
          <input type="date" className="input py-2" value={params.get('to') || ''} onChange={(e) => set('to', e.target.value)} />
        </label>
      </div>
      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data ? (
        <PageLoader />
      ) : data.orders.length === 0 ? (
        <div className="card"><EmptyState icon={ShoppingCart} title="No orders match" description="Try changing the filters." /></div>
      ) : (
        <div className={cn('card overflow-hidden', loading && 'opacity-60')}>
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr><th>Order</th><th>Customer</th><th>Date</th><th>Items</th><th>Status</th><th>Payment</th><th className="text-right">Total</th></tr>
              </thead>
              <tbody>
                {data.orders.map((o) => (
                  <tr key={o.id}>
                    <td><Link to={`/admin/orders/${o.id}`} className="whitespace-nowrap font-semibold hover:text-brand-600">{o.orderNumber}</Link></td>
                    <td>
                      <p className="whitespace-nowrap font-medium">{o.user?.name}</p>
                      <p className="text-xs text-zinc-500">{o.contactEmail}</p>
                    </td>
                    <td className="whitespace-nowrap text-zinc-500">{dateTime(o.createdAt)}</td>
                    <td className="tabular-nums">{o._count.items}</td>
                    <td><StatusBadge status={o.status} styles={ORDER_STATUS_STYLES} /></td>
                    <td>
                      <StatusBadge status={o.paymentStatus} styles={PAYMENT_STATUS_STYLES} />
                      <p className="mt-1 text-xs text-zinc-500">{o.paymentProvider === 'COD' ? 'Cash' : 'Card'}</p>
                    </td>
                    <td className="text-right font-semibold">{money(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="pb-6"><Pagination page={data.pagination.page} pages={data.pagination.pages} onChange={(p) => set('page', String(p))} /></div>
        </div>
      )}
    </div>
  );
}
