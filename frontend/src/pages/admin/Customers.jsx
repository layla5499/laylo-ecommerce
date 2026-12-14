import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, Users } from 'lucide-react';
import { AdminPageHeader } from '../../layouts/AdminLayout';
import { EmptyState, ErrorState, PageLoader, Pagination } from '../../components/ui';
import { useApi, useDebounce, useDocumentTitle } from '../../hooks/useApi';
import { cn, date, money } from '../../utils/format';

export default function Customers() {
  useDocumentTitle('Customers');
  const [search, setSearch] = useState('');
  const [role, setRole] = useState('');
  const [page, setPage] = useState(1);
  const q = useDebounce(search);
  const { data, loading, error, reload } = useApi('/admin/customers', { search: q || undefined, role: role || undefined, page });

  return (
    <div>
      <AdminPageHeader title="Customers" description={data ? `${data.pagination.total} accounts` : 'Customer accounts and roles'} />
      <div className="card mb-4 flex flex-wrap gap-3 p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input className="input pl-10" placeholder="Search by name or email" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} aria-label="Search customers" />
        </div>
        <select className="input w-auto" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }} aria-label="Filter by role">
          <option value="">All roles</option>
          <option value="CUSTOMER">Customers</option>
          <option value="ADMIN">Administrators</option>
        </select>
      </div>
      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data ? (
        <PageLoader />
      ) : data.customers.length === 0 ? (
        <div className="card"><EmptyState icon={Users} title="No accounts found" /></div>
      ) : (
        <div className={cn('card overflow-hidden', loading && 'opacity-60')}>
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead><tr><th>Name</th><th>Role</th><th>Status</th><th className="text-right">Orders</th><th className="text-right">Spent</th><th>Joined</th><th>Last login</th></tr></thead>
              <tbody>
                {data.customers.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link to={`/admin/customers/${c.id}`} className="flex items-center gap-3 hover:text-brand-600">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-sm font-semibold dark:bg-ink-muted">{c.name[0]}</span>
                        <span>
                          <span className="block font-semibold">{c.name}</span>
                          <span className="block text-xs text-zinc-500">{c.email}</span>
                        </span>
                      </Link>
                    </td>
                    <td><span className={cn('badge', c.role === 'ADMIN' ? 'bg-brand-100 text-brand-800 dark:bg-brand-500/15 dark:text-brand-300' : 'bg-zinc-100 text-zinc-700 dark:bg-ink-muted dark:text-zinc-300')}>{c.role.toLowerCase()}</span></td>
                    <td><span className={cn('badge', c.isActive ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300')}>{c.isActive ? 'Active' : 'Disabled'}</span></td>
                    <td className="text-right tabular-nums">{c.orderCount}</td>
                    <td className="text-right font-semibold">{money(c.totalSpent)}</td>
                    <td className="whitespace-nowrap text-zinc-500">{date(c.createdAt)}</td>
                    <td className="whitespace-nowrap text-zinc-500">{date(c.lastLoginAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="pb-6"><Pagination page={data.pagination.page} pages={data.pagination.pages} onChange={setPage} /></div>
        </div>
      )}
    </div>
  );
}
