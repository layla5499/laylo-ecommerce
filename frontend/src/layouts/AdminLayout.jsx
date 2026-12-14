import { Suspense, useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { BarChart3, Bell, Boxes, ExternalLink, LayoutDashboard, LogOut, Mail, Menu, Moon, Package, Search, Settings, ShoppingCart, Sun, Tags, Ticket, Users, X } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/uiStore';
import { PageLoader } from '../components/ui';
import { api } from '../services/api';
import { cn } from '../utils/format';

const NAV = [
  { group: 'Overview', items: [{ to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true }, { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 }] },
  {
    group: 'Catalogue',
    items: [
      { to: '/admin/products', label: 'Products', icon: Package },
      { to: '/admin/categories', label: 'Categories', icon: Boxes },
      { to: '/admin/brands', label: 'Brands', icon: Tags },
    ],
  },
  {
    group: 'Sales',
    items: [
      { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
      { to: '/admin/customers', label: 'Customers', icon: Users },
      { to: '/admin/coupons', label: 'Coupons', icon: Ticket },
    ],
  },
  { group: 'Store', items: [{ to: '/admin/messages', label: 'Messages', icon: Mail }, { to: '/admin/settings', label: 'Settings', icon: Settings }] },
];

function Sidebar({ onNavigate }) {
  return (
    <div className="flex h-full flex-col">
      <Link to="/admin" className="flex items-center gap-2 px-6 py-6" onClick={onNavigate}>
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 font-display text-lg font-bold text-white">L</span>
        <span className="font-display text-xl font-semibold tracking-[0.12em] text-white">LAYLA</span>
        <span className="badge ml-1 bg-white/10 text-white/70">Admin</span>
      </Link>
      <nav className="flex-1 space-y-6 overflow-y-auto px-3 pb-6" aria-label="Admin">
        {NAV.map((g) => (
          <div key={g.group}>
            <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-white/40">{g.group}</p>
            {g.items.map(({ to, label, icon: Icon, end }) => (
              <NavLink key={to} to={to} end={end} onClick={onNavigate} className={({ isActive }) => cn('flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition', isActive ? 'bg-white text-zinc-900' : 'text-white/70 hover:bg-white/10 hover:text-white')}>
                <Icon className="h-4 w-4" /> {label}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <Link to="/" className="mx-3 mb-4 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/70 hover:bg-white/10 hover:text-white">
        <ExternalLink className="h-4 w-4" /> View storefront
      </Link>
    </div>
  );
}

function Notifications() {
  const [open, setOpen] = useState(false);
  const [data, setData] = useState({ notifications: [], count: 0 });
  const ref = useRef(null);
  const location = useLocation();
  useEffect(() => {
    api.get('/admin/notifications').then((r) => setData(r.data)).catch(() => {});
  }, [location.pathname]);
  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);
  const icons = { order: ShoppingCart, stock: Package, message: Mail };
  return (
    <div className="relative" ref={ref}>
      <button className="icon-btn" onClick={() => setOpen((o) => !o)} aria-label={`Notifications (${data.count})`} aria-expanded={open}>
        <Bell className="h-5 w-5" />
        {data.count > 0 && <span className="absolute right-1.5 top-1.5 h-2.5 w-2.5 rounded-full bg-brand-600 ring-2 ring-white dark:ring-ink" />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="card absolute right-0 z-50 mt-2 w-80 overflow-hidden">
            <p className="border-b border-zinc-100 px-4 py-3 text-sm font-semibold dark:border-zinc-800">Notifications</p>
            <ul className="max-h-96 overflow-y-auto">
              {data.notifications.length === 0 && <li className="px-4 py-8 text-center text-sm text-zinc-500">You're all caught up</li>}
              {data.notifications.map((n) => {
                const Icon = icons[n.type] || Bell;
                return (
                  <li key={`${n.type}-${n.id}`}>
                    <Link to={n.link} onClick={() => setOpen(false)} className="flex gap-3 px-4 py-3 text-sm hover:bg-zinc-50 dark:hover:bg-ink-muted">
                      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                      <span className="line-clamp-2">{n.title}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function AdminLayout() {
  const [mobile, setMobile] = useState(false);
  const [q, setQ] = useState('');
  const { user, logout } = useAuthStore();
  const { theme, toggle } = useThemeStore();
  const navigate = useNavigate();

  const search = (e) => {
    e.preventDefault();
    if (!q.trim()) return;
    // Order numbers start with LY-, everything else searches products
    navigate(/^LY-/i.test(q.trim()) || q.includes('@') ? `/admin/orders?search=${encodeURIComponent(q.trim())}` : `/admin/products?search=${encodeURIComponent(q.trim())}`);
    setQ('');
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-ink">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 bg-zinc-900 lg:block dark:bg-black">
        <Sidebar />
      </aside>
      <AnimatePresence>
        {mobile && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div className="absolute inset-0 bg-black/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobile(false)} />
            <motion.aside initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }} transition={{ type: 'spring', damping: 30, stiffness: 300 }} className="absolute inset-y-0 left-0 w-72 bg-zinc-900">
              <button className="absolute right-3 top-5 rounded-full p-2 text-white/70 hover:bg-white/10" onClick={() => setMobile(false)} aria-label="Close menu">
                <X className="h-5 w-5" />
              </button>
              <Sidebar onNavigate={() => setMobile(false)} />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-zinc-200 bg-white/90 px-4 backdrop-blur sm:px-6 dark:border-zinc-800 dark:bg-ink/90">
          <button className="icon-btn lg:hidden" onClick={() => setMobile(true)} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <form onSubmit={search} className="relative hidden max-w-md flex-1 sm:block" role="search">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <label htmlFor="admin-search" className="sr-only">Search products or orders</label>
            <input id="admin-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products, order numbers (LY-…) or emails" className="input rounded-full bg-zinc-50 py-2 pl-10 dark:bg-ink-soft" />
          </form>
          <div className="ml-auto flex items-center gap-1">
            <button className="icon-btn" onClick={toggle} aria-label="Toggle theme">
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            <Notifications />
            <div className="ml-2 hidden items-center gap-3 border-l border-zinc-200 pl-4 sm:flex dark:border-zinc-800">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">{user?.name?.[0]}</span>
              <div className="text-sm leading-tight">
                <p className="font-semibold">{user?.name}</p>
                <p className="text-xs text-zinc-500">Administrator</p>
              </div>
            </div>
            <button
              className="icon-btn"
              onClick={async () => {
                await logout();
                navigate('/login');
              }}
              aria-label="Sign out"
            >
              <LogOut className="h-5 w-5" />
            </button>
          </div>
        </header>
        <main className="p-4 sm:p-6 lg:p-8">
          <Suspense fallback={<PageLoader />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}

export const AdminPageHeader = ({ title, description, actions }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
    <div>
      <h1 className="text-2xl font-semibold">{title}</h1>
      {description && <p className="mt-1 text-sm text-zinc-500">{description}</p>}
    </div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </div>
);

export const StatCard = ({ label, value, icon: Icon, hint, to }) => {
  const body = (
    <div className="card h-full p-5 transition hover:shadow-lift">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-zinc-500">{label}</p>
        {Icon && (
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-zinc-100 text-zinc-700 dark:bg-ink-muted dark:text-zinc-300">
            <Icon className="h-4 w-4" />
          </span>
        )}
      </div>
      <p className="mt-3 text-2xl font-bold tabular-nums">{value}</p>
      {hint && <p className="mt-1 text-xs text-zinc-500">{hint}</p>}
    </div>
  );
  return to ? <Link to={to}>{body}</Link> : body;
};

