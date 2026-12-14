import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { ArrowLeft } from 'lucide-react';
import { AdminPageHeader, StatCard } from '../../layouts/AdminLayout';
import { ConfirmDialog, ErrorState, PageLoader, StatusBadge } from '../../components/ui';
import { useApi, useDocumentTitle } from '../../hooks/useApi';
import { api, getErrorMessage } from '../../services/api';
import { useAuthStore } from '../../store/authStore';
import { date, money, ORDER_STATUS_STYLES, PAYMENT_STATUS_STYLES } from '../../utils/format';

export default function CustomerDetail() {
  const { id } = useParams();
  const me = useAuthStore((s) => s.user);
  const { data, loading, error, reload } = useApi(`/admin/customers/${id}`);
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);
  const c = data?.customer;
  useDocumentTitle(c?.name || 'Customer');

  if (loading && !data) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const isSelf = c.id === me.id;

  const apply = async () => {
    setBusy(true);
    try {
      await api.patch(`/admin/customers/${c.id}`, pending.body);
      toast.success('Account updated');
      setPending(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <Link to="/admin/customers" className="mb-4 inline-flex items-center gap-2 text-sm font-semibold hover:text-brand-600"><ArrowLeft className="h-4 w-4" /> Customers</Link>
      <AdminPageHeader
        title={c.name}
        description={`${c.email} · joined ${date(c.createdAt)}`}
        actions={
          !isSelf && (
            <>
              <button className="btn-outline" onClick={() => setPending({ body: { role: c.role === 'ADMIN' ? 'CUSTOMER' : 'ADMIN' }, label: c.role === 'ADMIN' ? 'Remove admin access' : 'Make administrator', message: c.role === 'ADMIN' ? 'This user will lose access to the admin dashboard.' : 'This user will get full access to the admin dashboard, including orders, customers and settings.' })}>
                {c.role === 'ADMIN' ? 'Remove admin role' : 'Make admin'}
              </button>
              <button className={c.isActive ? 'btn-outline text-red-600' : 'btn-primary'} onClick={() => setPending({ body: { isActive: !c.isActive }, label: c.isActive ? 'Disable account' : 'Enable account', message: c.isActive ? 'The user will be signed out everywhere and cannot sign in until re-enabled.' : 'The user will be able to sign in again.' })}>
                {c.isActive ? 'Disable account' : 'Enable account'}
              </button>
            </>
          )
        }
      />
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Total spent" value={money(c.totalSpent)} />
        <StatCard label="Orders" value={c.orders.length} />
        <StatCard label="Reviews" value={c.reviewCount} />
        <StatCard label="Wishlist items" value={c.wishlistCount} />
      </div>
      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <div className="card overflow-hidden xl:col-span-2">
          <h2 className="p-6 pb-2 font-semibold">Order history</h2>
          {c.orders.length === 0 ? (
            <p className="px-6 pb-6 text-sm text-zinc-500">No orders yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead><tr><th>Order</th><th>Date</th><th>Status</th><th>Payment</th><th className="text-right">Total</th></tr></thead>
                <tbody>
                  {c.orders.map((o) => (
                    <tr key={o.id}>
                      <td><Link to={`/admin/orders/${o.id}`} className="font-semibold hover:text-brand-600">{o.orderNumber}</Link></td>
                      <td className="text-zinc-500">{date(o.createdAt)}</td>
                      <td><StatusBadge status={o.status} styles={ORDER_STATUS_STYLES} /></td>
                      <td><StatusBadge status={o.paymentStatus} styles={PAYMENT_STATUS_STYLES} /></td>
                      <td className="text-right font-semibold">{money(o.total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <div className="space-y-6">
          <div className="card space-y-2 p-6 text-sm">
            <h2 className="mb-3 font-semibold">Account</h2>
            <p className="flex justify-between"><span className="text-zinc-500">Role</span>{c.role.toLowerCase()}</p>
            <p className="flex justify-between"><span className="text-zinc-500">Status</span>{c.isActive ? 'Active' : 'Disabled'}</p>
            <p className="flex justify-between"><span className="text-zinc-500">Phone</span>{c.phone || '—'}</p>
            <p className="flex justify-between"><span className="text-zinc-500">Last login</span>{date(c.lastLoginAt)}</p>
          </div>
          <div className="card p-6 text-sm">
            <h2 className="mb-3 font-semibold">Addresses</h2>
            {c.addresses.length === 0 && <p className="text-zinc-500">None saved.</p>}
            {c.addresses.map((a) => (
              <p key={a.id} className="mb-3 leading-6 text-zinc-600 dark:text-zinc-400">
                <span className="font-medium text-zinc-900 dark:text-zinc-100">{a.label || 'Address'}{a.isDefault ? ' (default)' : ''}</span>
                <br />
                {a.line1}, {a.city} {a.postalCode}, {a.country}
              </p>
            ))}
          </div>
        </div>
      </div>
      <ConfirmDialog open={Boolean(pending)} onClose={() => setPending(null)} onConfirm={apply} loading={busy} title={pending?.label} message={pending?.message} confirmLabel="Confirm" danger={pending?.body.isActive === false || pending?.body.role === 'ADMIN'} />
    </div>
  );
}
