import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'react-toastify';
import { Check, Heart, Minus, PackageCheck, RotateCcw, ShieldCheck, ShoppingBag, Star, Truck, Zap } from 'lucide-react';
import ProductCard, { useWishlistToggle } from '../components/ProductCard';
import { Button, ErrorState, Field, PageLoader, Pagination, Price, QuantitySelector, Rating } from '../components/ui';
import { useApi, useDocumentTitle } from '../hooks/useApi';
import { api, getErrorMessage, imageUrl } from '../services/api';
import { useCartStore } from '../store/cartStore';
import { useWishlistStore } from '../store/wishlistStore';
import { useAuthStore } from '../store/authStore';
import { cn, date, money } from '../utils/format';
import NotFound from './NotFound';

function Gallery({ images, name }) {
  const [active, setActive] = useState(0);
  const [zoom, setZoom] = useState(null);
  useEffect(() => {
    setActive(0);
  }, [images]);
  const img = images[active];
  return (
    <div className="flex flex-col-reverse gap-4 md:flex-row">
      <div className="scrollbar-none flex gap-3 overflow-x-auto md:w-20 md:flex-col">
        {images.map((im, i) => (
          <button key={im.id || i} onClick={() => setActive(i)} aria-label={`Show image ${i + 1}`} aria-current={i === active} className={cn('aspect-square w-20 shrink-0 overflow-hidden rounded-xl border-2 transition', i === active ? 'border-zinc-900 dark:border-white' : 'border-transparent opacity-70 hover:opacity-100')}>
            <img src={imageUrl(im.url)} alt="" className="h-full w-full object-cover" />
          </button>
        ))}
      </div>
      <div
        className="relative aspect-square flex-1 cursor-zoom-in overflow-hidden rounded-3xl bg-zinc-100 dark:bg-ink-muted"
        onMouseMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setZoom({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
        }}
        onMouseLeave={() => setZoom(null)}
      >
        <img src={imageUrl(img?.url)} alt={img?.alt || name} className="h-full w-full object-cover" />
        {zoom && img && (
          <div aria-hidden="true" className="absolute inset-0 hidden bg-no-repeat md:block" style={{ backgroundImage: `url(${imageUrl(img.url)})`, backgroundSize: '220%', backgroundPosition: `${zoom.x}% ${zoom.y}%` }} />
        )}
      </div>
    </div>
  );
}

const reviewSchema = z.object({
  rating: z.number().min(1, 'Please choose a rating').max(5),
  title: z.string().max(120).optional(),
  comment: z.string().min(3, 'Please write at least a few words').max(2000),
});

