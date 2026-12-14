let currency = 'USD';
export const setCurrency = (c) => {
  if (c) currency = c;
};

const formatters = {};
/** Formats integer cents as currency. */
export const money = (cents, cur = currency) => {
  const f = (formatters[cur] ??= new Intl.NumberFormat('en-US', { style: 'currency', currency: cur }));
  return f.format((Number(cents) || 0) / 100);
};

export const compactMoney = (cents, cur = currency) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: cur, notation: 'compact', maximumFractionDigits: 1 }).format((Number(cents) || 0) / 100);

export const toCents = (dollars) => Math.round(parseFloat(dollars || 0) * 100);
export const toDollars = (cents) => (cents === null || cents === undefined ? '' : (cents / 100).toFixed(2));

export const date = (d, opts = { dateStyle: 'medium' }) => (d ? new Intl.DateTimeFormat('en-US', opts).format(new Date(d)) : '—');
export const dateTime = (d) => date(d, { dateStyle: 'medium', timeStyle: 'short' });

export const titleCase = (s = '') => s.toLowerCase().replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());

export const ORDER_STATUS_STYLES = {
  PENDING: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  PROCESSING: 'bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300',
  SHIPPED: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300',
  DELIVERED: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
  CANCELLED: 'bg-zinc-200 text-zinc-700 dark:bg-zinc-500/20 dark:text-zinc-300',
  REFUNDED: 'bg-purple-100 text-purple-800 dark:bg-purple-500/15 dark:text-purple-300',
};
export const PAYMENT_STATUS_STYLES = {
  PENDING: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300',
  PAID: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300',
  FAILED: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300',
  REFUNDED: 'bg-purple-100 text-purple-800 dark:bg-purple-500/15 dark:text-purple-300',
  PARTIALLY_REFUNDED: 'bg-purple-100 text-purple-800 dark:bg-purple-500/15 dark:text-purple-300',
  CANCELLED: 'bg-zinc-200 text-zinc-700 dark:bg-zinc-500/20 dark:text-zinc-300',
};

export const cn = (...classes) => classes.filter(Boolean).join(' ');

export const lineKey = (productId, variantId) => `${productId}:${variantId || 'base'}`;
