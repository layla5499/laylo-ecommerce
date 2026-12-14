import { Link } from 'react-router-dom';
import { ArrowRight, DollarSign, Heart, MapPin, Package } from 'lucide-react';
import { EmptyState, ErrorState, PageLoader, StatusBadge } from '../../components/ui';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { date, money, ORDER_STATUS_STYLES } from '../../utils/format';

export default function Overview() {
  useDocumentTitle('My account');
  const { data, loading, error, reload } = useApi('/account/profile');
  const { data: ordersData } = useApi('/orders/my-orders', { limit: 3 });
  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const s = data.stats;
  const cards = [
    { label: 'Orders', value: s.orderCount, icon: Package, to: '/account/orders' },
    { label: 'Total spent', value: money(s.totalSpent), icon: DollarSign, to: '/account/orders' },
    { label: 'Wishlist', value: s.wishlistCount, icon: Heart, to: '/account/wishlist' },
    { label: 'Addresses', value: s.addressCount, icon: MapPin, to: '/account/addresses' },
  ];
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {cards.map(({ label, value, icon: Icon, to }) => (
          <Link key={label} to={to} className="card p-5 transition hover:-translate-y-0.5 hover:shadow-lift">
            <Icon className="h-5 w-5 text-brand-600" />
            <p className="mt-4 text-2xl font-bold">{value}</p>
            <p className="text-sm text-zinc-500">{label}</p>
          </Link>
        ))}
      </div>
      <div className="card p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">Recent orders</h2>
          <Link to="/account/orders" className="inline-flex items-center gap-1 text-sm font-semibold hover:text-brand-600">
            View all <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {ordersData?.orders.length === 0 ? (
          <EmptyState icon={Package} title="No orders yet" description="When you place an order it will appear here." action={<Link to="/shop" className="btn-primary">Start shopping</Link>} />
        ) : (
          <ul className="mt-4 divide-y divide-zinc-100 dark:divide-zinc-800">
            {ordersData?.orders.map((o) => (
              <li key={o.id}>
                <Link to={`/account/orders/${o.id}`} className="flex flex-wrap items-center justify-between gap-3 py-4 hover:text-brand-600">
                  <div>
                    <p className="font-semibold">{o.orderNumber}</p>
                    <p className="text-xs text-zinc-500">{date(o.createdAt)} · {o.items.length} item(s)</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <StatusBadge status={o.status} styles={ORDER_STATUS_STYLES} />
                    <span className="font-semibold">{money(o.total)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="card flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <p className="font-semibold">{data.user.name}</p>
          <p className="text-sm text-zinc-500">{data.user.email} · Member since {date(data.user.createdAt)}</p>
        </div>
        <Link to="/account/profile" className="btn-outline btn-sm">Edit profile</Link>
      </div>
    </div>
  );
}