function Reviews({ product }) {
  const user = useAuthStore((s) => s.user);
  const [page, setPage] = useState(1);
  const { data, loading, reload } = useApi(`/products/${product.id}/reviews`, { page, limit: 5 });
  const { register, handleSubmit, setValue, watch, reset, formState } = useForm({ resolver: zodResolver(reviewSchema), defaultValues: { rating: 0, title: '', comment: '' } });
  const rating = watch('rating');

  useEffect(() => {
    if (data?.myReview) reset({ rating: data.myReview.rating, title: data.myReview.title || '', comment: data.myReview.comment });
  }, [data?.myReview, reset]);

  const onSubmit = async (values) => {
    try {
      await api.post(`/products/${product.id}/reviews`, values);
      toast.success('Thanks for your review!');
      reload();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const total = product.ratingCount || 0;
  return (
    <div className="grid gap-12 lg:grid-cols-[320px_1fr]">
      <div>
        <div className="flex items-end gap-3">
          <span className="font-display text-5xl font-semibold">{product.ratingAvg.toFixed(1)}</span>
          <div className="pb-1.5">
            <Rating value={product.ratingAvg} />
            <p className="mt-1 text-xs text-zinc-500">Based on {total} review{total === 1 ? '' : 's'}</p>
          </div>
        </div>
        <div className="mt-6 space-y-2">
          {[5, 4, 3, 2, 1].map((r) => {
            const n = data?.distribution?.[r] ?? 0;
            return (
              <div key={r} className="flex items-center gap-3 text-sm">
                <span className="w-3">{r}</span>
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-zinc-100 dark:bg-ink-muted">
                  <div className="h-full rounded-full bg-amber-400" style={{ width: total ? `${(n / total) * 100}%` : 0 }} />
                </div>
                <span className="w-6 text-right text-xs text-zinc-500">{n}</span>
              </div>
            );
          })}
        </div>

        <div className="card mt-8 p-5">
          {user ? (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <h3 className="font-semibold">{data?.myReview ? 'Update your review' : 'Write a review'}</h3>
              <div>
                <div className="flex gap-1" role="radiogroup" aria-label="Rating">
                  {[1, 2, 3, 4, 5].map((i) => (
                    <button type="button" key={i} role="radio" aria-checked={rating === i} aria-label={`${i} star${i > 1 ? 's' : ''}`} onClick={() => setValue('rating', i, { shouldValidate: true })}>
                      <Star className={cn('h-7 w-7 transition hover:scale-110', i <= rating ? 'fill-amber-400 text-amber-400' : 'text-zinc-300 dark:text-zinc-600')} />
                    </button>
                  ))}
                </div>
                {formState.errors.rating && <p className="field-error">{formState.errors.rating.message}</p>}
              </div>
              <Field label="Title" placeholder="Sum it up" {...register('title')} error={formState.errors.title?.message} />
              <Field as="textarea" label="Review" placeholder="What did you like or dislike?" {...register('comment')} error={formState.errors.comment?.message} />
              <Button type="submit" loading={formState.isSubmitting} className="w-full">
                Submit review
              </Button>
            </form>
          ) : (
            <div className="text-center text-sm">
              <p className="text-zinc-600 dark:text-zinc-400">Share your thoughts with other customers.</p>
              <Link to="/login" state={{ from: `/product/${product.slug}` }} className="btn-outline mt-4 w-full">
                Sign in to review
              </Link>
            </div>
          )}
        </div>
      </div>

      <div>
        {loading && !data ? (
          <PageLoader />
        ) : data?.reviews.length === 0 ? (
          <p className="text-zinc-500">No reviews yet. Be the first to review this product.</p>
        ) : (
          <ul className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {data?.reviews.map((r) => (
              <li key={r.id} className="py-6 first:pt-0">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-100 font-semibold dark:bg-ink-muted">{r.user.name[0]}</span>
                    <div>
                      <p className="text-sm font-semibold">{r.user.name}</p>
                      <p className="text-xs text-zinc-500">{date(r.createdAt)}</p>
                    </div>
                  </div>
                  {r.isVerifiedPurchase && (
                    <span className="badge bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                      <Check className="h-3 w-3" /> Verified purchase
                    </span>
                  )}
                </div>
                <Rating value={r.rating} className="mt-3" />
                {r.title && <p className="mt-2 font-semibold">{r.title}</p>}
                <p className="mt-1 leading-7 text-zinc-600 dark:text-zinc-400">{r.comment}</p>
              </li>
            ))}
          </ul>
        )}
        {data && <Pagination page={data.pagination.page} pages={data.pagination.pages} onChange={setPage} />}
      </div>
    </div>
  );
}

export default function ProductDetails() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useApi(`/products/${slug}`);
  const add = useCartStore((s) => s.add);
  const toggleWishlist = useWishlistToggle();
  const product = data?.product;
  const inWishlist = useWishlistStore((s) => (product ? s.ids.includes(product.id) : false));
  const [size, setSize] = useState(null);
  const [color, setColor] = useState(null);
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState('description');
  const [busy, setBusy] = useState(null);
  useDocumentTitle(product?.name);

  const variants = product?.variants || [];
  const sizes = useMemo(() => [...new Set(variants.map((v) => v.size).filter(Boolean))], [variants]);
  const colors = useMemo(() => [...new Map(variants.filter((v) => v.color).map((v) => [v.color, v])).values()], [variants]);

  useEffect(() => {
    // Pre-select the first in-stock variant
    const first = variants.find((v) => v.stock > 0) || variants[0];
    setSize(first?.size ?? null);
    setColor(first?.color ?? null);
    setQty(1);
    setTab('description');
  }, [product?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading && !data) return <PageLoader />;
  if (error) return error.includes('not found') ? <NotFound /> : <ErrorState message={error} onRetry={reload} />;
  if (!product) return null;

  const variant = variants.length ? variants.find((v) => (v.size ?? null) === (sizes.length ? size : null) && (v.color ?? null) === (colors.length ? color : null)) : null;
  const available = variants.length ? (variant ? Math.min(variant.stock, product.stock) : 0) : product.stock;
  const price = variant?.price ?? product.price;
  const sizeAvailable = (s) => variants.some((v) => v.size === s && (!colors.length || v.color === color) && v.stock > 0);
  const colorAvailable = (c) => variants.some((v) => v.color === c && v.stock > 0);

  const addToCart = async (buyNow) => {
    if (variants.length && !variant) return toast.error('Please choose an available option');
    setBusy(buyNow ? 'buy' : 'add');
    try {
      await add({ productId: product.id, variantId: variant?.id ?? null, quantity: qty });
      if (buyNow) navigate('/checkout');
      else toast.success(`${product.name} added to cart`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(null);
    }
  };

  const specs = Object.entries(product.specifications || {});

  return (
    <div className="container-x py-8">
      <nav className="mb-6 text-xs text-zinc-500" aria-label="Breadcrumb">
        <Link to="/" className="hover:text-brand-600">Home</Link> / <Link to={`/shop?category=${product.category.slug}`} className="hover:text-brand-600">{product.category.name}</Link> / <span className="text-zinc-900 dark:text-zinc-200">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        <Gallery images={product.images.length ? product.images : [{ url: null }]} name={product.name} />

        <div>
          {product.brand && (
            <Link to={`/shop?brand=${product.brand.slug}`} className="text-xs font-semibold uppercase tracking-[0.2em] text-brand-600">
              {product.brand.name}
            </Link>
          )}
          <h1 className="mt-2 font-display text-3xl font-semibold sm:text-4xl">{product.name}</h1>
          <div className="mt-3 flex items-center gap-3">
            <Rating value={product.ratingAvg} />
            <button onClick={() => { setTab('reviews'); document.getElementById('tabs')?.scrollIntoView({ behavior: 'smooth' }); }} className="text-sm text-zinc-500 underline-offset-2 hover:underline">
              {product.ratingCount} reviews
            </button>
            <span className="text-zinc-300">|</span>
            <span className="text-sm text-zinc-500">{product.soldCount} sold</span>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Price price={price} compareAtPrice={product.compareAtPrice} size="text-3xl" />
            {product.discountPercent > 0 && <span className="badge bg-brand-600 text-white">Save {product.discountPercent}%</span>}
            {product.isFlashSale && (
              <span className="badge bg-amber-100 text-amber-800">
                <Zap className="h-3 w-3" /> Flash sale
              </span>
            )}
          </div>
          {product.shortDescription && <p className="mt-5 leading-7 text-zinc-600 dark:text-zinc-400">{product.shortDescription}</p>}

          {colors.length > 0 && (
            <div className="mt-7">
              <p className="text-sm font-semibold">
                Colour: <span className="font-normal text-zinc-500">{color}</span>
              </p>
              <div className="mt-3 flex flex-wrap gap-2.5" role="radiogroup" aria-label="Colour">
                {colors.map((c) => (
                  <button
                    key={c.color}
                    role="radio"
                    aria-checked={color === c.color}
                    aria-label={c.color}
                    title={c.color}
                    onClick={() => setColor(c.color)}
                    className={cn('relative h-10 w-10 rounded-full border-2 p-0.5 transition', color === c.color ? 'border-zinc-900 dark:border-white' : 'border-transparent', !colorAvailable(c.color) && 'opacity-40')}
                  >
                    <span className="block h-full w-full rounded-full border border-zinc-200" style={{ backgroundColor: c.colorHex || '#ddd' }} />
                  </button>
                ))}
              </div>
            </div>
          )}

          {sizes.length > 0 && (
            <div className="mt-6">
              <p className="text-sm font-semibold">Size</p>
              <div className="mt-3 flex flex-wrap gap-2" role="radiogroup" aria-label="Size">
                {sizes.map((s) => (
                  <button
                    key={s}
                    role="radio"
                    aria-checked={size === s}
                    onClick={() => setSize(s)}
                    disabled={!sizeAvailable(s)}
                    className={cn('min-w-12 rounded-xl border px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:line-through disabled:opacity-40', size === s ? 'border-zinc-900 bg-zinc-900 text-white dark:border-white dark:bg-white dark:text-zinc-900' : 'border-zinc-300 hover:border-zinc-900 dark:border-zinc-700')}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          <p className={cn('mt-6 flex items-center gap-2 text-sm font-medium', available > 0 ? (available <= 5 ? 'text-amber-600' : 'text-emerald-600') : 'text-red-600')}>
            {available > 0 ? <PackageCheck className="h-4 w-4" /> : <Minus className="h-4 w-4" />}
            {available > 0 ? (available <= 5 ? `Hurry, only ${available} left in stock` : `In stock (${available} available)`) : variants.length && !variant ? 'This combination is unavailable' : 'Out of stock'}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <QuantitySelector value={Math.min(qty, Math.max(1, available))} onChange={setQty} max={Math.max(1, Math.min(99, available))} disabled={available <= 0} />
            <Button className="flex-1" size="lg" onClick={() => addToCart(false)} loading={busy === 'add'} disabled={available <= 0 || busy}>
              <ShoppingBag className="h-4 w-4" /> Add to cart
            </Button>
            <button onClick={() => toggleWishlist(product)} className={cn('icon-btn h-12 w-12 border border-zinc-300 dark:border-zinc-700', inWishlist && 'border-brand-200 bg-brand-50 text-brand-600 dark:bg-brand-500/10')} aria-label={inWishlist ? 'Remove from wishlist' : 'Add to wishlist'} aria-pressed={inWishlist}>
              <Heart className={cn('h-5 w-5', inWishlist && 'fill-current')} />
            </button>
          </div>
          <Button variant="brand" size="lg" className="mt-3 w-full" onClick={() => addToCart(true)} loading={busy === 'buy'} disabled={available <= 0 || busy}>
            Buy now · {money(price * qty)}
          </Button>

          <div className="mt-8 grid gap-3 rounded-2xl bg-zinc-50 p-5 text-sm dark:bg-ink-soft sm:grid-cols-3">
            <p className="flex items-center gap-2"><Truck className="h-4 w-4 text-brand-600" /> Fast delivery</p>
            <p className="flex items-center gap-2"><RotateCcw className="h-4 w-4 text-brand-600" /> 30-day returns</p>
            <p className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-brand-600" /> Secure payment</p>
          </div>
          <p className="mt-4 text-xs text-zinc-500">SKU: {variant?.sku || product.sku} · Category: {product.category.name}</p>
        </div>
      </div>

      <div id="tabs" className="mt-20 scroll-mt-24">
        <div className="flex gap-8 border-b border-zinc-200 dark:border-zinc-800" role="tablist">
          {[['description', 'Description'], ['specs', 'Specifications'], ['reviews', `Reviews (${product.ratingCount})`]].map(([k, l]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={cn('-mb-px border-b-2 pb-4 text-sm font-semibold transition', tab === k ? 'border-zinc-900 text-zinc-900 dark:border-white dark:text-white' : 'border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-white')}>
              {l}
            </button>
          ))}
        </div>
        <div className="py-10" role="tabpanel">
          {tab === 'description' && <p className="max-w-3xl whitespace-pre-line leading-8 text-zinc-600 dark:text-zinc-400">{product.description}</p>}
          {tab === 'specs' &&
            (specs.length ? (
              <dl className="max-w-2xl divide-y divide-zinc-100 overflow-hidden rounded-2xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
                {specs.map(([k, v]) => (
                  <div key={k} className="grid grid-cols-3 gap-4 px-5 py-3.5 text-sm odd:bg-zinc-50 dark:odd:bg-ink-soft">
                    <dt className="font-medium">{k}</dt>
                    <dd className="col-span-2 text-zinc-600 dark:text-zinc-400">{v}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-zinc-500">No specifications listed.</p>
            ))}
          {tab === 'reviews' && <Reviews product={product} />}
        </div>
      </div>

      {data.related.length > 0 && (
        <section className="mt-10">
          <h2 className="section-title mb-8">You may also like</h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 md:grid-cols-4">
            {data.related.slice(0, 4).map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </div>
  );
}
