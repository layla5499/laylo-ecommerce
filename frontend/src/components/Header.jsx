import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Heart, LayoutDashboard, LogOut, Menu, Moon, Package, Search, ShoppingBag, Sun, User, X } from 'lucide-react';
import { useAuthStore } from '../store/authStore';
import { useCartCount } from '../store/cartStore';
import { useWishlistStore } from '../store/wishlistStore';
import { useSettingsStore, useThemeStore } from '../store/uiStore';
import { cn } from '../utils/format';

const NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/shop', label: 'Shop' },
  { to: '/shop?category=electronics', label: 'Electronics' },
  { to: '/shop?category=fashion', label: 'Fashion' },
  { to: '/shop?onSale=true', label: 'Deals' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
];

export function AnnouncementBar() {
  const text = useSettingsStore((s) => s.settings?.announcement);
  if (!text) return null;
  return (
    <div className="bg-zinc-900 text-white dark:bg-black">
      <p className="container-x py-2 text-center text-xs font-medium tracking-wide">{text}</p>
    </div>
  );
}

export function Logo({ className }) {
  const name = useSettingsStore((s) => s.settings?.storeName) || 'LAYLA';
  const logo = useSettingsStore((s) => s.settings?.logoUrl);
  return (
    <Link to="/" className={cn('flex items-center gap-2', className)} aria-label={`${name} home`}>
      {logo ? (
        <img src={logo} alt="" className="h-8 w-auto" />
      ) : (
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 font-display text-lg font-bold text-white">{name[0]}</span>
      )}
      <span className="font-display text-2xl font-semibold tracking-[0.12em]">{name}</span>
    </Link>
  );
}

function SearchBox({ onDone, autoFocus }) {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const submit = (e) => {
    e.preventDefault();
    navigate(q.trim() ? `/shop?search=${encodeURIComponent(q.trim())}` : '/shop');
    onDone?.();
  };
  return (
    <form onSubmit={submit} role="search" className="relative w-full">
      <label htmlFor="site-search" className="sr-only">
        Search products
      </label>
      <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
      <input id="site-search" value={q} onChange={(e) => setQ(e.target.value)} autoFocus={autoFocus} placeholder="Search products, brands and categories..." className="input rounded-full bg-zinc-50 pl-11 dark:bg-ink-muted" />
    </form>
  );
}

