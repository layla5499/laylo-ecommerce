import { useState } from 'react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { DollarSign, Repeat, ShoppingCart, UserPlus } from 'lucide-react';
import { AdminPageHeader, StatCard } from '../../layouts/AdminLayout';
import { ErrorState, PageLoader } from '../../components/ui';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { tooltipStyle, useChartTheme } from '../../components/admin/chartTheme';
import { cn, compactMoney, money, titleCase } from '../../utils/format';

const iso = (d) => d.toISOString().slice(0, 10);
const PRESETS = [
  ['7d', 7],
  ['30d', 30],
  ['90d', 90],
  ['12m', 365],
];

function ChartCard({ title, subtitle, children, className, table }) {
  const [showTable, setShowTable] = useState(false);
  return (
    <div className={cn('card p-6', className)}>
      <div className="flex items-baseline justify-between gap-4">
        <div>
          <h2 className="font-semibold">{title}</h2>
          {subtitle && <p className="text-xs text-zinc-500">{subtitle}</p>}
        </div>
        {table && (
          <button className="text-xs font-semibold text-zinc-500 hover:text-zinc-900 dark:hover:text-white" onClick={() => setShowTable((s) => !s)}>
            {showTable ? 'Show chart' : 'Show table'}
          </button>
        )}
      </div>
      <div className="mt-4">{showTable ? table : children}</div>
    </div>
  );
}

const DataTable = ({ rows, cols }) => (
  <div className="max-h-72 overflow-auto">
    <table className="table-base">
      <thead>
        <tr>{cols.map((c) => <th key={c.key} className={c.right ? 'text-right' : ''}>{c.label}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>{cols.map((c) => <td key={c.key} className={c.right ? 'text-right tabular-nums' : ''}>{c.fmt ? c.fmt(r[c.key]) : r[c.key]}</td>)}</tr>
        ))}
      </tbody>
    </table>
  </div>
);

