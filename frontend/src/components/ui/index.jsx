import { forwardRef, useEffect, useId } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Loader2, Minus, Plus, Star, X } from 'lucide-react';
import { cn, money } from '../../utils/format';

export const Spinner = ({ className = 'h-5 w-5' }) => <Loader2 className={cn('animate-spin', className)} aria-hidden="true" />;

export const PageLoader = ({ label = 'Loading' }) => (
  <div className="flex min-h-[40vh] items-center justify-center" role="status" aria-live="polite">
    <Spinner className="h-8 w-8 text-brand-600" />
    <span className="sr-only">{label}</span>
  </div>
);

export const Button = forwardRef(function Button({ variant = 'primary', size, loading, className, children, ...props }, ref) {
  return (
    <button ref={ref} className={cn(`btn-${variant}`, size && `btn-${size}`, className)} disabled={loading || props.disabled} {...props}>
      {loading && <Spinner className="h-4 w-4" />}
      {children}
    </button>
  );
});

/** Labelled form field that wires up react-hook-form errors and a11y attributes. */
export const Field = forwardRef(function Field({ label, error, hint, as = 'input', className, children, required, ...props }, ref) {
  const id = useId();
  const Comp = as;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="label">
          {label} {required && <span className="text-brand-600">*</span>}
        </label>
      )}
      <Comp
        ref={ref}
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-err` : undefined}
        className={cn('input', error && 'input-error', as === 'textarea' && 'min-h-[110px]')}
        {...props}
      >
        {children}
      </Comp>
      {hint && !error && <p className="mt-1 text-xs text-zinc-500">{hint}</p>}
      {error && (
        <p id={`${id}-err`} className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
});

export const Badge = ({ className, children }) => <span className={cn('badge', className)}>{children}</span>;

export const Skeleton = ({ className }) => (
  <div className={cn('relative overflow-hidden rounded-xl bg-zinc-100 dark:bg-ink-muted', className)}>
    <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/60 to-transparent dark:via-white/5" />
  </div>
);

export const ProductCardSkeleton = () => (
  <div>
    <Skeleton className="aspect-[4/5] w-full rounded-2xl" />
    <Skeleton className="mt-3 h-4 w-3/4" />
    <Skeleton className="mt-2 h-4 w-1/3" />
  </div>
);

export const Rating = ({ value = 0, count, size = 'h-4 w-4', className }) => (
  <div className={cn('flex items-center gap-1', className)} aria-label={`Rated ${value} out of 5`}>
    <div className="flex">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={cn(size, i <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'fill-zinc-200 text-zinc-200 dark:fill-zinc-700 dark:text-zinc-700')} />
      ))}
    </div>
    {count !== undefined && <span className="text-xs text-zinc-500">({count})</span>}
  </div>
);

export const Price = ({ price, compareAtPrice, className, size = 'text-base' }) => (
  <div className={cn('flex flex-wrap items-baseline gap-2', className)}>
    <span className={cn('font-semibold', size, compareAtPrice ? 'text-brand-600 dark:text-brand-400' : 'text-zinc-900 dark:text-white')}>{money(price)}</span>
    {compareAtPrice > price && <span className="text-sm text-zinc-400 line-through">{money(compareAtPrice)}</span>}
  </div>
);

export const QuantitySelector = ({ value, onChange, min = 1, max = 99, disabled, size = 'md' }) => (
  <div className={cn('inline-flex items-center rounded-full border border-zinc-300 dark:border-zinc-700', size === 'sm' ? 'h-9' : 'h-11')}>
    <button type="button" className="flex h-full w-9 items-center justify-center rounded-l-full hover:bg-zinc-100 disabled:opacity-40 dark:hover:bg-ink-muted" onClick={() => onChange(Math.max(min, value - 1))} disabled={disabled || value <= min} aria-label="Decrease quantity">
      <Minus className="h-3.5 w-3.5" />
    </button>
    <span className="w-8 text-center text-sm font-semibold tabular-nums" aria-live="polite">{value}</span>
    <button type="button" className="flex h-full w-9 items-center justify-center rounded-r-full hover:bg-zinc-100 disabled:opacity-40 dark:hover:bg-ink-muted" onClick={() => onChange(Math.min(max, value + 1))} disabled={disabled || value >= max} aria-label="Increase quantity">
      <Plus className="h-3.5 w-3.5" />
    </button>
  </div>
);

export const EmptyState = ({ icon: Icon, title, description, action }) => (
  <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
    {Icon && (
      <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
        <Icon className="h-7 w-7" />
      </div>
    )}
    <h3 className="text-lg font-semibold">{title}</h3>
    {description && <p className="mt-2 max-w-md text-sm text-zinc-500">{description}</p>}
    {action && <div className="mt-6">{action}</div>}
  </div>
);

export const ErrorState = ({ message, onRetry }) => (
  <div className="card mx-auto my-10 max-w-lg p-8 text-center">
    <p className="font-semibold">We couldn't load this content</p>
    <p className="mt-2 text-sm text-zinc-500">{message}</p>
    {onRetry && (
      <button className="btn-outline mt-5" onClick={onRetry}>
        Try again
      </button>
    )}
  </div>
);

export function Pagination({ page, pages, onChange }) {
  if (!pages || pages <= 1) return null;
  const nums = [];
  for (let i = Math.max(1, page - 2); i <= Math.min(pages, page + 2); i++) nums.push(i);
  return (
    <nav className="flex items-center justify-center gap-1.5 pt-8" aria-label="Pagination">
      <button className="icon-btn" onClick={() => onChange(page - 1)} disabled={page <= 1} aria-label="Previous page">
        <ChevronLeft className="h-4 w-4" />
      </button>
      {nums[0] > 1 && <span className="px-1 text-zinc-400">…</span>}
      {nums.map((n) => (
        <button
          key={n}
          onClick={() => onChange(n)}
          aria-current={n === page ? 'page' : undefined}
          className={cn('h-10 min-w-10 rounded-full px-3 text-sm font-semibold transition', n === page ? 'bg-zinc-900 text-white dark:bg-white dark:text-zinc-900' : 'hover:bg-zinc-100 dark:hover:bg-ink-muted')}
        >
          {n}
        </button>
      ))}
      {nums[nums.length - 1] < pages && <span className="px-1 text-zinc-400">…</span>}
      <button className="icon-btn" onClick={() => onChange(page + 1)} disabled={page >= pages} aria-label="Next page">
        <ChevronRight className="h-4 w-4" />
      </button>
    </nav>
  );
}

/** Accessible modal dialog: Escape closes, focus moves inside, body scroll locked. */
export function Modal({ open, onClose, title, children, size = 'max-w-lg', footer }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[100] flex items-end justify-center p-0 sm:items-center sm:p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} aria-hidden="true" />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 30, opacity: 0 }}
            transition={{ type: 'spring', damping: 26, stiffness: 300 }}
            className={cn('relative flex max-h-[92vh] w-full flex-col rounded-t-3xl bg-white shadow-lift sm:rounded-3xl dark:bg-ink-soft', size)}
          >
            <div className="flex items-center justify-between border-b border-zinc-100 px-6 py-4 dark:border-zinc-800">
              <h2 className="text-lg font-semibold">{title}</h2>
              <button className="icon-btn -mr-2" onClick={onClose} aria-label="Close dialog" autoFocus>
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto px-6 py-5">{children}</div>
            {footer && <div className="flex justify-end gap-3 border-t border-zinc-100 px-6 py-4 dark:border-zinc-800">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

export function ConfirmDialog({ open, onClose, onConfirm, title = 'Are you sure?', message, confirmLabel = 'Confirm', danger = true, loading }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="max-w-md"
      footer={
        <>
          <button className="btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <Button variant={danger ? 'danger' : 'primary'} loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p className="text-sm text-zinc-600 dark:text-zinc-400">{message}</p>
    </Modal>
  );
}

export const StatusBadge = ({ status, styles }) => <Badge className={styles[status] || 'bg-zinc-100 text-zinc-700'}>{status?.replace(/_/g, ' ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}</Badge>;
