import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import { Check, Package, Pencil, Plus, Search, Star, Trash2, X } from 'lucide-react';
import { AdminPageHeader } from '../../layouts/AdminLayout';
import { ConfirmDialog, EmptyState, ErrorState, PageLoader, Pagination } from '../../components/ui';
import { useApi, useDebounce, useDocumentTitle } from '../../hooks/useApi';
import { api, getErrorMessage, imageUrl } from '../../services/api';
import { cn, money } from '../../utils/format';

function StockCell({ product, onSaved }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(product.stock);
  const hasVariants = product.variants?.length > 0;
  const save = async () => {
    try {
      await api.patch(`/products/${product.id}/stock`, { stock: Number(value) });
      toast.success('Stock updated');
      setEditing(false);
      onSaved();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };
  const tone = product.stock === 0 ? 'text-red-600' : product.stock <= product.lowStockThreshold ? 'text-amber-600' : '';
  if (editing) {
    return (
      <div className="flex items-center gap-1">
        <input type="number" min="0" className="input w-20 px-2 py-1" value={value} onChange={(e) => setValue(e.target.value)} autoFocus onKeyDown={(e) => e.key === 'Enter' && save()} aria-label="Stock quantity" />
        <button className="icon-btn h-8 w-8 text-emerald-600" onClick={save} aria-label="Save stock"><Check className="h-4 w-4" /></button>
        <button className="icon-btn h-8 w-8" onClick={() => setEditing(false)} aria-label="Cancel"><X className="h-4 w-4" /></button>
      </div>
    );
  }
  return (
    <button disabled={hasVariants} title={hasVariants ? 'Stock is managed per variant' : 'Click to edit'} onClick={() => setEditing(true)} className={cn('rounded-lg px-2 py-1 font-semibold tabular-nums hover:bg-zinc-100 disabled:hover:bg-transparent dark:hover:bg-ink-muted', tone)}>
      {product.stock}
      {hasVariants && <span className="ml-1 text-xs font-normal text-zinc-500">({product.variants.length} var.)</span>}
    </button>
  );
}

export default function Products() {
  useDocumentTitle('Products');
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get('search') || '');
  const debounced = useDebounce(search);
  const page = Number(params.get('page') || 1);
  const { data: facets } = useApi('/products/facets');
  const query = {
    includeInactive: true,
    page,
    limit: 15,
    search: debounced || undefined,
    category: params.get('category') || undefined,
    status: params.get('status') || undefined,
    lowStock: params.get('lowStock') || undefined,
    sort: params.get('sort') || 'newest',
  };
  const { data, loading, error, reload } = useApi('/products', query);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  const set = (k, v) => {
    const next = new URLSearchParams(params);
    v ? next.set(k, v) : next.delete(k);
    if (k !== 'page') next.delete('page');
    setParams(next);
  };
  useEffect(() => {
    if ((params.get('search') || '') !== debounced) set('search', debounced);
  }, [debounced]); // eslint-disable-line react-hooks/exhaustive-deps

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/products/${deleting.id}`);
      toast.success('Product deleted');
      setDeleting(null);
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <AdminPageHeader title="Products" description={data ? `${data.pagination.total} products` : 'Manage your catalogue'} actions={<Link to="/admin/products/new" className="btn-primary"><Plus className="h-4 w-4" /> Add product</Link>} />

      <div className="card mb-4 flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input className="input pl-10" placeholder="Search name, SKU, brand…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search products" />
        </div>
        <select className="input w-auto" value={params.get('category') || ''} onChange={(e) => set('category', e.target.value)} aria-label="Filter by category">
          <option value="">All categories</option>
          {facets?.categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
        </select>
        <select className="input w-auto" value={params.get('status') || ''} onChange={(e) => set('status', e.target.value)} aria-label="Filter by status">
          <option value="">Any status</option>
          <option value="active">Active</option>
          <option value="inactive">Hidden</option>
        </select>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={params.get('lowStock') === 'true'} onChange={(e) => set('lowStock', e.target.checked ? 'true' : '')} /> Low stock only
        </label>
        <select className="input w-auto" value={params.get('sort') || 'newest'} onChange={(e) => set('sort', e.target.value)} aria-label="Sort">
          <option value="newest">Newest</option>
          <option value="name">Name</option>
          <option value="price-asc">Price ↑</option>
          <option value="price-desc">Price ↓</option>
          <option value="popular">Best selling</option>
        </select>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={reload} />
      ) : !data ? (
        <PageLoader />
      ) : data.products.length === 0 ? (
        <div className="card"><EmptyState icon={Package} title="No products found" description="Try different filters or add a new product." /></div>
      ) : (
        <div className={cn('card overflow-hidden transition-opacity', loading && 'opacity-60')}>
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th className="text-right">Price</th>
                  <th>Stock</th>
                  <th className="text-right">Sold</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.products.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div className="flex min-w-[240px] items-center gap-3">
                        <img src={imageUrl(p.images[0]?.url)} alt="" className="h-12 w-12 rounded-lg object-cover" />
                        <div className="min-w-0">
                          <Link to={`/admin/products/${p.id}/edit`} className="line-clamp-1 font-semibold hover:text-brand-600">{p.name}</Link>
                          <p className="text-xs text-zinc-500">{p.sku}{p.brand ? ` · ${p.brand.name}` : ''}</p>
                        </div>
                        {p.isFeatured && <Star className="h-4 w-4 shrink-0 fill-amber-400 text-amber-400" aria-label="Featured" />}
                      </div>
                    </td>
                    <td className="whitespace-nowrap">{p.category?.name}</td>
                    <td className="whitespace-nowrap text-right">
                      <span className="font-semibold">{money(p.price)}</span>
                      {p.compareAtPrice && <span className="block text-xs text-zinc-400 line-through">{money(p.compareAtPrice)}</span>}
                    </td>
                    <td><StockCell product={p} onSaved={reload} /></td>
                    <td className="text-right tabular-nums">{p.soldCount}</td>
                    <td>
                      <span className={cn('badge', p.isActive ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300' : 'bg-zinc-200 text-zinc-600 dark:bg-zinc-500/20 dark:text-zinc-300')}>{p.isActive ? 'Active' : 'Hidden'}</span>
                    </td>
                    <td>
                      <div className="flex justify-end gap-1">
                        <Link to={`/admin/products/${p.id}/edit`} className="icon-btn h-9 w-9" aria-label={`Edit ${p.name}`}><Pencil className="h-4 w-4" /></Link>
                        <button className="icon-btn h-9 w-9 hover:text-red-600" onClick={() => setDeleting(p)} aria-label={`Delete ${p.name}`}><Trash2 className="h-4 w-4" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="pb-6">
            <Pagination page={data.pagination.page} pages={data.pagination.pages} onChange={(p) => set('page', String(p))} />
          </div>
        </div>
      )}
      <ConfirmDialog open={Boolean(deleting)} onClose={() => setDeleting(null)} onConfirm={remove} loading={busy} title="Delete product?" message={`"${deleting?.name}" will be permanently removed. Past orders keep their own copy of the product details. Consider hiding the product instead if you may sell it again.`} confirmLabel="Delete product" />
    </div>
  );
}
