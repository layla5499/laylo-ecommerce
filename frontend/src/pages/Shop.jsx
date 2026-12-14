import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Grid3x3, List, SearchX, SlidersHorizontal, Star, X } from 'lucide-react';
import ProductCard from '../components/ProductCard';
import { EmptyState, ErrorState, Pagination, ProductCardSkeleton } from '../components/ui';
import { useApi, useDocumentTitle } from '../hooks/useApi';
import { cn } from '../utils/format';

const SORTS = [
  ['newest', 'Newest'],
  ['popular', 'Most popular'],
  ['rating', 'Top rated'],
  ['price-asc', 'Price: low to high'],
  ['price-desc', 'Price: high to low'],
  ['name', 'Name A-Z'],
];
const FILTER_KEYS = ['search', 'category', 'brand', 'minPrice', 'maxPrice', 'minRating', 'inStock', 'onSale', 'flashSale', 'featured'];

function Filters({ facets, params, set }) {
  const [min, setMin] = useState(params.get('minPrice') || '');
  const [max, setMax] = useState(params.get('maxPrice') || '');
  useEffect(() => {
    setMin(params.get('minPrice') || '');
    setMax(params.get('maxPrice') || '');
  }, [params.get('minPrice'), params.get('maxPrice')]); // eslint-disable-line react-hooks/exhaustive-deps
  const brands = (params.get('brand') || '').split(',').filter(Boolean);
  const toggleBrand = (slug) => set({ brand: (brands.includes(slug) ? brands.filter((b) => b !== slug) : [...brands, slug]).join(',') || null });
  const check = (key, label) => (
    <label className="flex cursor-pointer items-center gap-3 py-1.5 text-sm">
      <input type="checkbox" className="h-4 w-4 rounded border-zinc-300 accent-brand-600" checked={params.get(key) === 'true'} onChange={(e) => set({ [key]: e.target.checked ? 'true' : null })} />
      {label}
    </label>
  );

  return (
    <div className="space-y-8">
      <div>
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider">Category</h3>
        <ul className="space-y-1">
          <li>
            <button onClick={() => set({ category: null })} className={cn('flex w-full justify-between rounded-lg px-3 py-2 text-sm transition', !params.get('category') ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900' : 'hover:bg-zinc-100 dark:hover:bg-ink-muted')}>
              All categories
            </button>
          </li>
          {facets?.categories.map((c) => (
            <li key={c.id}>
              <button onClick={() => set({ category: c.slug })} className={cn('flex w-full justify-between rounded-lg px-3 py-2 text-sm transition', params.get('category') === c.slug ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900' : 'hover:bg-zinc-100 dark:hover:bg-ink-muted')} aria-pressed={params.get('category') === c.slug}>
                {c.name} <span className="opacity-60">{c.count}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider">Price</h3>
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            set({ minPrice: min || null, maxPrice: max || null });
          }}
        >
          <input aria-label="Minimum price" type="number" min="0" inputMode="decimal" className="input px-3" placeholder={`$${Math.floor((facets?.priceRange.min || 0) / 100)}`} value={min} onChange={(e) => setMin(e.target.value)} />
          <span className="text-zinc-400">–</span>
          <input aria-label="Maximum price" type="number" min="0" inputMode="decimal" className="input px-3" placeholder={`$${Math.ceil((facets?.priceRange.max || 0) / 100)}`} value={max} onChange={(e) => setMax(e.target.value)} />
          <button className="btn-outline btn-sm shrink-0">Go</button>
        </form>
      </div>

      <div>
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider">Rating</h3>
        {[4, 3, 2].map((r) => (
          <button key={r} onClick={() => set({ minRating: params.get('minRating') === String(r) ? null : String(r) })} className={cn('flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm transition', params.get('minRating') === String(r) ? 'bg-amber-50 font-semibold text-amber-800 dark:bg-amber-500/10 dark:text-amber-300' : 'hover:bg-zinc-100 dark:hover:bg-ink-muted')}>
            <span className="flex">
              {[1, 2, 3, 4, 5].map((i) => (
                <Star key={i} className={cn('h-3.5 w-3.5', i <= r ? 'fill-amber-400 text-amber-400' : 'fill-zinc-200 text-zinc-200 dark:fill-zinc-700 dark:text-zinc-700')} />
              ))}
            </span>
            & up
          </button>
        ))}
      </div>

      <div>
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider">Brand</h3>
        {facets?.brands.map((b) => (
          <label key={b.id} className="flex cursor-pointer items-center justify-between py-1.5 text-sm">
            <span className="flex items-center gap-3">
              <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={brands.includes(b.slug)} onChange={() => toggleBrand(b.slug)} />
              {b.name}
            </span>
            <span className="text-xs text-zinc-400">{b.count}</span>
          </label>
        ))}
      </div>

      <div>
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider">Availability</h3>
        {check('inStock', 'In stock only')}
        {check('onSale', 'On sale')}
        {check('flashSale', 'Flash sale')}
        {check('featured', 'Featured')}
      </div>
    </div>
  );
}

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const { slug } = useParams();
  const [view, setView] = useState(() => localStorage.getItem('layla-view') || 'grid');
  const [drawer, setDrawer] = useState(false);
  const category = slug || params.get('category');

  const query = Object.fromEntries([...params.entries()].filter(([k]) => [...FILTER_KEYS, 'sort', 'page'].includes(k)));
  if (category) query.category = category;
  query.limit = 12;

  const { data, loading, error, reload } = useApi('/products', query);
  const { data: facets } = useApi('/products/facets');
  const activeCategory = facets?.categories.find((c) => c.slug === category);
  useDocumentTitle(params.get('search') ? `Search: ${params.get('search')}` : activeCategory?.name || 'Shop');

  const set = (changes) => {
    const next = new URLSearchParams(params);
    Object.entries(changes).forEach(([k, v]) => (v === null || v === '' || v === undefined ? next.delete(k) : next.set(k, v)));
    if (!('page' in changes)) next.delete('page');
    setParams(next);
    if ('page' in changes) window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  useEffect(() => {
    localStorage.setItem('layla-view', view);
  }, [view]);

  const chips = FILTER_KEYS.filter((k) => params.get(k)).map((k) => {
    const v = params.get(k);
    const label = {
      search: `“${v}”`,
      category: facets?.categories.find((c) => c.slug === v)?.name || v,
      brand: v.split(',').map((s) => facets?.brands.find((b) => b.slug === s)?.name || s).join(', '),
      minPrice: `Min $${v}`,
      maxPrice: `Max $${v}`,
      minRating: `${v}★ & up`,
      inStock: 'In stock',
      onSale: 'On sale',
      flashSale: 'Flash sale',
      featured: 'Featured',
    }[k];
    return { k, label };
  });

  const total = data?.pagination.total ?? 0;

  return (
    <div className="container-x py-10">
      <nav className="text-xs text-zinc-500" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-brand-600">Home</Link> / <span className="text-zinc-900 dark:text-zinc-200">{activeCategory?.name || 'Shop'}</span>
      </nav>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="section-title">{params.get('search') ? `Results for “${params.get('search')}”` : activeCategory?.name || 'All products'}</h1>
          <p className="mt-2 text-sm text-zinc-500">{loading ? 'Loading products…' : `${total} product${total === 1 ? '' : 's'}`}</p>
        </div>
        <div className="flex items-center gap-2">
          <button className="btn-outline btn-sm lg:hidden" onClick={() => setDrawer(true)}>
            <SlidersHorizontal className="h-4 w-4" /> Filters
          </button>
          <label htmlFor="sort" className="sr-only">Sort products</label>
          <select id="sort" className="input w-auto rounded-full py-2 pr-9" value={params.get('sort') || 'newest'} onChange={(e) => set({ sort: e.target.value })}>
            {SORTS.map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
          <div className="hidden rounded-full border border-zinc-300 p-1 sm:flex dark:border-zinc-700" role="group" aria-label="Layout">
            {[['grid', Grid3x3], ['list', List]].map(([v, Icon]) => (
              <button key={v} onClick={() => setView(v)} aria-pressed={view === v} aria-label={`${v} view`} className={cn('rounded-full p-1.5', view === v && 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900')}>
                <Icon className="h-4 w-4" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {chips.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {chips.map((c) => (
            <button key={c.k} onClick={() => set({ [c.k]: null })} className="badge bg-zinc-100 py-1.5 pl-3 pr-2 text-zinc-700 hover:bg-zinc-200 dark:bg-ink-muted dark:text-zinc-300">
              {c.label} <X className="h-3 w-3" />
            </button>
          ))}
          <button onClick={() => setParams(params.get('sort') ? { sort: params.get('sort') } : {})} className="text-xs font-semibold text-brand-600 hover:underline">
            Clear all
          </button>
        </div>
      )}

      <div className="mt-8 grid gap-10 lg:grid-cols-[250px_1fr]">
        <aside className="hidden lg:block" aria-label="Filters">
          <Filters facets={facets} params={new URLSearchParams({ ...Object.fromEntries(params), ...(category ? { category } : {}) })} set={set} />
        </aside>
        <div>
          {error ? (
            <ErrorState message={error} onRetry={reload} />
          ) : loading && !data ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => <ProductCardSkeleton key={i} />)}
            </div>
          ) : data.products.length === 0 ? (
            <EmptyState icon={SearchX} title="No products found" description="Try adjusting your filters or search for something else." action={<button className="btn-primary" onClick={() => setParams({})}>Reset filters</button>} />
          ) : (
            <div className={cn('transition-opacity', loading && 'opacity-50')}>
              {view === 'grid' ? (
                <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-3">{data.products.map((p) => <ProductCard key={p.id} product={p} />)}</div>
              ) : (
                <div className="space-y-4">{data.products.map((p) => <ProductCard key={p.id} product={p} layout="list" />)}</div>
              )}
              <Pagination page={data.pagination.page} pages={data.pagination.pages} onChange={(p) => set({ page: String(p) })} />
            </div>
          )}
        </div>
      </div>

      <AnimatePresence>
        {drawer && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div className="absolute inset-0 bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setDrawer(false)} />
            <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 30, stiffness: 300 }} className="absolute inset-y-0 right-0 flex w-[88%] max-w-sm flex-col bg-white dark:bg-ink-soft" role="dialog" aria-label="Filters">
              <div className="flex items-center justify-between border-b border-zinc-100 p-5 dark:border-zinc-800">
                <h2 className="font-semibold">Filters</h2>
                <button className="icon-btn" onClick={() => setDrawer(false)} aria-label="Close filters">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto p-5">
                <Filters facets={facets} params={new URLSearchParams({ ...Object.fromEntries(params), ...(category ? { category } : {}) })} set={set} />
              </div>
              <div className="border-t border-zinc-100 p-5 dark:border-zinc-800">
                <button className="btn-primary w-full" onClick={() => setDrawer(false)}>
                  Show {total} results
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