function AccountMenu() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, []);

  if (!user) {
    return (
      <Link to="/login" className="icon-btn" aria-label="Sign in">
        <User className="h-5 w-5" />
      </Link>
    );
  }
  const item = 'flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-zinc-100 dark:hover:bg-ink-muted';
  return (
    <div className="relative" ref={ref}>
      <button className="icon-btn" onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open} aria-label="Account menu">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-700 dark:bg-brand-500/20 dark:text-brand-300">{user.name[0]?.toUpperCase()}</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div role="menu" initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="card absolute right-0 z-50 mt-2 w-60 p-2">
            <div className="border-b border-zinc-100 px-3 pb-2.5 pt-1.5 dark:border-zinc-800">
              <p className="truncate text-sm font-semibold">{user.name}</p>
              <p className="truncate text-xs text-zinc-500">{user.email}</p>
            </div>
            <div className="pt-1.5" onClick={() => setOpen(false)}>
              {user.role === 'ADMIN' && (
                <Link role="menuitem" to="/admin" className={item}>
                  <LayoutDashboard className="h-4 w-4" /> Admin dashboard
                </Link>
              )}
              <Link role="menuitem" to="/account" className={item}>
                <User className="h-4 w-4" /> My account
              </Link>
              <Link role="menuitem" to="/account/orders" className={item}>
                <Package className="h-4 w-4" /> Orders
              </Link>
              <Link role="menuitem" to="/account/wishlist" className={item}>
                <Heart className="h-4 w-4" /> Wishlist
              </Link>
              <button
                role="menuitem"
                className={cn(item, 'text-red-600')}
                onClick={async () => {
                  await logout();
                  navigate('/');
                }}
              >
                <LogOut className="h-4 w-4" /> Sign out
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function Header() {
  const cartCount = useCartCount();
  const wishCount = useWishlistStore((s) => s.ids.length);
  const { theme, toggle } = useThemeStore();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
    setSearchOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const here = location.pathname + location.search;
  const isActive = (n) => {
    if (n.to.includes('?')) return here === n.to;
    if (n.to === '/shop') return location.pathname === '/shop' && !NAV.some((x) => x.to.includes('?') && x.to === here);
    return n.end ? location.pathname === n.to : location.pathname.startsWith(n.to);
  };
  const navCls = (n) =>
    cn(
      "relative py-2 text-sm font-medium transition hover:text-brand-600 after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:rounded-full after:bg-brand-600 after:transition after:content-['']",
      isActive(n) ? 'text-zinc-900 after:scale-x-100 dark:text-white' : 'text-zinc-600 after:scale-x-0 dark:text-zinc-400',
    );

  return (
    <header className={cn('sticky top-0 z-40 border-b bg-white/85 backdrop-blur-xl transition dark:bg-ink/85', scrolled ? 'border-zinc-200 shadow-soft dark:border-zinc-800' : 'border-transparent')}>
      <div className="container-x flex h-16 items-center gap-4 lg:h-20">
        <button className="icon-btn -ml-2 lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open menu" aria-expanded={mobileOpen}>
          <Menu className="h-5 w-5" />
        </button>
        <Logo />
        <nav className="ml-8 hidden items-center gap-6 lg:flex" aria-label="Main">
          {NAV.map((n) => (
            <Link key={n.label} to={n.to} className={navCls(n)} aria-current={isActive(n) ? 'page' : undefined}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto hidden w-full max-w-xs xl:block">
          <SearchBox />
        </div>
        <div className="ml-auto flex items-center gap-0.5 xl:ml-2">
          <button className="icon-btn xl:hidden" onClick={() => setSearchOpen((s) => !s)} aria-label="Search">
            <Search className="h-5 w-5" />
          </button>
          <button className="icon-btn" onClick={toggle} aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
          <Link to="/account/wishlist" className="icon-btn hidden sm:inline-flex" aria-label={`Wishlist, ${wishCount} items`}>
            <Heart className="h-5 w-5" />
            {wishCount > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-zinc-900 px-1 text-[10px] font-bold text-white dark:bg-white dark:text-zinc-900">{wishCount}</span>}
          </Link>
          <AccountMenu />
          <Link to="/cart" className="icon-btn" aria-label={`Cart, ${cartCount} items`}>
            <ShoppingBag className="h-5 w-5" />
            {cartCount > 0 && (
              <motion.span key={cartCount} initial={{ scale: 0.4 }} animate={{ scale: 1 }} className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-600 px-1 text-[10px] font-bold text-white">
                {cartCount}
              </motion.span>
            )}
          </Link>
        </div>
      </div>

      <AnimatePresence>
        {searchOpen && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-t border-zinc-100 xl:hidden dark:border-zinc-800">
            <div className="container-x py-3">
              <SearchBox autoFocus onDone={() => setSearchOpen(false)} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div className="absolute inset-0 bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setMobileOpen(false)} />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="absolute inset-y-0 left-0 flex w-[85%] max-w-sm flex-col bg-white p-5 dark:bg-ink-soft"
              aria-label="Mobile menu"
            >
              <div className="flex items-center justify-between">
                <Logo />
                <button className="icon-btn" onClick={() => setMobileOpen(false)} aria-label="Close menu">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="mt-6">
                <SearchBox onDone={() => setMobileOpen(false)} />
              </div>
              <nav className="mt-6 flex flex-col" aria-label="Mobile">
                {NAV.map((n) => (
                  <Link key={n.label} to={n.to} className="border-b border-zinc-100 py-3.5 text-base font-medium dark:border-zinc-800">
                    {n.label}
                  </Link>
                ))}
                <Link to="/account/wishlist" className="border-b border-zinc-100 py-3.5 text-base font-medium dark:border-zinc-800">
                  Wishlist
                </Link>
                <Link to="/faq" className="py-3.5 text-base font-medium">
                  Help & FAQ
                </Link>
              </nav>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </header>
  );
}
