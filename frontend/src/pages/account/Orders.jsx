import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Package } from 'lucide-react';
import { EmptyState, ErrorState, PageLoader, Pagination, StatusBadge } from '../../components/ui';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { imageUrl } from '../../services/api';
import { cn, date, money, ORDER_STATUS_STYLES } from '../../utils/format';

const FILTERS = ['', 'PENDING', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'];

export default function Orders() {
  useDocumentTitle('My orders');
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const { data, loading, error, reload } = useApi('/orders/my-orders', { page, status: status || undefined });

  return (
    <div>
      <div className="scrollbar-none mb-6 flex gap-2 overflow-x-auto">
        {FILTERS.map((f) => (
          <button
            key={f || 'all'}
            onClick={() => {
              setStatus(f);
              setPage(1);
            }}
            className={cn('shrink-0 rounded-full px-4 py-2 text-sm font-medium transition', status === f ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900' : 'bg-zinc-100 hover:bg-zinc-200 dark:bg-ink-muted')}
          >
            {f ? f[0] + f.slice(1).toLowerCase() : 'All orders'}
          </button>
        ))}
      </div>
      {loading && !data ? (
        <PageLoader />
      ) : error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : data.orders.length === 0 ? (
        <div className="card">
          <EmptyState icon={Package} title="No orders found" description="Orders you place will show up here." action={<Link to="/shop" className="btn-primary">Shop now</Link>} />
        </div>
      ) : (
        <div className="space-y-4">
          {data.orders.map((o) => (
            <div key={o.id} className="card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-4 bg-zinc-50 px-5 py-4 text-sm dark:bg-ink">
                <div className="flex flex-wrap gap-x-8 gap-y-1">
                  <div>
                    <p className="text-xs text-zinc-500">Order</p>
                    <p className="font-semibold">{o.orderNumber}</p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-500">Placed</p>
                    <p className="font-medium">{date(o.createdAt)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-zinc-500">Total</p>
                    <p className="font-medium">{money(o.total)}</p>
                  </div>
                </div>
                <StatusBadge status={o.status} styles={ORDER_STATUS_STYLES} />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                <div className="flex -space-x-3">
                  {o.items.slice(0, 4).map((i) => (
                    <img key={i.id} src={imageUrl(i.imageUrl)} alt={i.productName} className="h-14 w-14 rounded-xl border-2 border-white object-cover dark:border-ink-soft" />
                  ))}
                  {o.items.length > 4 && <span className="flex h-14 w-14 items-center justify-center rounded-xl border-2 border-white bg-zinc-100 text-sm font-semibold dark:border-ink-soft dark:bg-ink-muted">+{o.items.length - 4}</span>}
                </div>
                <Link to={`/account/orders/${o.id}`} className="btn-outline btn-sm">View details</Link>
              </div>
            </div>
          ))}
          <Pagination page={data.pagination.page} pages={data.pagination.pages} onChange={setPage} />
        </div>
      )}
    </div>
  );
}