export default function Analytics() {
  useDocumentTitle('Analytics');
  const [range, setRange] = useState(() => ({ from: iso(new Date(Date.now() - 29 * 86400000)), to: iso(new Date()), preset: '30d' }));
  const { data, loading, error, reload } = useApi('/admin/analytics', { from: range.from, to: range.to });
  const t = useChartTheme();
  const tt = tooltipStyle(t);
  const axis = { tick: { fill: t.axis, fontSize: 12 }, axisLine: false, tickLine: false };

  return (
    <div>
      <AdminPageHeader title="Analytics" description="Revenue, orders, products and customers for the selected period." />

      <div className="card mb-6 flex flex-wrap items-end gap-3 p-4">
        <div className="flex rounded-full bg-zinc-100 p-1 dark:bg-ink-muted" role="group" aria-label="Quick ranges">
          {PRESETS.map(([k, days]) => (
            <button key={k} onClick={() => setRange({ from: iso(new Date(Date.now() - (days - 1) * 86400000)), to: iso(new Date()), preset: k })} className={cn('rounded-full px-4 py-1.5 text-sm font-medium transition', range.preset === k ? 'bg-white shadow-soft dark:bg-ink' : 'text-zinc-500')} aria-pressed={range.preset === k}>
              {k}
            </button>
          ))}
        </div>
        <label className="text-sm">
          <span className="label mb-1 text-xs">From</span>
          <input type="date" className="input py-1.5" value={range.from} max={range.to} onChange={(e) => setRange((r) => ({ ...r, from: e.target.value, preset: null }))} />
        </label>
        <label className="text-sm">
          <span className="label mb-1 text-xs">To</span>
          <input type="date" className="input py-1.5" value={range.to} min={range.from} onChange={(e) => setRange((r) => ({ ...r, to: e.target.value, preset: null }))} />
        </label>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data ? (
        <PageLoader />
      ) : (
        <div className={cn('space-y-6 transition-opacity', loading && 'opacity-60')}>
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <StatCard label="Revenue" value={money(data.summary.revenue)} icon={DollarSign} hint="Captured payments, net of refunds" />
            <StatCard label="Orders" value={data.summary.orders} icon={ShoppingCart} hint={`Avg. order ${money(data.summary.averageOrderValue)}`} />
            <StatCard label="New customers" value={data.summary.newCustomers} icon={UserPlus} hint={`${data.summary.buyers} customers ordered`} />
            <StatCard label="Repeat buyers" value={data.summary.repeatBuyers} icon={Repeat} hint={data.summary.buyers ? `${Math.round((data.summary.repeatBuyers / data.summary.buyers) * 100)}% of buyers` : '—'} />
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <ChartCard title="Revenue" subtitle={`Per ${data.range.bucket}`} table={<DataTable rows={data.series} cols={[{ key: 'period', label: 'Period' }, { key: 'revenue', label: 'Revenue', right: true, fmt: money }]} />}>
              <div className="h-64" role="img" aria-label="Revenue over time">
                <ResponsiveContainer>
                  <AreaChart data={data.series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="arev" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={t.series[0]} stopOpacity={0.25} />
                        <stop offset="100%" stopColor={t.series[0]} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke={t.grid} />
                    <XAxis dataKey="period" {...axis} minTickGap={24} />
                    <YAxis {...axis} tickFormatter={(v) => compactMoney(v)} width={64} />
                    <Tooltip {...tt} cursor={{ stroke: t.axis, strokeDasharray: '3 3' }} formatter={(v) => [money(v), 'Revenue']} />
                    <Area type="monotone" dataKey="revenue" stroke={t.series[0]} strokeWidth={2} fill="url(#arev)" activeDot={{ r: 5, strokeWidth: 2, stroke: t.surface }} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>

            <ChartCard title="Orders" subtitle={`Per ${data.range.bucket}, all statuses`} table={<DataTable rows={data.series} cols={[{ key: 'period', label: 'Period' }, { key: 'orders', label: 'Orders', right: true }]} />}>
              <div className="h-64" role="img" aria-label="Orders over time">
                <ResponsiveContainer>
                  <BarChart data={data.series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap={2}>
                    <CartesianGrid vertical={false} stroke={t.grid} />
                    <XAxis dataKey="period" {...axis} minTickGap={24} />
                    <YAxis {...axis} allowDecimals={false} width={40} />
                    <Tooltip {...tt} formatter={(v) => [v, 'Orders']} />
                    <Bar dataKey="orders" fill={t.series[0]} radius={[4, 4, 0, 0]} maxBarSize={28} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </ChartCard>
          </div>

          <div className="grid gap-6 xl:grid-cols-2">
            <ChartCard title="Revenue by category" subtitle="Order value excluding cancelled orders" table={<DataTable rows={data.revenueByCategory} cols={[{ key: 'category', label: 'Category' }, { key: 'units', label: 'Units', right: true }, { key: 'revenue', label: 'Revenue', right: true, fmt: money }]} />}>
              {data.revenueByCategory.length === 0 ? (
                <p className="py-16 text-center text-sm text-zinc-500">No sales in this period.</p>
              ) : (
                <div style={{ height: Math.max(160, data.revenueByCategory.length * 44) }} role="img" aria-label="Revenue by category">
                  <ResponsiveContainer>
                    <BarChart data={data.revenueByCategory} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }} barCategoryGap={8}>
                      <CartesianGrid horizontal={false} stroke={t.grid} />
                      <XAxis type="number" {...axis} tickFormatter={(v) => compactMoney(v)} />
                      <YAxis type="category" dataKey="category" {...axis} width={110} />
                      <Tooltip {...tt} formatter={(v, _n, p) => [`${money(v)} · ${p.payload.units} units`, 'Revenue']} />
                      <Bar dataKey="revenue" fill={t.series[0]} radius={[0, 4, 4, 0]} maxBarSize={26} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </ChartCard>

            <ChartCard title="Orders by status">
              <ul className="space-y-3">
                {data.ordersByStatus.length === 0 && <li className="py-16 text-center text-sm text-zinc-500">No orders in this period.</li>}
                {data.ordersByStatus
                  .sort((a, b) => b.count - a.count)
                  .map((s) => {
                    const max = Math.max(...data.ordersByStatus.map((x) => x.count));
                    return (
                      <li key={s.status} className="grid grid-cols-[100px_1fr_40px] items-center gap-3 text-sm">
                        <span>{titleCase(s.status)}</span>
                        <div className="h-2.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-ink-muted">
                          <div className="h-full rounded-full" style={{ width: `${(s.count / max) * 100}%`, backgroundColor: t.series[0] }} />
                        </div>
                        <span className="text-right font-semibold tabular-nums">{s.count}</span>
                      </li>
                    );
                  })}
              </ul>
              {data.paymentMix.length > 0 && (
                <div className="mt-8 border-t border-zinc-100 pt-5 dark:border-zinc-800">
                  <p className="text-sm font-semibold">Payment methods</p>
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    {data.paymentMix.map((p) => (
                      <div key={p.provider} className="rounded-xl bg-zinc-50 p-3 dark:bg-ink">
                        <p className="text-xs text-zinc-500">{p.provider === 'COD' ? 'Cash on delivery' : 'Card (Stripe)'}</p>
                        <p className="mt-1 font-semibold">{p.orders} orders</p>
                        <p className="text-xs text-zinc-500">{money(p.total)}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </ChartCard>
          </div>

          <ChartCard title="Product performance" subtitle="Top products by units sold in this period">
            <DataTable
              rows={data.topProducts}
              cols={[
                { key: 'name', label: 'Product' },
                { key: 'units', label: 'Units sold', right: true },
                { key: 'revenue', label: 'Revenue', right: true, fmt: money },
              ]}
            />
            {data.topProducts.length === 0 && <p className="py-8 text-center text-sm text-zinc-500">No sales in this period.</p>}
          </ChartCard>
        </div>
      )}
    </div>
  );
}
