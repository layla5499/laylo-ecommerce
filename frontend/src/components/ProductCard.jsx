import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, ShoppingBag, Zap } from 'lucide-react';
import { toast } from 'react-toastify';
import { Price, Rating, Spinner } from './ui';
import { imageUrl, getErrorMessage } from '../services/api';
import { useCartStore } from '../store/cartStore';
import { useWishlistStore } from '../store/wishlistStore';
import { useAuthStore } from '../store/authStore';
import { cn } from '../utils/format';

export function useWishlistToggle() {
  const user = useAuthStore((s) => s.user);
  const toggle = useWishlistStore((s) => s.toggle);
  const navigate = useNavigate();
  return async (product) => {
    if (!user) {
      toast.info('Sign in to save items to your wishlist');
      navigate('/login', { state: { from: `/product/${product.slug}` } });
      return;
    }
    try {
      const added = await toggle(product.id);
      toast.success(added ? 'Saved to wishlist' : 'Removed from wishlist');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };
}

export default function ProductCard({ product, layout = 'grid' }) {
  const add = useCartStore((s) => s.add);
  const inWishlist = useWishlistStore((s) => s.ids.includes(product.id));
  const toggleWishlist = useWishlistToggle();
  const navigate = useNavigate();
  const [adding, setAdding] = useState(false);
  const [primary, secondary] = product.images || [];
  const hasVariants = product.variants?.length > 0;

  const quickAdd = async () => {
    if (hasVariants) return navigate(`/product/${product.slug}`);
    setAdding(true);
    try {
      await add({ productId: product.id, quantity: 1 });
      toast.success(`${product.name} added to cart`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setAdding(false);
    }
  };

  const badges = (
    <div className="absolute left-3 top-3 flex flex-col gap-1.5">
      {product.isFlashSale && (
        <span className="badge bg-brand-600 text-white shadow">
          <Zap className="h-3 w-3" /> Flash sale
        </span>
      )}
      {!product.isFlashSale && product.discountPercent > 0 && <span className="badge bg-zinc-900 text-white">-{product.discountPercent}%</span>}
      {!product.inStock && <span className="badge bg-white/90 text-zinc-700">Sold out</span>}
      {product.isLowStock && <span className="badge bg-amber-100 text-amber-800">Only {product.stock} left</span>}
    </div>
  );

  const wishBtn = (
    <button
      onClick={() => toggleWishlist(product)}
      className={cn('absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 shadow-soft backdrop-blur transition hover:scale-110 dark:bg-ink/80', inWishlist && 'text-brand-600')}
      aria-label={inWishlist ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
      aria-pressed={inWishlist}
    >
      <Heart className={cn('h-4 w-4', inWishlist && 'fill-current')} />
    </button>
  );

  if (layout === 'list') {
    return (
      <div className="card flex gap-5 overflow-hidden p-3 sm:p-4">
        <Link to={`/product/${product.slug}`} className="relative block aspect-square w-32 shrink-0 overflow-hidden rounded-xl bg-zinc-100 sm:w-48">
          <img src={imageUrl(primary?.url)} alt={primary?.alt || product.name} loading="lazy" className="h-full w-full object-cover" />
          {badges}
        </Link>
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">{product.brand?.name || product.category?.name}</p>
          <Link to={`/product/${product.slug}`} className="mt-1 line-clamp-2 font-semibold hover:text-brand-600">
            {product.name}
          </Link>
          <Rating value={product.ratingAvg} count={product.ratingCount} className="mt-1.5" />
          <p className="mt-2 line-clamp-2 hidden text-sm text-zinc-500 sm:block">{product.shortDescription}</p>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-3">
            <Price price={product.price} compareAtPrice={product.compareAtPrice} />
            <div className="flex gap-2">
              <button onClick={() => toggleWishlist(product)} className={cn('icon-btn border border-zinc-200 dark:border-zinc-700', inWishlist && 'text-brand-600')} aria-label="Toggle wishlist">
                <Heart className={cn('h-4 w-4', inWishlist && 'fill-current')} />
              </button>
              <button className="btn-primary btn-sm" onClick={quickAdd} disabled={!product.inStock || adding}>
                {adding ? <Spinner className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
                {hasVariants ? 'Choose options' : product.inStock ? 'Add to cart' : 'Sold out'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-40px' }} transition={{ duration: 0.4 }} className="group">
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-zinc-100 dark:bg-ink-muted">
        <Link to={`/product/${product.slug}`} aria-label={product.name} tabIndex={-1}>
          <img src={imageUrl(primary?.url)} alt={primary?.alt || product.name} loading="lazy" className={cn('h-full w-full object-cover transition duration-700 group-hover:scale-105', secondary && 'group-hover:opacity-0')} />
          {secondary && <img src={imageUrl(secondary.url)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover opacity-0 transition duration-700 group-hover:scale-105 group-hover:opacity-100" />}
        </Link>
        {badges}
        {wishBtn}
        <div className="absolute inset-x-3 bottom-3 translate-y-2 opacity-100 transition duration-300 sm:opacity-0 sm:group-hover:translate-y-0 sm:group-hover:opacity-100 sm:group-focus-within:translate-y-0 sm:group-focus-within:opacity-100">
          <button className="btn w-full bg-white/95 text-zinc-900 shadow-lift backdrop-blur hover:bg-zinc-900 hover:text-white dark:bg-ink/95 dark:text-white" onClick={quickAdd} disabled={!product.inStock || adding}>
            {adding ? <Spinner className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
            {!product.inStock ? 'Sold out' : hasVariants ? 'Choose options' : 'Quick add'}
          </button>
        </div>
      </div>
      <div className="mt-3 space-y-1 px-0.5">
        <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">{product.brand?.name || product.category?.name}</p>
        <Link to={`/product/${product.slug}`} className="line-clamp-1 font-medium text-zinc-900 transition hover:text-brand-600 dark:text-zinc-100">
          {product.name}
        </Link>
        <div className="flex items-center justify-between gap-2">
          <Price price={product.price} compareAtPrice={product.compareAtPrice} size="text-sm" />
          {product.ratingCount > 0 && <Rating value={product.ratingAvg} size="h-3 w-3" />}
        </div>
        {product.variants?.some((v) => v.colorHex) && (
          <div className="flex gap-1 pt-1">
            {[...new Map(product.variants.filter((v) => v.colorHex).map((v) => [v.colorHex, v])).values()].slice(0, 5).map((v) => (
              <span key={v.colorHex} title={v.color} className="h-3.5 w-3.5 rounded-full border border-zinc-300 dark:border-zinc-600" style={{ backgroundColor: v.colorHex }} />
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}
