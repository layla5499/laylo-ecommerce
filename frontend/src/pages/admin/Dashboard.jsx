import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { AlertTriangle, CheckCircle2, Clock, DollarSign, Package, ShoppingCart, Users } from 'lucide-react';
import { AdminPageHeader, StatCard } from '../../layouts/AdminLayout';
import { ErrorState, PageLoader, StatusBadge } from '../../components/ui';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { useChartTheme, tooltipStyle } from '../../components/admin/chartTheme';
import { imageUrl } from '../../services/api';
import { compactMoney, date, money, ORDER_STATUS_STYLES, PAYMENT_STATUS_STYLES } from '../../utils/format';

const monthLabel = (m) => new Date(`${m}-01T00:00:00Z`).toLocaleString('en-US', { month: 'short', timeZone: 'UTC' });

export default function Dashboard() {
  useDocumentTitle('Admin dashboard');
  const { data, loading, error, reload } = useApi('/admin/dashboard');
  const t = useChartTheme();
  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const s = data.stats;
  const maxUnits = Math.max(1, ...data.bestSellers.map((b) => b.units));

  return (
    <div>
      <AdminPageHeader title="Dashboard" description="Live figures calculated from your store's orders, customers and inventory." actions={<Link to="/admin/analytics" className="btn-outline btn-sm">Full analytics</Link>} />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Total revenue" value={money(s.revenue)} icon={DollarSign} hint={`${money(s.monthRevenue)} this month`} to="/admin/analytics" />
        <StatCard label="Total orders" value={s.totalOrders} icon={ShoppingCart} hint={`${s.cancelledOrders} cancelled / refunded`} to="/admin/orders" />
        <StatCard label="Customers" value={s.totalCustomers} icon={Users} to="/admin/customers" />
        <StatCard label="Products" value={s.totalProducts} icon={Package} hint={`${s.lowStockCount} low on stock`} to="/admin/products" />
        <StatCard label="Pending orders" value={s.pendingOrders} icon={Clock} hint="Pending + processing" to="/admin/orders?status=PENDING" />
        <StatCard label="Completed orders" value={s.completedOrders} icon={CheckCircle2} hint="Delivered" to="/admin/orders?status=DELIVERED" />
        <StatCard label="Low-stock products" value={s.lowStockCount} icon={AlertTriangle} hint="At or below threshold" to="/admin/products?lowStock=true" />
        <StatCard label="Cancelled / refunded" value={s.cancelledOrders} icon={ShoppingCart} to="/admin/orders?status=CANCELLED" />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="card p-6 xl:col-span-2">
          <div className="flex items-baseline justify-between">
            <h2 className="font-semibold">Monthly revenue</h2>
            <p className="text-xs text-zinc-500">Last 12 months · net of refunds</p>
          </div>
          <div className="mt-4 h-72" role="img" aria-label="Monthly revenue for the last 12 months">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data.monthlyRevenue} margin={{ top: 10, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={t.series[0]} stopOpacity={0.25} />
                    <stop offset="100%" stopColor={t.series[0]} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke={t.grid} />
                <XAxis dataKey="month" tickFormatter={monthLabel} tick={{ fill: t.axis, fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={(v) => compactMoney(v)} tick={{ fill: t.axis, fontSize: 12 }} axisLine={false} tickLine={false} width={64} />
                <Tooltip {...tooltipStyle(t)} cursor={{ stroke: t.axis, strokeDasharray: '3 3' }} labelFormatter={(m) => new Date(`${m}-01T00:00:00Z`).toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })} formatter={(v, _n, p) => [`${money(v)} · ${p.payload.orders} orders`, 'Revenue']} />
                <Area type="monotone" dataKey="revenue" stroke={t.series[0]} strokeWidth={2} fill="url(#rev)" activeDot={{ r: 5, strokeWidth: 2, stroke: t.surface }} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-6">
          <h2 className="font-semibold">Best-selling products</h2>
          <ul className="mt-4 space-y-4">
            {data.bestSellers.length === 0 && <li className="text-sm text-zinc-500">No sales yet.</li>}
            {data.bestSellers.map((b, i) => (
              <li key={b.productId || i} className="flex items-center gap-3">
                <img src={imageUrl(b.imageUrl)} alt="" className="h-11 w-11 rounded-lg object-cover" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{b.name}</p>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-ink-muted">
                    <div className="h-full rounded-full" style={{ width: `${(b.units / maxUnits) * 100}%`, backgroundColor: t.series[0] }} />
                  </div>
                </div>
                <div className="text-right text-xs">
                  <p className="font-semibold">{b.units} sold</p>
                  <p className="text-zinc-500">{compactMoney(b.revenue)}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="card overflow-hidden xl:col-span-2">
          <div className="flex items-center justify-between p-6 pb-3">
            <h2 className="font-semibold">Recent orders</h2>
            <Link to="/admin/orders" className="text-sm font-semibold text-brand-600 hover:underline">View all</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Status</th>
                  <th>Payment</th>
                  <th className="text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {data.recentOrders.map((o) => (
                  <tr key={o.id}>
                    <td><Link to={`/admin/orders/${o.id}`} className="font-semibold hover:text-brand-600">{o.orderNumber}</Link></td>
                    <td className="whitespace-nowrap">{o.user?.name}</td>
                    <td className="whitespace-nowrap text-zinc-500">{date(o.createdAt)}</td>
                    <td><StatusBadge status={o.status} styles={ORDER_STATUS_STYLES} /></td>
                    <td><StatusBadge status={o.paymentStatus} styles={PAYMENT_STATUS_STYLES} /></td>
                    <td className="text-right font-semibold">{money(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Low stock</h2>
            <span className="badge bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300">
              <AlertTriangle className="h-3 w-3" /> {s.lowStockCount}
            </span>
          </div>
          <ul className="mt-4 divide-y divide-zinc-100 dark:divide-zinc-800">
            {data.lowStock.length === 0 && <li className="py-3 text-sm text-zinc-500">All products are well stocked.</li>}
            {data.lowStock.map((p) => (
              <li key={p.id}>
                <Link to={`/admin/products/${p.id}/edit`} className="flex items-center gap-3 py-3 hover:text-brand-600">
                  <img src={imageUrl(p.images[0]?.url)} alt="" className="h-10 w-10 rounded-lg object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{p.name}</p>
                    <p className="text-xs text-zinc-500">{p.sku}</p>
                  </div>
                  <span className={`text-sm font-bold ${p.stock === 0 ? 'text-red-600' : 'text-amber-600'}`}>{p.stock === 0 ? 'Out' : p.stock}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
